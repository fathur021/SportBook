// Bagian ulasan di halaman detail venue.
// Menampilkan ringkasan rating dan komentar terbaru dari pengguna.

import { Star } from "lucide-react";

// Bentuk satu ulasan yang dikirim dari halaman server.
export type VenueReviewItem = {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: Date | string;
  user: {
    name: string;
  };
};

interface VenueReviewsProps {
  venueName: string;
  rating: number;
  reviewCount: number;
  reviews: VenueReviewItem[];
}

// Ambil huruf depan nama untuk avatar, contoh "Budi Santoso" -> "BS".
function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

// Format tanggal ulasan ke format Indonesia.
function formatReviewDate(value: Date | string): string {
  return new Date(value).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// Deretan bintang untuk satu nilai rating.
function RatingStars({ rating, size = "size-4" }: { rating: number; size?: string }) {
  return (
    <span className="flex items-center gap-0.5" aria-label={`${rating} dari 5 bintang`}>
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          className={
            value <= rating
              ? `${size} fill-amber-400 text-amber-400`
              : `${size} text-slate-300`
          }
        />
      ))}
    </span>
  );
}

export function VenueReviews({
  venueName,
  rating,
  reviewCount,
  reviews,
}: VenueReviewsProps) {
  return (
    <section id="ulasan" className="rounded-lg border bg-white p-5">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-600">
          Ulasan Pemain
        </p>
        <h2 className="mt-1 text-xl font-semibold text-slate-900">
          Pengalaman di {venueName}
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Penilaian dari pengguna yang sudah menyelesaikan booking.
        </p>
      </div>

      {reviews.length === 0 ? (
        <div className="mt-4 rounded-md bg-slate-50 px-4 py-8 text-center">
          <Star className="mx-auto size-6 text-slate-300" />
          <p className="mt-2 text-sm font-medium text-slate-600">
            Belum ada ulasan
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Jadilah yang pertama memberi rating setelah bermain di venue ini.
          </p>
        </div>
      ) : (
        <div className="mt-4 grid gap-5 md:grid-cols-[11rem_minmax(0,1fr)]">
          {/* Ringkasan rating */}
          <div className="flex flex-col items-start gap-1 rounded-md bg-slate-50 px-4 py-4">
            <p className="text-3xl font-bold text-slate-900">
              {rating.toFixed(1)}
            </p>
            <RatingStars rating={Math.round(rating)} />
            <p className="text-xs text-slate-500">
              {reviewCount} ulasan
            </p>
          </div>

          {/* Daftar komentar terbaru */}
          <div className="flex flex-col divide-y divide-slate-100">
            {reviews.map((review) => (
              <article key={review.id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex items-start gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                    {getInitials(review.user.name)}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900">
                        {review.user.name}
                      </p>
                      <span className="text-xs text-slate-400">
                        {formatReviewDate(review.createdAt)}
                      </span>
                    </div>

                    <div className="mt-1 flex items-center gap-2">
                      <RatingStars rating={review.rating} size="size-3.5" />
                      <span className="text-xs font-medium text-slate-500">
                        {review.rating}/5
                      </span>
                    </div>

                    {review.comment ? (
                      <p className="mt-2 text-sm leading-6 text-slate-600">
                        {review.comment}
                      </p>
                    ) : (
                      <p className="mt-2 text-xs italic text-slate-400">
                        Tanpa komentar.
                      </p>
                    )}
                  </div>
                </div>
              </article>
            ))}

            {reviewCount > reviews.length ? (
              <p className="pt-4 text-xs text-slate-500">
                Menampilkan {reviews.length} ulasan terbaru dari {reviewCount}{" "}
                ulasan.
              </p>
            ) : null}
          </div>
        </div>
      )}
    </section>
  );
}
