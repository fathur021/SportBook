import {
  BookingAlreadyFinalizedError,
  BookingNotFoundError,
} from "./booking.errors";
import {
  findAllBookings,
  findBookingById,
  updateBookingStatusById,
} from "./booking.repository";
//Bagian booking untuk admin
const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"], // menunggu Ã¢â€ â€™ dikonfirmasi / ditolak
  CONFIRMED: ["COMPLETED", "CANCELLED"], // dikonfirmasi Ã¢â€ â€™ selesai / dibatalkan
  CANCELLED: [], // final, tidak bisa berubah lagi
  COMPLETED: [], // final, tidak bisa berubah lagi
};

export class InvalidStatusTransitionError extends Error {
  constructor() {
    // Pesan ditujukan ke admin yang mengubah status.
    super("Perubahan status tidak sesuai aturan");
    // Nama error dipakai controller untuk memetakan ke HTTP 400.
    this.name = "InvalidStatusTransitionError";
  }
}

// 5. Daftar semua booking (dengan filter opsional) Ã¢â‚¬â€ khusus admin
export async function listAllBookingService(filter: {
  status?: string;
  playDate?: string;
}) {
  return findAllBookings(filter);
}

//6. Ubah status booking (khusus admin)
export async function updateBookingStatusService(
  BookingId: string,
  newStatus: string,
) {
  const booking = await findBookingById(BookingId);
  if (!booking) {
    throw new BookingNotFoundError();
  }
  const allowed = ALLOWED_TRANSITIONS[booking.status];
  if (allowed.length === 0) {
    throw new BookingAlreadyFinalizedError();
  }
  if (!allowed.includes(newStatus)) {
    throw new InvalidStatusTransitionError();
  }
  // Booking hanya boleh dikonfirmasi manual bila pembayaran sudah lunas.
  if (booking.status === "PENDING" && newStatus === "CONFIRMED") {
    if (booking.payment?.status !== "PAID") {
      throw new InvalidStatusTransitionError();
    }
  }
  return updateBookingStatusById(BookingId, newStatus);
}
