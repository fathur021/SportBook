"use client";

import { useMemo, useState } from "react";
import { Building2, MessageSquare, Search, Star } from "lucide-react";

import { ReviewTable } from "@/components/admin/reviews/review-table";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useGetAdminReviewsQuery } from "@/lib/redux/admin-api";

// Pilihan filter rating. "all" berarti semua nilai.
type RatingFilter = "all" | "1" | "2" | "3" | "4" | "5";

export default function AdminReviewsPage() {
  const [search, setSearch] = useState("");
  const [ratingFilter, setRatingFilter] = useState<RatingFilter>("all");

  const { data, isLoading, isError } = useGetAdminReviewsQuery();

  const allReviews = useMemo(() => data?.reviews ?? [], [data]);

  // Saring ulasan berdasarkan kata kunci dan nilai rating.
  const filteredReviews = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return allReviews.filter((review) => {
      const matchRating =
        ratingFilter === "all" || review.rating === Number(ratingFilter);
      const matchKeyword =
        keyword.length === 0 ||
        [
          review.user.name,
          review.user.email,
          review.venue.name,
          review.venue.city,
          review.comment ?? "",
          review.booking.orderCode,
        ]
          .join(" ")
          .toLowerCase()
          .includes(keyword);

      return matchRating && matchKeyword;
    });
  }, [allReviews, ratingFilter, search]);

  const summaryCards = [
    {
      key: "total",
      label: "Total Ulasan",
      value: String(data?.total ?? 0),
      note: "Semua ulasan yang masuk",
      icon: MessageSquare,
      iconClassName: "bg-slate-100 text-slate-600",
    },
    {
      key: "rating",
      label: "Rating Rata-rata",
      value:
        data && data.total > 0 ? data.ratingAvg.toFixed(1) : "-",
      note: "Dari seluruh ulasan",
      icon: Star,
      iconClassName: "bg-amber-50 text-amber-600",
    },
    {
      key: "venue",
      label: "Venue Dinilai",
      value: String(data?.venueCount ?? 0),
      note: "Venue yang sudah punya ulasan",
      icon: Building2,
      iconClassName: "bg-emerald-50 text-emerald-700",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header halaman */}
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-700">
          Operasional
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Ulasan & Rating
        </h1>
        <p className="mt-1.5 text-sm text-slate-500">
          Pantau penilaian dan komentar pengguna dari semua venue.
        </p>
      </div>

      {/* Ringkasan ulasan */}
      <section className="grid gap-4 sm:grid-cols-3">
        {summaryCards.map((card) => {
          const Icon = card.icon;

          return (
            <article
              key={card.key}
              className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div>
                <p className="text-sm text-slate-500">{card.label}</p>
                <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                  {card.value}
                </p>
                <p className="mt-1 text-xs text-slate-500">{card.note}</p>
              </div>
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${card.iconClassName}`}
              >
                <Icon className="h-5 w-5" />
              </div>
            </article>
          );
        })}
      </section>

      {/* Daftar ulasan */}
      <Card className="py-0">
        <CardHeader className="border-b py-4">
          <CardTitle>Daftar Ulasan</CardTitle>
          <CardDescription>
            Menampilkan {filteredReviews.length} dari {allReviews.length} ulasan
            terbaru.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-4">
          {/* Pencarian dan filter rating */}
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative w-full sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari pelanggan, venue, atau komentar..."
                className="pl-9"
              />
            </div>

            <Select
              value={ratingFilter}
              onValueChange={(value) =>
                setRatingFilter((value ?? "all") as RatingFilter)
              }
            >
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Semua rating" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua rating</SelectItem>
                <SelectItem value="5">5 bintang</SelectItem>
                <SelectItem value="4">4 bintang</SelectItem>
                <SelectItem value="3">3 bintang</SelectItem>
                <SelectItem value="2">2 bintang</SelectItem>
                <SelectItem value="1">1 bintang</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {isLoading ? (
            <p className="py-10 text-center text-sm text-slate-500">
              Memuat ulasan...
            </p>
          ) : isError ? (
            <p className="py-10 text-center text-sm text-red-500">
              Gagal memuat ulasan. Coba muat ulang halaman.
            </p>
          ) : (
            <ReviewTable reviews={filteredReviews} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
