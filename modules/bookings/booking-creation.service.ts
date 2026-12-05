import {
  getBusinessDateKey,
  isTimeOverlap,
  minutesToTime,
  timeToMinutes,
  toBookingEpoch,
} from "@/lib/common/datetime";
import { CourtNotFoundError } from "../courts/court.service";
import {
  BookingDateNotAllowedError,
  EquipmentStockError,
  EquipmentUnavailableError,
  InvalidOperatingHourError,
  InvalidSessionDurationError,
  PastDateError,
  SlotAlreadyPassedError,
  SlotUnavailableError,
} from "./booking.errors";
import {
  acquireVenueDateLock,
  cancelExpiredBookings,
  findBookingConflictList,
  findCourtById,
  findEquipmentsForBooking,
  findOverlappingEquipmentUsage,
  insertBooking,
  runInTransaction,
} from "./booking.repository";
import type { CreateBookingInput } from "./booking.schema";
import { getSettingsService } from "../settings/settings.service";
import { ACTIVE_STATUSES } from "./booking.constants";

const DAY_MS = 24 * 60 * 60 * 1000;
function generateOrderCode() {
  const timestamp = Date.now();
  const random = Math.random().toString(36).slice(2, 6).toUpperCase();

  return `SPB-${timestamp}-${random}`;
}

//2. Buat Booking baru
export async function createBookingService(
  // ID user yang sedang login, dikirim dari controller.
  userId: string,
  // Data booking yang sudah lolos validasi Zod.
  input: CreateBookingInput,
) {
  // Ambil pengaturan global sekali di awal.
  // Isinya jam operasional, batas durasi, dan aturan tanggal.
  const settings = await getSettingsService();

  // Cek apakah durasi terlalu pendek.
  // < artinya lebih kecil dari batas minimal.
  if (
    input.durationHour < settings.minSessionHours ||
    // || artinya "atau". Cukup salah satu terpenuhi, langsung ditolak.
    input.durationHour > settings.maxSessionHours
  ) {
    // Lempar error berisi batas yang berlaku sekarang.
    throw new InvalidSessionDurationError(
      settings.minSessionHours,
      settings.maxSessionHours,
    );
  }

  // Ubah jam mulai menjadi menit.
  // Contoh: "08:00" menjadi 480.
  const startMinutes = timeToMinutes(input.startTime);

  // Hitung jam selesai dalam menit.
  // durationHour x 60 mengubah jam menjadi menit.
  // Contoh: mulai 480 + 2 x 60 = 600.
  const endMinutes = startMinutes + input.durationHour * 60;

  // Jam buka dalam menit.
  const openingMinutes = timeToMinutes(settings.openTime);

  // Jam tutup dalam menit.
  const closingMinutes = timeToMinutes(settings.closeTime);

  // Mulai sebelum jam buka berarti ditolak.
  // Selesai setelah jam tutup juga ditolak.
  if (startMinutes < openingMinutes || endMinutes > closingMinutes) {
    // Pesan error memakai jam sebenarnya dari pengaturan.
    throw new InvalidOperatingHourError(settings.openTime, settings.closeTime);
  }

  // Ubah jam selesai kembali ke teks "HH:MM".
  // Contoh: 600 menjadi "10:00".
  // Nilai ini yang nanti disimpan ke database.
  const endTime = minutesToTime(endMinutes);

  // Buka transaksi database.
  // Semua perintah di dalamnya dianggap satu kesatuan.
  // Kalau ada satu error, semua perubahan dibatalkan.
  return runInTransaction(async (tx) => {
    // tx adalah koneksi khusus transaksi, bukan prisma biasa.
    // Cari lapangan berdasarkan ID.
    const court = await findCourtById(tx, input.courtId);

    // Lapangan harus ada.
    // Lapangan juga harus aktif.
    // Venue pemilik lapangan juga harus aktif.
    if (!court || !court.isActive || !court.venue.isActive) {
      throw new CourtNotFoundError();
    }

    // Simpan waktu sekarang sekali supaya semua pengecekan memakai acuan yang sama.
    const now = Date.now();

    // Tanggal hari ini ikut zona waktu venue, bukan zona server.
    // Contoh: venue Jakarta tetap memakai WIB walaupun server memakai UTC.
    const todayKey = getBusinessDateKey(new Date(now), court.venue.timeZone);

    // Tanggal yang sudah lewat selalu ditolak.
    // Format YYYY-MM-DD membuat perbandingan teks sama dengan perbandingan tanggal.
    if (input.playDate < todayKey) {
      throw new PastDateError();
    }

    // Kalau admin mematikan booking hari yang sama dan user memilih hari ini,
    // permintaan ditolak lebih awal.
    if (!settings.allowSameDayBooking && input.playDate === todayKey) {
      throw new BookingDateNotAllowedError(
        "Booking untuk hari ini sedang tidak dibuka",
      );
    }

    // Batas paling jauh juga dihitung dari hari ini menurut venue.
    const lastAllowedDate = getBusinessDateKey(
      new Date(now + settings.maxAdvanceDays * DAY_MS),
      court.venue.timeZone,
    );

    if (input.playDate > lastAllowedDate) {
      throw new BookingDateNotAllowedError(
        `Booking hanya bisa dilakukan maksimal ${settings.maxAdvanceDays} hari ke depan`,
      );
    }

    // Ubah jam mulai ke waktu absolut menurut zona waktu venue.
    // Dipakai supaya pengecekan tidak bergantung pada zona server.
    const startEpoch = toBookingEpoch(
      input.playDate,
      input.startTime,
      court.venue.timeZone,
    );

    // Kalau jam mulai sudah lewat, hentikan sebelum ada perubahan apa pun.
    // Ini melindungi API, jadi tidak bergantung pada tombol yang mati di UI.
    if (!Number.isNaN(startEpoch) && startEpoch <= now) {
      throw new SlotAlreadyPassedError();
    }

    // Kunci venue + tanggal selama transaksi ini berjalan.
    // Dua booking bersamaan jadi antre, bukan saling mengabaikan.
    // Kunci dilepas otomatis saat transaksi selesai atau gagal.
    await acquireVenueDateLock(tx, court.venue.id, input.playDate);

    // Lepas slot yang hold-nya sudah habis sebelum cek bentrok.
    // tx dipakai supaya ikut transaksi yang sama.
    const holdMs = settings.paymentWindowMinutes * 60 * 1000;
    await cancelExpiredBookings(holdMs, tx);

    // Ambil semua booking aktif pada lapangan dan tanggal yang sama.
    const conflicts = await findBookingConflictList(
      tx,
      input.courtId,
      input.playDate,
    );

    // Cek apakah ada booking lain yang jamnya bertabrakan.
    // some = bernilai true kalau minimal satu bentrok.
    const hasOverlap = conflicts.some((existing) =>
      // isTimeOverlap membandingkan dua rentang jam.
      isTimeOverlap(
        input.startTime,
        endTime,
        existing.startTime,
        existing.endTime,
      ),
    );

    // Kalau bentrok, batalkan transaksi dan kirim error 409.
    if (hasOverlap) {
      throw new SlotUnavailableError();
    }

    // Siapkan wadah untuk equipment yang dipilih.
    // Tipe ini harus sama dengan yang diminta insertBooking.
    const equipmentData: {
      equipmentId: string;
      name: string;
      price: number;
      quantity: number;
      subtotal: number;
    }[] = [];

    // Kalau input tidak mengirim equipment, pakai array kosong.
    // ?? artinya "kalau kiri null/undefined, pakai kanan".
    const requestedEquipments = input.equipments ?? [];

    // Proses equipment hanya kalau ada yang dipilih.
    if (requestedEquipments.length > 0) {
      // Map dipakai untuk menggabungkan equipment yang sama.
      // Contoh: dua baris "bola" menjadi satu dengan jumlah 3.
      const quantityByEquipment = new Map<string, number>();

      // Telusuri setiap equipment yang diminta.
      for (const item of requestedEquipments) {
        // Ambil jumlah lama, kalau belum ada anggap 0.
        // Lalu tambah dengan jumlah yang diminta sekarang.
        quantityByEquipment.set(
          item.equipmentId,
          (quantityByEquipment.get(item.equipmentId) ?? 0) + item.quantity,
        );
      }

      // Ambil semua ID equipment yang unik.
      // keys() mengembalikan daftar kunci Map.
      // [...] mengubahnya menjadi array biasa.
      const equipmentIds = [...quantityByEquipment.keys()];

      // Ambil unit yang sedang dipakai booking aktif lain pada jam yang sama.
      // Karena kunci venue+tanggal sudah diambil, hasilnya tidak berubah
      // di tengah proses ini.
      const usageRows = await findOverlappingEquipmentUsage(tx, {
        venueId: court.venue.id,
        playDate: input.playDate,
        equipmentIds,
        statuses: ACTIVE_STATUSES,
      });

      // Ambil data equipment dari database.
      // Hanya equipment milik venue ini yang diambil.
      const equipmentRows = await findEquipmentsForBooking(
        tx,
        court.venue.id,
        equipmentIds,
      );

      // Jumlah data yang ditemukan harus sama dengan jumlah ID yang diminta.
      // Kalau beda, berarti ada equipment yang tidak ada atau bukan milik venue.
      if (equipmentRows.length !== equipmentIds.length) {
        throw new EquipmentUnavailableError();
      }

      // Telusuri setiap equipment yang diminta.
      for (const equipmentId of equipmentIds) {
        // Cari baris equipment yang cocok.
        const equipment = equipmentRows.find((row) => row.id === equipmentId);

        // Ambil jumlah yang diminta.
        const quantity = quantityByEquipment.get(equipmentId) ?? 0;

        // Tolak kalau equipment tidak ditemukan atau sedang non-aktif.
        if (!equipment || !equipment.isActive) {
          throw new EquipmentUnavailableError();
        }

        // Hitung unit yang dipakai booking lain yang jamnya beririsan.
        // Contoh: booking 18:00-19:00 dan 19:00-20:00 tidak dihitung bersama.
        const used = usageRows
          .filter(
            (row) =>
              row.equipmentId === equipmentId &&
              isTimeOverlap(
                input.startTime,
                endTime,
                row.booking.startTime,
                row.booking.endTime,
              ),
          )
          .reduce((total, row) => total + row.quantity, 0);

        // Sisa stok = jumlah unit di venue dikurangi pemakaian pada jam itu.
        // Stok tidak dikurangi permanen karena peralatan hanya disewa.
        const remaining = equipment.stock - used;

        // Tolak kalau sisa stok lebih sedikit dari jumlah yang diminta.
        // remaining dibatasi minimum 0 supaya pesannya tidak negatif.
        if (remaining < quantity) {
          throw new EquipmentStockError(equipment.name, Math.max(remaining, 0));
        }

        // Simpan data equipment untuk dimasukkan ke booking.
        equipmentData.push({
          // ID equipment asli.
          equipmentId: equipment.id,
          // Nama disalin supaya riwayat booking tetap benar
          // walaupun nama equipment berubah nanti.
          name: equipment.name,
          // Harga disalin dengan alasan yang sama.
          price: equipment.price,
          // Jumlah yang dipesan.
          quantity,
          // subtotal = harga x jumlah.
          subtotal: equipment.price * quantity,
        });
      }
    }

    // Jumlahkan semua subtotal equipment.
    // reduce menjalankan penjumlahan untuk setiap item.
    // Nilai awal 0.
    const equipmentTotal = equipmentData.reduce(
      (sum, item) => sum + item.subtotal,
      0,
    );

    // Subtotal = sewa lapangan + equipment.
    const courtTotal = court.pricePerHour * input.durationHour;
    const subtotal = courtTotal + equipmentTotal;

    // Pajak dihitung dari subtotal, lalu dibulatkan ke rupiah terdekat.
    // Contoh: 200.000 x 11 / 100 = 22.000.
    const taxAmount = Math.round((subtotal * settings.taxPercent) / 100);

    // Total yang ditagih sudah termasuk pajak.
    const totalPrice = subtotal + taxAmount;

    // Simpan booking ke database.
    // insertBooking mengembalikan data booking yang baru dibuat.
    return insertBooking(tx, {
      // Kode pesanan unik, contoh SPB-17613423423-K3FA.
      orderCode: generateOrderCode(),
      // ID lapangan.
      courtId: input.courtId,
      // Pemilik booking.
      userId,
      // Tanggal main.
      playDate: input.playDate,
      // Jam mulai.
      startTime: input.startTime,
      // Jam selesai hasil perhitungan di atas.
      endTime,
      // Durasi dalam jam.
      durationHour: input.durationHour,
      // Harga per jam saat booking dibuat.
      pricePerHour: court.pricePerHour,
      // Simpan tarif dan nominal pajak saat booking dibuat.
      taxPercent: settings.taxPercent,
      taxAmount,
      // Total yang harus dibayar, sudah termasuk pajak.
      totalPrice,
      // Catatan, kalau kosong simpan null.
      notes: input.notes ?? null,
      // Daftar equipment yang dipesan.
      equipments: equipmentData,
    });
  });
}
