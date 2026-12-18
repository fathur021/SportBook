//validasi aksi admin
import { z } from "zod";

import { prisma } from "@/lib/common/prisma";

import { requestMidtransRefund } from "@/lib/payment/midtrans-refund";
import { requireAdmin } from "@/modules/auth/auth.guard";
import {
  RefundRequestNotFoundError,
  updateRefundAdminNoteService,
} from "@/modules/refunds/refund.service";

// Admin menyetujui atau menolak satu permintaan refund.
export async function PATCH(
  request: Request,
  context: { params: Promise<{ refundRequestId: string }> },
): Promise<Response> {
  // Pastikan hanya admin yang dapat memutuskan refund.
  const auth = await requireAdmin(request);
  // Hentikan request jika sesi tidak memiliki akses admin.
  if (!auth.ok) {
    return Response.json({ error: auth.error }, { status: auth.status });
  }

  //ambil Id refund dari URL
  const { refundRequestId } = await context.params;

  //baca json dari halaman admin
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body harus JSON" }, { status: 400 });
  }

  const parsed = z
    .object({
      action: z.enum(["approve", "reject", "mark-refunded", "update-note"]),
      adminNote: z.string().trim().max(500).optional(),
    })
    .safeParse(body);

  // Tolak aksi yang tidak sesuai.
  if (!parsed.success) {
    return Response.json({ error: "Aksi admin tidak valid" }, { status: 400 });
  }

  //cari permintaan refund dan payment terkait
  const refundRequest = await prisma.refundRequest.findUnique({
    where: { id: refundRequestId },
    include: { payment: true },
  });

  if (!refundRequest) {
    return Response.json(
      { error: "Permintaan refund tidak dimukan" },
      { status: 404 },
    );
  }

  // Edit catatan tidak mengubah status, jadi ditangani sebelum aksi lain.
  if (parsed.data.action === "update-note") {
    try {
      await updateRefundAdminNoteService({
        refundRequestId,
        adminNote: parsed.data.adminNote ?? "",
      });

      return Response.json({ message: "Catatan admin diperbarui" });
    } catch (error) {
      if (error instanceof RefundRequestNotFoundError) {
        return Response.json({ error: error.message }, { status: 404 });
      }
      throw error;
    }
  }

  // Refund manual hanya bisa ditandai selesai setelah perlu ditangani manual.
  if (parsed.data.action === "mark-refunded") {
    if (refundRequest.status !== "MANUAL_REQUIRED") {
      return Response.json(
        { error: "Hanya refund manual yang dapat ditandai selesai" },
        { status: 409 },
      );
    }

    const completed = await prisma.$transaction(async (tx) => {
      const requestUpdate = await tx.refundRequest.updateMany({
        where: { id: refundRequestId, status: "MANUAL_REQUIRED" },
        data: {
          status: "REFUNDED",
          adminNote: parsed.data.adminNote ?? refundRequest.adminNote,
          handledByAdminId: auth.user.id,
          processedAt: new Date(),
        },
      });

      if (requestUpdate.count !== 1) return false;

      const paymentUpdate = await tx.payment.updateMany({
        where: { id: refundRequest.paymentId, status: "PAID" },
        data: { status: "REFUNDED" },
      });

      if (paymentUpdate.count !== 1) {
        throw new Error("Status pembayaran berubah; periksa transaksi dahulu");
      }

      await tx.booking.updateMany({
        where: {
          id: refundRequest.bookingId,
          status: { in: ["PENDING", "CONFIRMED"] },
        },
        data: { status: "CANCELLED" },
      });

      return true;
    });

    if (!completed) {
      return Response.json(
        { error: "Permintaan sudah diproses admin lain" },
        { status: 409 },
      );
    }

    return Response.json({ message: "Refund manual ditandai selesai" });
  }

  // Keputusan pengajuan baru hanya boleh dibuat saat status masih REQUESTED.
  if (refundRequest.status !== "REQUESTED") {
    return Response.json(
      { error: `Permintaan sudah berstatus ${refundRequest.status}` },
      { status: 409 },
    );
  }
  if (parsed.data.action === "reject") {
    const rejected = await prisma.refundRequest.updateMany({
      where: { id: refundRequestId, status: "REQUESTED" },
      data: {
        status: "REJECTED",
        adminNote: parsed.data.adminNote ?? null,
        handledByAdminId: auth.user.id,
        processedAt: new Date(),
      },
    });
    // Hindari dua admin menolak/menyetujui bersamaan.
    if (rejected.count !== 1) {
      return Response.json(
        { error: "Permintaan sudah diproses admin lain" },
        { status: 409 },
      );
    }
    // Laporkan bahwa keputusan penolakan tersimpan.
    return Response.json({ message: "Permintaan refund ditolak" });
  }

  // Klaim permintaan sebelum menghubungi Midtrans agar tidak terkirim ganda.
  const claimed = await prisma.refundRequest.updateMany({
    where: { id: refundRequestId, status: "REQUESTED" },
    data: {
      status: "PROCESSING",
      adminNote: parsed.data.adminNote ?? null,
      handledByAdminId: auth.user.id,
    },
  });

  if (claimed.count !== 1) {
    return Response.json(
      { error: "Permintaan sudah diproses admin lain" },
      { status: 400 },
    );
  }
  // kirim refund penuh ke midtrans
  try {
    const result = await requestMidtransRefund({
      orderCode: refundRequest.payment.orderCode,
      refundKey: refundRequest.refundKey,
      amount: refundRequest.amount,
      reason: refundRequest.reason,
    });

    if (!result.eligible) {
      await prisma.refundRequest.update({
        where: { id: refundRequestId },
        data: {
            status: "MANUAL_REQUIRED",
            adminNote: `${parsed.data.adminNote ?? ""} ${result.message}`.trim(),
        }
      });
      // beri tahu admin bahwa refund tidak di kirim lewat API midtrans
      return Response.json({message: result.message, status: "MANUAL_REQUIRED"})
    }
    // Permintaan diterima Midtrans; tunggu notifikasi webhook konfirmasi.
    return Response.json(
      { message: result.message, status: "PROCESSING" },
      { status: 202 },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Refund gagal diproses";

    await prisma.refundRequest.update({
      where: { id: refundRequestId },
      data: {
        status: "MANUAL_REQUIRED",
        adminNote: `${message}. Periksa transaksi di Midtrans sebelum mencoba ulang.`,
      },
    });
    // Minta admin memeriksa status transaksi sebelum melakukan tindakan lagi.
    return Response.json(
      { error: message, status: "MANUAL_REQUIRED" },
      { status: 502 },
    );
  }
}
