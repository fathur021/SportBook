export class SlotUnavailableError extends Error {
  constructor() {
    super("Slot waktu tersebut sudah di pesan, silahkan pilih jam lain");
    this.name = "SlotUnavailableError";
  }
}
// Error HTTP 409: equipment tidak ada, non-aktif, atau bukan milik venue ini
export class EquipmentUnavailableError extends Error {
  constructor() {
    super("Equipment tidak ditemukan atau sedang tidak tersedia");
    this.name = "EquipmentUnavailableError";
  }
}
// Error HTTP 409: stok equipment tidak mencukupi jumlah yang diminta.
// remaining = sisa unit yang masih bisa dipakai pada jam tersebut.
// Kalau remaining tidak dikirim, pesannya memakai format lama.
export class EquipmentStockError extends Error {
  constructor(name: string, remaining?: number) {
    // Pesan dibuat dinamis supaya user tahu sisa stoknya.
    const pesan =
      remaining === undefined
        ? `Stok ${name} tidak mencukupi`
        : `Stok ${name} tersisa ${remaining} unit`;

    // Kirim pesan ke Error induk.
    super(pesan);
    // Nama error dipakai controller untuk memilih status HTTP.
    this.name = "EquipmentStockError";
  }
}

// Error HTTP 400: user memesan slot baru yang jam mulai sudah lewat.
// Ini beda dengan PastDateError, yang hanya menolak tanggal lewat.
export class SlotAlreadyPassedError extends Error {
  constructor() {
    // Pesan singkat dan langsung bisa ditampilkan ke user.
    super("Jam mulai sudah lewat, silakan pilih slot lain");
    // Nama error dipakai controller untuk memetakan ke HTTP 400.
    this.name = "SlotAlreadyPassedError";
  }
}
// Error saat jam main keluar dari jam operasional.
export class InvalidOperatingHourError extends Error {
  // Terima jam buka dan tutup supaya pesannya dinamis.
  constructor(openTime: string, closeTime: string) {
    // Contoh: "Jam main harus di antara 08:00 dan 22:00".
    super(`Jam main harus di antara ${openTime} dan ${closeTime}`);
    // Nama error.
    this.name = "InvalidOperatingHourError";
  }
}

// Error saat durasi di luar batas.
export class InvalidSessionDurationError extends Error {
  constructor(minHours: number, maxHours: number) {
    // Contoh: "Durasi sesi harus antara 2 sampai 4 jam".
    super(`Durasi sesi harus antara ${minHours} sampai ${maxHours} jam`);
    // Nama error.
    this.name = "InvalidSessionDurationError";
  }
}

// Error saat tanggal booking tidak diperbolehkan.
export class BookingDateNotAllowedError extends Error {
  constructor(message: string) {
    // Pesan dikirim dari pemanggil.
    super(message);
    // Nama error.
    this.name = "BookingDateNotAllowedError";
  }
}

// Error HTTP 400: user mencoba booking tanggal yang sudah lewat
export class PastDateError extends Error {
  constructor() {
    super("Tidak bisa membuat booking untuk tanggal yang sudah lewat");
    this.name = "PastDateError";
  }
}
// Error HTTP 404: booking dengan ID tersebut tidak ada di database
export class BookingNotFoundError extends Error {
  constructor() {
    super("Booking tidak ditemukan");
    this.name = "BookingNotFoundError";
  }
}

// Error HTTP 403: booking ada, tapi bukan milik user yang sedang login
export class BookingAccessDeniedError extends Error {
  constructor() {
    super("Anda tidak memiliki akses ke booking ini");
    this.name = "BookingAccessDeniedError";
  }
}
// Error HTTP 409: booking sudah final (dibatalkan/selesai) sehingga tidak bisa diubah lagi
export class BookingAlreadyFinalizedError extends Error {
  constructor() {
    super(
      "Booking yang sudah di batalkan atau selelesai tidak bisa di ubah lagi",
    );
    this.name = "BookingAlreadyFinalizedError";
  }
}
