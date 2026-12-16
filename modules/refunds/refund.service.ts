import {
  createRefundRequest,
  findBookingForRefund,
} from "./refund.repository";
import { toBookingEpoch } from "@/lib/common/datetime";

export class RefundBookingNotFoundError extends Error {
  constructor() {
    super("Booking tidak ditemukan");
    this.name = "RefundBookingNotFoundError";
  }
}

export class RefundBookingAlreadyStartedError extends Error {
  constructor() {
    super("Refund hanya bisa diajukan sebelum jadwal mulai");
    this.name = "RefundBookingAlreadyStartedError";
  }
}

export class RefundBookingAccessDeniedError extends Error {
  constructor() {
    super("Tidak memiliki akses ke booking ini");
    this.name = "RefundBookingAccessDeniedError";
  }
}

export class RefundPaymentNotPaidError extends Error {
  constructor() {
    super("Refund hanya dapat diajukan untuk booking yang sudah dibayar");
    this.name = "RefundPaymentNotPaidError";
  }
}

// Validasi kepemilikan dan pembayaran sebelum membuat pengajuan refund.
export async function createRefundRequestService(input: {
  bookingId: string;
  userId: string;
  reason: string;
}) {
  const booking = await findBookingForRefund(input.bookingId);

  if (!booking) {
    throw new RefundBookingNotFoundError();
  }

  if (booking.userId !== input.userId) {
    throw new RefundBookingAccessDeniedError();
  }

  if (!booking.payment || booking.payment.status !== "PAID") {
    throw new RefundPaymentNotPaidError();
  }
  const startEpoch = toBookingEpoch(booking.playDate, booking.startTime);
  if (Number.isNaN(startEpoch) || startEpoch <= Date.now()) {
    throw new RefundBookingAlreadyStartedError();
  }

  return createRefundRequest({
    bookingId: booking.id,
    paymentId: booking.payment.id,
    userId: input.userId,
    amount: booking.payment.amount,
    reason: input.reason,
  });
}
