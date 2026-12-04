"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type ExistingReview = {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
};

type ReviewStatusData = {
  bookingId: string;
  canReview: boolean;
  reviewed: boolean;
  review: ExistingReview | null;
  reason: string | null;
};

interface ReviewDialogProps {
  bookingId: string;
  venueName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onReviewed?: () => void;
}

const RATING_LABELS = [
  "Sangat buruk",
  "Buruk",
  "Cukup",
  "Baik",
  "Sangat baik",
];

export function ReviewDialog({
  bookingId,
  venueName,
  open,
  onOpenChange,
  onReviewed,
}: ReviewDialogProps) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [status, setStatus] = useState<ReviewStatusData | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Cek status review dari backend setiap kali dialog dibuka.
  useEffect(() => {
    if (!open) return;

    let active = true;

    fetch(`/bookings/${bookingId}/review`)
      .then(async (res) => {
        const json = (await res.json()) as {
          data?: ReviewStatusData;
          error?: string;
        };

        if (!res.ok || !json.data) {
          throw new Error(json.error ?? "Gagal memuat status rating");
        }

        if (!active) return;

        setStatus(json.data);

        if (json.data.review) {
          setRating(json.data.review.rating);
          setComment(json.data.review.comment ?? "");
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Gagal memuat status rating",
        );
      })
      .finally(() => {
        if (active) setLoadingStatus(false);
      });

    return () => {
      active = false;
    };
  }, [open, bookingId]);

  const handleSubmit = async () => {
    if (!rating) {
      setError("Pilih bintang dulu ya");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/bookings/${bookingId}/review`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          rating,
          comment: comment.trim() || null,
        }),
      });

      const json = (await res.json()) as {
        data?: ExistingReview;
        error?: string;
      };

      const saved = json.data;

      if (!res.ok || !saved) {
        throw new Error(json.error ?? "Gagal menyimpan rating");
      }

      setStatus((prev) =>
        prev
          ? {
              ...prev,
              reviewed: true,
              canReview: false,
              review: saved,
            }
          : prev,
      );

      onReviewed?.();
      onOpenChange(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan rating",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const isReviewed = status?.reviewed ?? false;
  const canSubmit = status?.canReview ?? false;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Beri Rating Venue</DialogTitle>
          <DialogDescription>{venueName}</DialogDescription>
        </DialogHeader>

        {loadingStatus ? (
          <p className="text-sm text-slate-500">Mengecek status rating...</p>
        ) : error ? (
          <p className="text-sm text-red-600">{error}</p>
        ) : isReviewed ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((value) => (
                <Star
                  key={value}
                  className={
                    value <= rating
                      ? "size-6 fill-amber-400 text-amber-400"
                      : "size-6 text-slate-300"
                  }
                />
              ))}
            </div>

            <p className="text-sm font-semibold text-slate-800">
              {RATING_LABELS[rating - 1]}
            </p>

            {status?.review?.comment ? (
              <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
                {status.review.comment}
              </p>
            ) : null}

            {status?.review?.createdAt ? (
              <p className="text-xs text-slate-400">
                Dinilai pada{" "}
                {new Date(status.review.createdAt).toLocaleDateString("id-ID")}
              </p>
            ) : null}
          </div>
        ) : !canSubmit ? (
          <p className="text-sm text-amber-700">
            {status?.reason ?? "Booking belum bisa dinilai"}
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <span className="text-sm font-semibold text-slate-800">
                Pilih bintang
              </span>

              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    disabled={submitting}
                    onClick={() => setRating(value)}
                    aria-label={`${value} bintang`}
                    className="rounded-md p-1 transition hover:bg-slate-100"
                  >
                    <Star
                      className={
                        value <= rating
                          ? "size-7 fill-amber-400 text-amber-400"
                          : "size-7 text-slate-300"
                      }
                    />
                  </button>
                ))}
              </div>

              <span className="text-xs text-slate-500">
                {rating ? RATING_LABELS[rating - 1] : "Belum memilih bintang"}
              </span>
            </div>

            <div className="flex flex-col gap-2">
              <label
                htmlFor="review-comment"
                className="text-sm font-semibold text-slate-800"
              >
                Komentar <span className="font-normal text-slate-400">(opsional)</span>
              </label>

              <Textarea
                id="review-comment"
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                placeholder="Ceritakan pengalamanmu main di venue ini..."
                maxLength={1000}
                disabled={submitting}
              />
            </div>

            {error ? <p className="text-xs text-red-600">{error}</p> : null}
          </div>
        )}

        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Tutup
          </Button>

          {canSubmit && !isReviewed ? (
            <Button
              variant="brand"
              onClick={handleSubmit}
              disabled={submitting || !rating}
            >
              {submitting ? "Menyimpan..." : "Kirim Rating"}
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
