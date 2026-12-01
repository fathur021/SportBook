import type { TimeSlotOption } from "./time-slots";

export type AvailabilitySlot = {
  startTime: string;
  endTime: string;
  isBooked: boolean;
  // Slot hari ini yang jam mulai sudah lewat.
  // Boleh kosong karena data lama belum punya kolom ini.
  isPast?: boolean;
};

// [TAMBAH] Ubah ke bentuk yang dipakai SelectTimeSlot.
export function toTimeSlotOptions(
  slots: AvailabilitySlot[],
): TimeSlotOption[] {
  return slots.map((slot) => ({
    time: `${slot.startTime} - ${slot.endTime}`,
    booked: slot.isBooked,
    // Diteruskan supaya tombol slot bisa-matikan.
    past: slot.isPast,
  }));
}