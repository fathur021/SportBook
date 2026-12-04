import { prisma } from "@/lib/common/prisma";
export function findBookingForReview(bookingId: string) {
  return prisma.booking.findUnique({
    where: { id: bookingId },
    select: {
      id: true,
      userId: true,
      playDate: true,
      startTime: true,
      endTime: true,
      status: true,
      payment: {
        select: {
          status: true,
        },
      },
      court: {
        select: {
          venueId: true,
        },
      },
    },
  });
}

export function findReviewByBookingId(bookingId: string) {
  return prisma.review.findUnique({
    where: { bookingId },
    select: {
      id: true,
      rating: true,
      comment: true,
      createdAt: true,
    },
  });
}
type CreateReviewData = {
  bookingId: string;
  venueId: string;
  userId: string;
  rating: number;
  comment: string | null;
};

export function createReviewForBooking(data: CreateReviewData) {
  return prisma.$transaction(async (tx) => {
    const review = await tx.review.create({
      data,
      select: {
        id: true,
        rating: true,
        comment: true,
        createdAt: true,
      },
    });
    const stats = await tx.review.aggregate({
      where: { venueId: data.venueId },
      _avg: { rating: true },
      _count: { rating: true },
    });
    await tx.venue.update({
      where: { id: data.venueId },
      data: {
        ratingAvg: stats._avg.rating ?? 0,
        reviewCount: stats._count.rating,
      },
    });
    return review;
  });
}

export function findVenueForReviews(slug:string){
    return prisma.venue.findFirst({
        where:{
            slug,
            isActive:true
        },
        select:{
            id:true,
            name:true,
            slug:true,
            ratingAvg:true,
            reviewCount:true,
        }
    })
}

export function findVenueReviews(venueId: string, take: number) {
  return prisma.review.findMany({
    where: {
      venueId,
    },
    orderBy: { createdAt: "desc" },
    take,
    select: {
      id: true,
      rating: true,
      comment: true,
      createdAt: true,
      user: {
        select: {
          name: true,
          image: true,
        },
      },
    },
  });
}

// Daftar semua review untuk halaman admin.
export function findAdminReviews(take: number) {
  return prisma.review.findMany({
    orderBy: { createdAt: "desc" },
    take,
    select: {
      id: true,
      rating: true,
      comment: true,
      createdAt: true,
      user: {
        select: {
          name: true,
          email: true,
        },
      },
      venue: {
        select: {
          name: true,
          slug: true,
          city: true,
        },
      },
      booking: {
        select: {
          orderCode: true,
        },
      },
    },
  });
}

export function countReviews() {
  return prisma.review.count();
}

export function getReviewRatingStats() {
  return prisma.review.aggregate({
    _avg: { rating: true },
  });
}

export function countReviewedVenues() {
  return prisma.review.groupBy({
    by: ["venueId"],
  });
}