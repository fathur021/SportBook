import { Prisma } from "@/lib/generated/prisma/client";

import { toBookingEpoch } from "@/lib/common/datetime";
import {
  countReviewedVenues,
  countReviews,
  createReviewForBooking,
  findAdminReviews,
  findBookingForReview,
  findReviewByBookingId,
  findVenueForReviews,
  findVenueReviews,
  getReviewRatingStats,
} from "./review.repository";
import type { CreateReviewInput } from "./review.schema";

export class ReviewBookingNotFoundError extends Error {
  constructor() {
    super("Booking tidak ditemukan");
    this.name = "ReviewBookingNotFoundError";
  }
}

export class ReviewAccessDeniedError extends Error {
  constructor() {
    super("Anda tidak memiliki akses ke booking ini");
    this.name = "ReviewAccessDeniedError";
  }
}

export class ReviewNotEligibleError extends Error {
  constructor(message = "Booking belum bisa dinilai") {
    super(message);
    this.name = "ReviewNotEligibleError";
  }
}

export class ReviewAlreadyExistsError extends Error {
  constructor() {
    super("Booking ini sudah pernah dinilai");
    this.name = "ReviewAlreadyExistsError";
  }
}

export class ReviewVenueNotFoundError extends Error {
  constructor() {
    super("Venue tidak ditemukan");
    this.name = "ReviewVenueNotFoundError";
  }
}

// Tipe booking untuk review, diambil dari return findBookingForReview.
// Awaited buka Promise, NonNullable buang null (booking tidak ketemu).
type BookingForReview = NonNullable<
  Awaited<ReturnType<typeof findBookingForReview>>
>;
//cek apakah jam selesai main sudah lewat
//ini fungsi untuk cek waktu
function isPastEndTime(booking: BookingForReview) {
  //ubah ke wauktu absolute (epoch) untuk dibandingkan dengan waktu sekarang
  const endEpoch = toBookingEpoch(booking.playDate, booking.endTime);
  return Number.isFinite(endEpoch) && endEpoch <= Date.now(); // Bandingkan dengan waktu sekarang.
}

function getReviewBlockedReason(
  booking: BookingForReview, //data booking yang diambil dari findBookingForReview
  hasReview: boolean, //apakah booking sudah pernah direview
) {
  if (hasReview) return "Booking ini sudah pernah dinilai";
  if (booking.status === "CANCELLED")
    return "Booking yang dibatalkan tidak bisa dinilai";
  if (!isPastEndTime(booking))
    return "Rating bisa di berikan setelah jam main selesai";
  const paid = booking.payment?.status === "PAID";
  const confirmed = booking.status === "CONFIRMED";
  const completed = booking.status === "COMPLETED";
  if (!paid && !confirmed && !completed) {
    return "Booking belum dibayar";
  }

  return null; //Tidak ada alasan blokir.
}

export async function createReviewService(
  userId: string,
  bookingId: string,
  input: CreateReviewInput,
) {
  //ambil data booking untuk review
  const booking = await findBookingForReview(bookingId);
  if (!booking) {
    throw new ReviewBookingNotFoundError();
  }
  //pastikan user yang bikin review adalah user yang punya booking
  if (booking.userId !== userId) {
    throw new ReviewAccessDeniedError();
  }
  //cek apakah booking sudah pernah direview
  const existing = await findReviewByBookingId(bookingId);
  //Ambil alasan blokir.
  const blockedReason = getReviewBlockedReason(booking, Boolean(existing));
  if (blockedReason) {
    throw new ReviewNotEligibleError(blockedReason);
  }
  try {
    return await createReviewForBooking({
      bookingId,
      venueId: booking.court.venueId,
      userId,
      rating: input.rating,
      comment: input.comment ?? null,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new ReviewAlreadyExistsError();
    }
    throw error;
  }
}

//Cek status review untuk satu booking.
//fungsi status review
export async function getReviewStatusService(userId: string, bookingId: string) {
  //ambil booking
  const booking = await findBookingForReview(bookingId);
  if (!booking) {
    throw new ReviewBookingNotFoundError();
  }
  //pastikan user yang bikin review adalah user yang punya booking
  if (booking.userId !== userId) {
    throw new ReviewAccessDeniedError();
  }
  //cek review lama
  const review = await findReviewByBookingId(bookingId);
  //alasan blokir review
  const blockedReason = getReviewBlockedReason(booking, Boolean(review));
  //kembalikan status review
  return {
    bookingId,
    canReview: blockedReason === null,
    reviewed: Boolean(review),
    review,
    reason: blockedReason,
  };
}
//ambil daftar review venue untuk public
export async function listVenueReviewsService(slug: string, limit: number) {
  //cari venue berdasarkan slug
  const venue = await findVenueForReviews(slug);
  if (!venue) {
    throw new ReviewVenueNotFoundError();
  }
  //ambil review venue
  const reviews = await findVenueReviews(venue.id, limit);
  return {
    venue,
    reviews,
  };
}

//ambil semua review untuk halaman admin beserta ringkasannya
export async function listAdminReviewsService() {
  const [reviews, total, ratingStats, reviewedVenues] = await Promise.all([
    findAdminReviews(200),
    countReviews(),
    getReviewRatingStats(),
    countReviewedVenues(),
  ]);

  return {
    reviews,
    total,
    ratingAvg: ratingStats._avg.rating ?? 0,
    venueCount: reviewedVenues.length,
  };
}
