// Membaca header request agar sesi login bisa diperiksa di server.
import { headers } from "next/headers";

// Modul autentikasi, database, dan pengaturan aplikasi.
import { auth } from "@/lib/auth/auth";
import { prisma } from "@/lib/common/prisma";
import { getSettingsService } from "@/modules/settings/settings.service";

// GET dipanggil frontend untuk meminta daftar notifikasi.
export async function GET() {
  // Cari sesi pengguna dari cookie request.
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  // Tolak request jika pengguna belum login.
  if (!session) {
    return Response.json(
      { error: "Silakan login terlebih dahulu" },
      { status: 401 },
    );
  }

  // Ambil durasi pembayaran yang diatur di aplikasi.
  const settings = await getSettingsService();
  // Ubah durasi menit menjadi milidetik.
  const holdMs = settings.paymentWindowMinutes * 60 * 1000;
  // Waktu ini menjadi batas untuk booking yang masih bisa dibayar.
  const holdCutoff = new Date(Date.now() - holdMs);

  // Ambil booking PENDING milik pengguna yang belum dibayar.
  const bookings = await prisma.booking.findMany({
    where: {
      // Pastikan data hanya milik pengguna yang sedang login.
      userId: session.user.id,
      status: "PENDING",
      // Abaikan booking yang sudah melewati batas waktu pembayaran.
      createdAt: { gte: holdCutoff },
      // Pembayaran belum dibuat atau masih berstatus PENDING.
      OR: [
        { payment: { is: null } },
        { payment: { status: "PENDING" } },
      ],
    },
    // Urutkan booking terbaru di bagian atas.
    orderBy: { createdAt: "desc" },
    // Ambil kolom yang diperlukan oleh tampilan notifikasi saja.
    select: {
      id: true,
      orderCode: true,
      playDate: true,
      startTime: true,
      endTime: true,
      totalPrice: true,
      court: {
        select: {
          name: true,
          venue: {
            select: {
              name: true,
            },
          },
        },
      },
    },
  });

  // Bentuk ulang data database menjadi item notifikasi untuk frontend.
  const notifications = bookings.map((booking) => ({
    id: booking.id,
    orderCode: booking.orderCode,
    playDate: booking.playDate,
    startTime: booking.startTime,
    endTime: booking.endTime,
    totalPrice: booking.totalPrice,
    courtName: booking.court.name,
    venueName: booking.court.venue.name,
  }));

  // Kirim daftar notifikasi dalam bentuk JSON.
  return Response.json({ notifications });
}
