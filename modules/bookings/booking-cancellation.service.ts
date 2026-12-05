import {
  BookingAccessDeniedError,
  BookingAlreadyFinalizedError,
  BookingNotFoundError,
} from "./booking.errors";
import {
  findBookingById,
  updateBookingStatusById,
} from "./booking.repository";
import { ACTIVE_STATUSES } from "./booking.constants";
//4. batalkan booking
export async function cancelBookingService(userId: string, bookingId: string) {
  const booking = await findBookingById(bookingId);
  if (!booking) {
    throw new BookingNotFoundError();
  }
  if (booking.userId !== userId) {
    throw new BookingAccessDeniedError();
  }
  if (!ACTIVE_STATUSES.includes(booking.status)) {
    throw new BookingAlreadyFinalizedError();
  }
  return updateBookingStatusById(bookingId, "CANCELLED");
}
