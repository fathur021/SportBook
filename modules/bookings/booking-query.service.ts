import {
  findBookingById,
  findBookingByOrderCode,
  findBookingByPaymentId,
  findBookingsByUserId,
} from "./booking.repository";
// 3. Daftar Boking milik user
export async function listMyBookingService(userId: string) {
  return findBookingsByUserId(userId);
}
//8. Ambil detail booking untuk halaman tiket/receipt (checkout/success)
export async function getBookingReceiptService(
  identifier: { orderCode?: string; paymentId?: string; bookingId?: string },
  userId: string,
  isAdmin: boolean,
) {
  let booking = null;

  if (identifier.bookingId) {
    booking = await findBookingById(identifier.bookingId);
  } else if (identifier.orderCode) {
    booking = await findBookingByOrderCode(identifier.orderCode);
  } else if (identifier.paymentId) {
    booking = await findBookingByPaymentId(identifier.paymentId);
  }
  if (!booking) {
    return null;
  }

  // Admin bisa melihat booking siapa saja
  if (!isAdmin && booking.userId !== userId) {
    return null;
  }

  return booking;
}
