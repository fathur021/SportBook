// Menghitung ketersediaan nyata venue untuk halaman Explore.
// Data diambil dari booking yang masih aktif, bukan dari teks hardcode.

import { prisma } from "@/lib/common/prisma";
import {
  getBusinessDateKey,
  isTimeOverlap,
  minutesToTime,
  parseDateKey,
  timeToMinutes,
  toBookingEpoch,
} from "@/lib/common/datetime";
import { cancelExpiredBookings } from "@/modules/bookings/booking.repository";
import { getSettingsService } from "@/modules/settings/settings.service";
import type { listPublicVenues } from "@/modules/venues/venue.service";
import type { SearchParams } from "@/lib/venue/filter-venues";

type PublicVenue = Awaited<ReturnType<typeof listPublicVenues>>[number];

export type VenueAvailability = {
  dateKey: string;
  hasAvailability: boolean;
  nextTime: string | null;
};

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function addDays(dateKey: string, days: number) {
  const date = parseDateKey(dateKey);
  if (!date) return dateKey;
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function resolveDateKey(dateParam: string | undefined) {
  const today = getBusinessDateKey();
  if (dateParam === "tomorrow") return addDays(today, 1);
  if (dateParam && DATE_KEY_PATTERN.test(dateParam) && parseDateKey(dateParam)) {
    return dateParam;
  }
  return today;
}

/**
 * Menghasilkan peta ketersediaan per venue slug untuk tanggal yang dipilih.
 * Booking PENDING yang sudah lewat masa hold dibatalkan lebih dulu supaya
 * slotnya tidak dipakai untuk mengecualikan venue.
 */
export async function getVenuesAvailability(
  venues: PublicVenue[],
  sp: SearchParams,
): Promise<Map<string, VenueAvailability>> {
  const result = new Map<string, VenueAvailability>();
  const dateValue = Array.isArray(sp.date) ? sp.date[0] : sp.date;
  const dateKey = resolveDateKey(typeof dateValue === "string" ? dateValue : undefined);

  const settings = await getSettingsService();
  await cancelExpiredBookings(settings.paymentWindowMinutes * 60 * 1000);

  const openingMinutes = timeToMinutes(settings.openTime);
  const closingMinutes = timeToMinutes(settings.closeTime);
  const courtIds = venues.flatMap((venue) => venue.courts.map((court) => court.id));

  if (
    courtIds.length === 0 ||
    Number.isNaN(openingMinutes) ||
    Number.isNaN(closingMinutes)
  ) {
    for (const venue of venues) {
      result.set(venue.slug, { dateKey, hasAvailability: false, nextTime: null });
    }
    return result;
  }

  const bookings = await prisma.booking.findMany({
    where: {
      courtId: { in: courtIds },
      playDate: dateKey,
      status: { in: ["PENDING", "CONFIRMED"] },
    },
    select: { courtId: true, startTime: true, endTime: true },
  });

  const bookingsByCourt = new Map<string, typeof bookings>();
  for (const booking of bookings) {
    const list = bookingsByCourt.get(booking.courtId) ?? [];
    list.push(booking);
    bookingsByCourt.set(booking.courtId, list);
  }

  const now = Date.now();
  const todayKey = getBusinessDateKey();

  for (const venue of venues) {
    let nextTime: string | null = null;

    for (const court of venue.courts) {
      const courtBookings = bookingsByCourt.get(court.id) ?? [];

      for (
        let start = openingMinutes;
        start + 60 <= closingMinutes;
        start += 60
      ) {
        const startTime = minutesToTime(start);
        const endTime = minutesToTime(start + 60);

        const booked = courtBookings.some((booking) =>
          isTimeOverlap(startTime, endTime, booking.startTime, booking.endTime),
        );

        const startEpoch = toBookingEpoch(dateKey, startTime);
        const past = dateKey === todayKey && startEpoch <= now;

        if (booked || past) continue;

        if (!nextTime || startTime < nextTime) nextTime = startTime;
      }
    }

    result.set(venue.slug, {
      dateKey,
      hasAvailability: nextTime !== null,
      nextTime,
    });
  }

  return result;
}

export function formatNextAvailableLabel(
  dateKey: string,
  nextTime: string | null,
) {
  if (!nextTime) return "Penuh untuk tanggal ini";

  if (dateKey === getBusinessDateKey()) return `Today, ${nextTime}`;
  if (dateKey === addDays(getBusinessDateKey(), 1)) return `Tomorrow, ${nextTime}`;

  return `${dateKey}, ${nextTime}`;
}
