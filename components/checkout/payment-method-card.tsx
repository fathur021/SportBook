"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCircle2,
  CreditCard,
  Landmark,
  Lock,
  QrCode,
  RotateCcw,
  ShieldCheck,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import toast from "react-hot-toast";

import { Card } from "@/components/ui/card";
import { formatRupiah } from "@/lib/common/format-rupiah";

// Memperkaya tipe global: setelah script Midtrans dimuat, window.snap tersedia di browser
declare global {
  interface Window {
    snap?: { pay: (token: string, opts?: object) => void };
  }
}

interface PaymentMethodCardProps {
  venueName?: string;
  grandTotal?: number;
  bookingId: string;
}

type PaymentMethodItemProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  badge?: string;
};

function PaymentMethodItem({
  icon: Icon,
  title,
  description,
  badge,
}: PaymentMethodItemProps) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-emerald-700 ring-1 ring-slate-200">
        <Icon className="h-4 w-4" />
      </span>

      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-slate-900">{title}</span>
          {badge ? (
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
              {badge}
            </span>
          ) : null}
        </div>
        <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
          {description}
        </p>
      </div>
    </div>
  );
}

export function PaymentMethodCard({
  venueName = "Gelora Padel",
  grandTotal = 495000,
  bookingId,
}: PaymentMethodCardProps) {
  const router = useRouter();
  const [agreeTerms, setAgreeTerms] = useState<boolean>(true);
  // status "sedang memproses" supaya tombol tidak bisa di-double-click
  const [paying, setPaying] = useState<boolean>(false);

  const handlePayNow = async () => {
    try {
      setPaying(true);
      // Panggil endpoint server untuk membuat transaksi Snap.
      const res = await fetch(`/bookings/${bookingId}/pay`, {
        method: "POST",
        headers: { "content-type": "application/json" },
      });

      const json = (await res.json()) as {
        data?: { paymentId: string; token: string };
        error?: string;
      };

      if (!res.ok || !json.data?.token) {
        toast.error(json.error ?? "Gagal memulai pembayaran");
        return;
      }

      // Buka popup Midtrans. Di sinilah pengguna memilih metode pembayaran.
      const snapPay = window.snap?.pay;
      if (typeof snapPay !== "function") {
        toast.error("Halaman pembayaran belum siap, coba lagi");
        return;
      }

      snapPay.call(window.snap, json.data.token, {
        onSuccess: () => {
          router.push(`/checkout/success?paymentId=${json.data!.paymentId}`);
        },
        onPending: () => {
          router.push(`/checkout/success?paymentId=${json.data!.paymentId}`);
        },
        onError: (error: unknown) => {
          console.error("Pembayaran error", error);
          toast.error("Pembayaran gagal diproses. Silakan coba lagi.");
        },
      });
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* KARTU 1: INFORMASI PEMBAYARAN */}
      <Card className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="border-b bg-linear-to-r from-emerald-50 via-white to-sky-50 p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-sm">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Pembayaran Aman via Midtrans
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  Pilih metode pembayaran di halaman Midtrans setelah kamu klik
                  tombol bayar.
                </p>
              </div>
            </div>

            <span className="hidden shrink-0 rounded-full border border-emerald-200 bg-white px-2.5 py-1 text-[10px] font-bold text-emerald-700 sm:inline-flex">
              AMAN
            </span>
          </div>
        </div>

        <div className="p-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <PaymentMethodItem
              icon={QrCode}
              title="QRIS"
              description="Scan dengan aplikasi bank atau e-wallet apa pun."
              badge="Instan"
            />
            <PaymentMethodItem
              icon={Wallet}
              title="E-Wallet"
              description="DANA, GoPay, ShopeePay, dan OVO."
            />
            <PaymentMethodItem
              icon={Landmark}
              title="Virtual Account"
              description="BCA, BNI, BRI, Mandiri, dan Permata."
            />
            <PaymentMethodItem
              icon={CreditCard}
              title="Kartu Kredit / Debit"
              description="Visa, Mastercard, dan JCB dengan 3D Secure."
            />
          </div>

          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-100 bg-emerald-50/70 p-3.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <p className="text-xs leading-relaxed text-emerald-900">
              Metode yang aktif di akun Midtrans akan muncul otomatis di popup
              pembayaran. Kamu tidak perlu memilihnya di halaman ini.
            </p>
          </div>
        </div>
      </Card>

      {/* KARTU 2: KONFIRMASI & TOMBOL BAYAR */}
      <Card className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between gap-4 rounded-xl bg-slate-50 px-4 py-3">
          <span className="text-sm text-slate-600">Total pembayaran</span>
          <span className="text-lg font-bold text-slate-900">
            {formatRupiah(grandTotal)}
          </span>
        </div>

        <div className="mt-4 flex items-start gap-3">
          <button
            type="button"
            role="checkbox"
            aria-checked={agreeTerms}
            aria-label="Setujui syarat dan ketentuan"
            onClick={() => setAgreeTerms(!agreeTerms)}
            className={`mt-0.5 flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded border transition-colors ${
              agreeTerms
                ? "border-emerald-700 bg-emerald-700 text-white"
                : "border-slate-300 bg-white"
            }`}
          >
            {agreeTerms ? <Check className="h-3 w-3 stroke-[3]" /> : null}
          </button>
          <p className="text-xs leading-relaxed text-slate-600">
            Saya menyetujui{" "}
            <span className="font-semibold text-emerald-700">
              Syarat & Ketentuan SportBook
            </span>{" "}
            dan aturan venue{" "}
            <span className="font-semibold text-slate-800">{venueName}</span>.
            Pembatalan mengikuti kebijakan yang berlaku.
          </p>
        </div>

        <button
          type="button"
          disabled={paying || !agreeTerms}
          onClick={handlePayNow}
          className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#03624c] px-6 py-3.5 text-base font-bold text-white shadow-sm transition-all hover:bg-[#02523f] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Lock className="h-4 w-4" />
          <span>
            {paying ? "Menyiapkan pembayaran..." : "Lanjut ke Pembayaran"}
          </span>
        </button>

        <p className="mt-3 text-center text-[11px] text-slate-500">
          Kamu akan diarahkan ke halaman pembayaran aman Midtrans.
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[11px] font-medium text-slate-500">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>Diproses oleh Midtrans</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 text-emerald-600" />
            <span>Enkripsi 256-bit</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            <span>Konfirmasi otomatis</span>
          </div>
          <div className="flex items-center gap-1.5">
            <RotateCcw className="h-3.5 w-3.5 text-emerald-600" />
            <span>Refund sesuai kebijakan</span>
          </div>
        </div>
      </Card>
    </div>
  );
}
