import { prisma } from "@/lib/common/prisma";
import {
  getBusinessDateKey,
  isTimeOverlap,
  minutesToTime,
  parseDateKey,
  timeToMinutes,
  toBookingEpoch,
  toDateKey,
} from "@/lib/common/datetime";
import { CourtNotFoundError } from "../courts/court.service";
import {
  cancelExpiredBookings,
  findBookingConflictList,
  findCourtById,
} from "./booking.repository";
import { getSettingsService } from "../settings/settings.service";

//1. cek slot
export async function getAvailabilityService(
  courtId: string,
  playDate: string,
) {
  // Cari lapangan di database.
  const court = await findCourtById(prisma, courtId);

  // Tolak kalau tidak ada atau non-aktif.
  // Lapangan dianggap tidak ada kalau venue-nya juga non-aktif.
  if (!court || !court.isActive || !court.venue.isActive) {
    throw new CourtNotFoundError();
  }

  // Ambil pengaturan global.
  const settings = await getSettingsService();

  // Ubah batas waktu pembayaran dari menit ke milidetik.
  // Contoh: 10 menit x 60 x 1000 = 600.000 milidetik.
  const holdMs = settings.paymentWindowMinutes * 60 * 1000;
  // Lepas slot dari booking yang hold-nya sudah habis.
  await cancelExpiredBookings(holdMs);

  // Jam buka dalam menit.
  const openingMinutes = timeToMinutes(settings.openTime);

  // Jam tutup dalam menit.
  const closingMinutes = timeToMinutes(settings.closeTime);

  // Tanggal "hari ini" mengikuti zona waktu venue, bukan zona server.
  // Contoh venue di Jakarta tetap memakai WIB walaupun server di UTC.
  const todayKey = getBusinessDateKey(new Date(), court.venue.timeZone);

  // Simpan waktu sekarang sekali supaya semua slot memakai acuan yang sama.
  const now = Date.now();

  // Ambil semua booking yang masih aktif pada tanggal itu.
  const existingBookings = await findBookingConflictList(
    prisma,
    courtId,
    playDate,
  );

  // Siapkan wadah slot.
  const slots = [];

  // Mulai dari jam buka.
  // Selama slot 1 jam masih muat sebelum jam tutup, teruskan.
  // Setiap putaran tambah 60 menit.
  for (
    let startMinutes = openingMinutes;
    startMinutes + 60 <= closingMinutes;
    startMinutes += 60
  ) {
    // Jam mulai slot.
    const startTime = minutesToTime(startMinutes);

    // Jam selesai slot.
    const endTime = minutesToTime(startMinutes + 60);

    // Cek apakah slot ini bentrok dengan booking lain.
    const isBooked = existingBookings.some((existing) =>
      // some = true kalau minimal satu booking bentrok.
      isTimeOverlap(startTime, endTime, existing.startTime, existing.endTime),
    );

    // Ubah jam mulai menjadi waktu absolut agar bisa dibandingkan dengan sekarang.
    // toBookingEpoch sudah memperhitungkan zona waktu venue.
    const startEpoch = toBookingEpoch(
      playDate,
      startTime,
      court.venue.timeZone,
    );

    // Slot dianggap lewat hanya kalau tanggalnya hari ini
    // dan jam mulai sudah berada di sebelum atau tepat saat sekarang.
    const isPast =
      playDate === todayKey &&
      !Number.isNaN(startEpoch) &&
      startEpoch <= now;

    // Simpan slot beserta keterangan lewatnya.
    // isPast nanti dipakai UI untuk mematikan tombol.
    slots.push({ startTime, endTime, isBooked, isPast });
  }

  // Kembalikan data ke pemanggil.
  return {
    court: {
      id: court.id,
      name: court.name,
      pricePerHour: court.pricePerHour,
    },
    date: playDate,
    slots,
  };
}
//7. Slot tersedia per tanggal dalam rentang (untuk calendar view)
export async function getCourtAvailabilityRangeService(
  courtId: string,
  startDate: string,
  endDate: string,
) {
  // Validasi court sekali di awal
  const court = await findCourtById(prisma, courtId);
  if (!court || !court.isActive || !court.venue.isActive) {
    throw new CourtNotFoundError();
  }

  // Generate semua tanggal dalam rentang
  const dates: string[] = [];
  const start = parseDateKey(startDate);
  const end = parseDateKey(endDate);

  if (!start || !end) return [];

  for (
    let d = new Date(start.getTime());
    d.getTime() <= end.getTime();
    d.setUTCDate(d.getUTCDate() + 1)
  ) {
    dates.push(toDateKey(d));
  }

  // Untuk setiap tanggal, hitung slot tersedia
  const results = [];
  for (const date of dates) {
    try {
      const availability = await getAvailabilityService(courtId, date);
      // Slot yang sudah lewat juga tidak dihitung sebagai tersedia.
      const availableSlots = availability.slots.filter(
        (s) => !s.isBooked && !s.isPast,
      ).length;
      results.push({ date, slots: availableSlots });
    } catch {
      // Jika error (seharusnya tidak terjadi karena court sudah divalidasi), skip
      results.push({ date, slots: 0 });
    }
  }

  return results;
}
