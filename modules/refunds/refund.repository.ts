import { randomUUID } from "node:crypto";

import { prisma } from "@/lib/common/prisma";

// Ambil data minimum yang diperlukan untuk validasi pengajuan refund.
export function findBookingForRefund(bookingId: string) {
  return prisma.booking.findUnique({
    where: { id: bookingId },
    select: {
      id: true,
      userId: true,
      playDate:true,
      startTime:true,
      payment: {
        select: {
          id: true,
          amount: true,
          status: true,
        },
      },
    },
  });
}

// Buat refund request secara atomik dan serialisasi request untuk payment yang sama.
export function createRefundRequest(input: {
  bookingId: string;
  paymentId: string;
  userId: string;
  amount: number;
  reason: string;
}) {
  return prisma.$transaction(async (tx) => {
    const lockKey = `refund:${input.paymentId}`;

    await tx.$queryRaw`
      SELECT pg_advisory_xact_lock(hashtext(${lockKey})::bigint)::text
    `;

    const existing = await tx.refundRequest.findFirst({
      where: {
        paymentId: input.paymentId,
        status: {
          in: ["REQUESTED", "PROCESSING", "MANUAL_REQUIRED", "REFUNDED"],
        },
      },
      select: { id: true, status: true },
    });

    if (existing) {
      return { created: false as const, refundRequest: existing };
    }

    const refundRequest = await tx.refundRequest.create({
      data: {
        ...input,
        refundKey: `SB-${randomUUID()}`,
      },
      select: {
        id: true,
        status: true,
        amount: true,
        requestedAt: true,
      },
    });

    return { created: true as const, refundRequest };
  });
}
// Perbarui catatan admin tanpa mengubah status atau data refund lain.
export function updateRefundAdminNote(input: {
  refundRequestId: string;
  adminNote: string | null;
}) {
  return prisma.refundRequest.updateMany({
    where: { id: input.refundRequestId },
    data: { adminNote: input.adminNote },
  });
}