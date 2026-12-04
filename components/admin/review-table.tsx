"use client";

import Link from "next/link";
import { Star } from "lucide-react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AdminReview } from "@/lib/redux/admin-api";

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

// Format waktu ISO ke tanggal lokal.
function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Deretan bintang kecil untuk nilai rating.
function RatingStars({ rating }: { rating: number }) {
  return (
    <span
      className="flex items-center gap-0.5"
      aria-label={`${rating} dari 5 bintang`}
    >
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          className={
            value <= rating
              ? "size-3 fill-amber-400 text-amber-400"
              : "size-3 text-slate-300"
          }
        />
      ))}
    </span>
  );
}

export function ReviewTable({ reviews }: { reviews: AdminReview[] }) {
  return (
    <Table className="min-w-[980px]">
      <TableHeader className="bg-slate-50">
        <TableRow>
          <TableHead className="min-w-[200px] pl-5">Pelanggan</TableHead>
          <TableHead className="min-w-[170px]">Venue</TableHead>
          <TableHead className="w-[130px]">Rating</TableHead>
          <TableHead className="min-w-[280px]">Komentar</TableHead>
          <TableHead className="w-[160px]">Tanggal</TableHead>
          <TableHead className="w-[150px] pr-5">Kode Booking</TableHead>
        </TableRow>
      </TableHeader>

      <TableBody>
        {reviews.length > 0 ? (
          reviews.map((review) => (
            <TableRow key={review.id} className="hover:bg-slate-50/70">
              <TableCell className="py-3 pl-5">
                <div className="flex items-center gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                    {getInitials(review.user.name)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {review.user.name}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {review.user.email}
                    </p>
                  </div>
                </div>
              </TableCell>

              <TableCell className="py-3">
                <Link
                  href={`/admin/venues/${review.venue.slug}`}
                  className="block min-w-0 hover:underline"
                >
                  <p className="truncate text-sm font-medium text-slate-900">
                    {review.venue.name}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {review.venue.city}
                  </p>
                </Link>
              </TableCell>

              <TableCell className="py-3">
                <div className="flex flex-col gap-1">
                  <RatingStars rating={review.rating} />
                  <span className="text-xs font-medium text-slate-500">
                    {review.rating}/5
                  </span>
                </div>
              </TableCell>

              <TableCell className="py-3">
                {review.comment ? (
                  <p className="line-clamp-2 max-w-[28rem] text-sm leading-6 text-slate-600">
                    {review.comment}
                  </p>
                ) : (
                  <span className="text-xs italic text-slate-400">
                    Tanpa komentar
                  </span>
                )}
              </TableCell>

              <TableCell className="py-3 text-xs text-slate-500">
                {formatDateTime(review.createdAt)}
              </TableCell>

              <TableCell className="py-3 pr-5">
                <span className="inline-flex rounded-md bg-slate-100 px-2 py-1 font-mono text-[11px] font-semibold text-slate-700">
                  {review.booking.orderCode}
                </span>
              </TableCell>
            </TableRow>
          ))
        ) : (
          <TableRow>
            <TableCell
              colSpan={6}
              className="py-10 text-center text-sm text-slate-500"
            >
              Tidak ada ulasan yang cocok dengan filter.
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );
}
