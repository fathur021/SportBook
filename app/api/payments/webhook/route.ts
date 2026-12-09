import { prisma } from "@/lib/common/prisma";
import crypto from "crypto";
import { z } from "zod";

const midtransNotificationSchema = z.object({
  order_id: z.string().min(1),
  status_code: z.string().min(1),
  gross_amount: z.string().min(1),
  signature_key: z.string().min(1),
  transaction_status: z.string().min(1),
  fraud_status: z.string().optional(),
  payment_type: z.string().optional(),
  refund_key: z.string().optional(),
  bank_confirmed_at: z.string().optional(),
  refunds: z
    .array(
      z
        .object({
          refund_key: z.string().optional(),
          bank_confirmed_at: z.string().optional(),
        })
        .passthrough(),
    )
    .optional(),
});

function safeEqualHex(a: string, b: string): boolean {
  if (!/^[0-9a-f]+$/i.test(a) || !/^[0-9a-f]+$/i.test(b)) return false;
  const aBuf = Buffer.from(a.toLowerCase(), "hex");
  const bBuf = Buffer.from(b.toLowerCase(), "hex");
  if (aBuf.length !== bBuf.length) return false;
  return crypto.timingSafeEqual(aBuf, bBuf);
}

// Midtrans kirim POST ke URL ini setiap kali status pembayaran berubah
export async function POST(request: Request): Promise<Response> {
  try {
    // 1. Ambil dan validasi body dari Midtrans
    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return Response.json({ error: "Body harus JSON" }, { status: 400 });
    }

    const parsed = midtransNotificationSchema.safeParse(rawBody);
    if (!parsed.success) {
      return Response.json({ error: "Payload tidak valid" }, { status: 400 });
    }
    const body = parsed.data;

    // 2. Verifikasi signature — pastikan request benar dari Midtrans
    //    Rumus: SHA512(order_id + status_code + gross_amount + signatureKey)
    const signatureKey = process.env.MIDTRANS_SIGNATURE_KEY;
    if (!signatureKey) {
      console.error("MIDTRANS_SIGNATURE_KEY belum diatur");
      return Response.json({ error: "Server misconfigured" }, { status: 500 });
    }

    const expectedSignature = crypto
      .createHash("sha512")
      .update(
        body.order_id + body.status_code + body.gross_amount + signatureKey,
      )
      .digest("hex");

    if (!safeEqualHex(body.signature_key, expectedSignature)) {
      console.error("Webhook signature tidak cocok!");
      return Response.json({ error: "Invalid signature" }, { status: 403 });
    }

    // 3. Cari Payment berdasarkan orderCode
    //    orderCode di DB = order_id yang kita kirim ke Midtrans waktu create snap
    const payment = await prisma.payment.findUnique({
      where: { orderCode: body.order_id },
      include: { booking: { select: { id: true, status: true } } },
    });

    if (!payment) {
      // Payment tidak ditemukan — mungkin order_id salah atau sudah dihapus
      console.error("Payment tidak ditemukan:", body.order_id);
      return Response.json({ error: "Payment not found" }, { status: 404 });
    }

    const grossAmount = Number(body.gross_amount);
    if (!Number.isFinite(grossAmount) || grossAmount !== payment.amount) {
      console.error(
        "Nominal tidak cocok!",
        body.order_id,
        "midtrans:",
        body.gross_amount,
        "db:",
        payment.amount,
      );
      return Response.json({ error: "Amount mismatch" }, { status: 400 });
    }

    // 5. Tentukan status berdasarkan transaction_status dari Midtrans
    //    Referensi: https://docs.midtrans.com/docs/https-notification-webhooks
    const txStatus = body.transaction_status;
        // Deteksi status refund yang dikirim Midtrans.
    if (txStatus === "refund") {
      // Cari konfirmasi akhir dari notifikasi Midtrans.
      const confirmedAt =
        body.bank_confirmed_at ??
        body.refunds?.find((item) => item.bank_confirmed_at)?.bank_confirmed_at;

      // Cari permintaan refund yang sedang menunggu hasil Midtrans.
      const refundRequest = await prisma.refundRequest.findFirst({
        where: {
          paymentId: payment.id,
          status: "PROCESSING",
          ...(body.refund_key ? { refundKey: body.refund_key } : {}),
        },
      });

      // Jika data refund tidak ada, catat untuk pemeriksaan admin.
      if (!refundRequest) {
        console.error("Notifikasi refund tidak memiliki permintaan yang cocok:", body.order_id);
        return Response.json({ message: "Refund request not found" });
      }

      // Notifikasi awal belum tentu berarti bank sudah menyelesaikan pengembalian.
      if (!confirmedAt) {
        return Response.json({ message: "Refund masih menunggu konfirmasi" });
      }

      // Catat refund selesai dan batalkan booking dalam satu transaksi.
      await prisma.$transaction([
        prisma.refundRequest.update({
          where: { id: refundRequest.id },
          data: { status: "REFUNDED", processedAt: new Date(confirmedAt) },
        }),
        prisma.payment.update({
          where: { id: payment.id },
          data: { status: "REFUNDED" },
        }),
        prisma.booking.update({
          where: { id: payment.bookingId },
          data: { status: "CANCELLED" },
        }),
      ]);

      // Akhiri handler agar status refund tidak masuk ke logika pembayaran biasa.
      return Response.json({ message: "Refund dikonfirmasi Midtrans" });
    }
    const fraudStatus = body.fraud_status?.toLowerCase();
    const hasAcceptedFraudStatus = !fraudStatus || fraudStatus === "accept";
    const isSuccess =
      body.status_code === "200" &&
      hasAcceptedFraudStatus &&
      (txStatus === "settlement" ||
        (txStatus === "capture" && fraudStatus === "accept"));

    if (isSuccess) {
      // Simpan status payment dan transisikan booking secara atomik.
      // Booking final tidak diaktifkan lagi; payment tetap dicatat agar
      // pembayaran terlambat dapat direkonsiliasi/refund oleh admin.
      const result = await prisma.$transaction(async (tx) => {
        await tx.payment.updateMany({
          where: {
            id: payment.id,
            status: { in: ["PENDING", "EXPIRE", "CANCEL", "DENY"] },
          },
          data: {
            status: "PAID",
            method: body.payment_type ?? null,
            paidAt: new Date(),
          },
        });

        const currentPayment = await tx.payment.findUnique({
          where: { id: payment.id },
          select: { status: true },
        });

        if (currentPayment?.status !== "PAID") {
          return {
            paymentRecorded: false,
            bookingConfirmed: false,
            bookingStatus: payment.booking.status,
          };
        }

        // Retry webhook yang sudah tercatat PAID tetap boleh memperbaiki
        // booking PENDING jika sebelumnya belum sempat berubah.
        await tx.booking.updateMany({
          where: { id: payment.bookingId, status: "PENDING" },
          data: { status: "CONFIRMED" },
        });

        const currentBooking = await tx.booking.findUnique({
          where: { id: payment.bookingId },
          select: { status: true },
        });

        return {
          paymentRecorded: true,
          bookingConfirmed: currentBooking?.status === "CONFIRMED",
          bookingStatus: currentBooking?.status ?? "NOT_FOUND",
        };
      });

      if (!result.paymentRecorded) {
        console.warn(
          "Payment sukses diterima untuk status payment yang tidak dikenal:",
          body.order_id,
          payment.status,
        );
      }
      if (!result.bookingConfirmed) {
        console.error(
          "Payment sukses, tetapi booking sudah tidak PENDING; perlu rekonsiliasi/refund:",
          body.order_id,
          result.bookingStatus,
        );
      }

      return Response.json({ message: "OK" });
    } else if (
      txStatus === "expire" ||
      txStatus === "cancel" ||
      txStatus === "deny"
    ) {
      // Notifikasi gagal hanya boleh mengubah payment yang masih PENDING,
      // dan tidak boleh membatalkan booking yang sudah dikonfirmasi.
      const result = await prisma.$transaction(async (tx) => {
        const paymentUpdate = await tx.payment.updateMany({
          where: { id: payment.id, status: "PENDING" },
          data: { status: txStatus.toUpperCase() },
        });

        if (paymentUpdate.count === 0) {
          return { paymentUpdated: false, bookingCancelled: false };
        }

        const bookingUpdate = await tx.booking.updateMany({
          where: { id: payment.bookingId, status: "PENDING" },
          data: { status: "CANCELLED" },
        });

        return {
          paymentUpdated: true,
          bookingCancelled: bookingUpdate.count === 1,
        };
      });

      if (result.paymentUpdated) {
        console.log("Payment gagal/expired:", body.order_id, txStatus);
      }
    }
    // Kalau "pending" / status lain → biarkan, tidak perlu update apa-apa

    // 6. WAJIB balas 200 OK ke Midtrans
    return Response.json({ message: "OK" });
  } catch (error) {
    console.error("Webhook error:", error);
    // Balas 500 agar Midtrans bisa retry untuk error sementara.
    return Response.json({ error: "Internal error" }, { status: 500 });
  }
}
