"use client";

// Komponen ini berjalan di browser karena memakai state dan efek.
// Hook untuk efek browser dan penyimpanan data komponen.
import { useEffect, useState } from "react";
// Link untuk berpindah halaman tanpa reload penuh.
import Link from "next/link";
// Ikon lonceng.
import { BellIcon } from "lucide-react";

// Komponen popover untuk menu yang muncul saat lonceng ditekan.
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
// Hook untuk mengetahui status login pengguna.
import { authClient } from "@/lib/auth/auth-client";
// Formatter tanggal dan harga untuk tampilan Indonesia.
import { formatDateKey } from "@/lib/common/datetime";
import { formatRupiah } from "@/lib/common/format-rupiah";

// Bentuk data untuk satu notifikasi booking.
type Notification = {
  id: string; // ID booking untuk membuat tautan checkout.
  orderCode: string; // Kode pesanan booking.
  playDate: string; // Tanggal booking.
  startTime: string; // Jam mulai booking.
  endTime: string; // Jam selesai booking.
  totalPrice: number; // Harga booking dalam angka.
  courtName: string; // Nama lapangan.
  venueName: string; // Nama tempat olahraga.
};

// Bentuk respons API yang berisi daftar notifikasi.
type NotificationResponse = {
  notifications: Notification[]; // Daftar berisi nol atau lebih item.
};

// Menampilkan lonceng dan daftar booking yang menunggu pembayaran.
export function NotificationBell() {
  // Ambil sesi login dan status saat sesi masih diperiksa.
  const { data: session, isPending } = authClient.useSession();
  // Simpan ID pengguna untuk mengetahui akun yang sedang aktif.
  const userId = session?.user.id;
  // Simpan daftar notifikasi yang diterima dari API.
  const [notifications, setNotifications] = useState<Notification[]>([]);

  // Muat ulang notifikasi saat pengguna login atau berganti akun.
  useEffect(() => {
    // Kosongkan notifikasi jika pengguna belum login.
    if (!userId) {
      setNotifications([]);
      return;
    }

    // Penanda agar fetch tidak mengubah state setelah komponen ditutup.
    let isActive = true;

    // Meminta daftar notifikasi ke API.
    async function loadNotifications() {
      try {
        // Minta data terbaru dan hindari cache browser.
        const response = await fetch("/api/notifications", {
          cache: "no-store",
        });

        // Kosongkan daftar jika API mengembalikan error.
        if (!response.ok) {
          if (isActive) setNotifications([]);
          return;
        }

        // Baca JSON dengan bentuk respons yang sudah diberi tipe.
        const result = (await response.json()) as NotificationResponse;

        // Simpan daftar notifikasi jika komponen masih aktif.
        if (isActive) {
          setNotifications(result.notifications);
        }
      } catch {
        // Jika request gagal, tampilkan daftar kosong.
        if (isActive) setNotifications([]);
      }
    }

    // Ambil data segera saat efek mulai berjalan.
    void loadNotifications();

    // Periksa lagi setiap 30 detik agar status tetap terbaru.
    const intervalId = window.setInterval(() => {
      void loadNotifications();
    }, 30_000);

    // Hentikan pemeriksaan berkala saat efek dibersihkan.
    return () => {
      isActive = false;
      window.clearInterval(intervalId);
    };
  }, [userId]);

  // Sembunyikan lonceng selama sesi diperiksa atau pengguna belum login.
  if (isPending || !userId) {
    return null;
  }

  // Gambar lonceng, jumlah notifikasi, dan panel daftar.
  return (
    <Popover>
      {/* Tombol untuk membuka panel notifikasi. */}
      <PopoverTrigger
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-md hover:bg-accent"
        aria-label={`Notifikasi pembayaran, ${notifications.length} booking belum dibayar`}
      >
        {/* Ikon lonceng. */}
        <BellIcon className="h-5 w-5" />

        {/* Badge merah hanya terlihat jika ada notifikasi. */}
        {notifications.length > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
            {notifications.length > 9 ? "9+" : notifications.length}
          </span>
        )}
      </PopoverTrigger>

      {/* Panel yang dibuka saat lonceng ditekan. */}
      <PopoverContent align="end" className="w-80">
        <PopoverHeader>
          <PopoverTitle>Notifikasi pembayaran</PopoverTitle>
        </PopoverHeader>

        {/* Tampilkan pesan kosong atau daftar booking. */}
        {notifications.length === 0 ? (
          <p className="px-2 py-3 text-sm text-muted-foreground">
            Tidak ada booking yang menunggu pembayaran.
          </p>
        ) : (
          <div className="max-h-80 overflow-y-auto">
            {/* Buat satu tautan untuk setiap booking yang belum dibayar. */}
            {notifications.map((notification) => (
              <Link
                key={notification.id}
                href={`/checkout?bookingId=${notification.id}`}
                className="block rounded-md p-3 hover:bg-accent"
              >
                {/* Judul dan nama tempat/lapangan. */}
                <p className="text-sm font-semibold">Booking belum dibayar</p>
                {/* Tanggal dan jam main booking. */}
                <p className="mt-1 text-xs text-muted-foreground">
                  {notification.venueName} · {notification.courtName}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {formatDateKey(notification.playDate, "weekdayLongShortMonth")}
                  {", "}
                  {notification.startTime}–{notification.endTime}
                </p>
                {/* Total harga yang harus dibayar. */}
                <p className="mt-1 text-sm font-medium">
                  {formatRupiah(notification.totalPrice)}
                </p>
                {/* Petunjuk bahwa item dapat ditekan untuk membayar. */}
                <p className="mt-1 text-xs text-emerald-700">
                  Tekan untuk lanjut ke pembayaran
                </p>
              </Link>
            ))}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
