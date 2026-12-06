import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan | SportBook",
  description: "Syarat penggunaan layanan SportBook dan pemesanan venue olahraga.",
};

const sections = [
  {
    title: "1. Tentang layanan SportBook",
    paragraphs: [
      "SportBook menyediakan informasi venue olahraga dan sarana untuk membuat serta mengelola booking lapangan. Fitur yang tersedia dapat berubah seiring pengembangan layanan.",
      "Informasi venue, fasilitas, harga, dan jadwal ditampilkan berdasarkan data yang tersedia di SportBook. Periksa rincian booking sebelum menyelesaikan pembayaran.",
    ],
  },
  {
    title: "2. Akun dan penggunaan layanan",
    paragraphs: [
      "Berikan informasi yang benar saat membuat akun dan jaga kerahasiaan kata sandi serta akses ke akunmu. Aktivitas yang dilakukan melalui akunmu dianggap dilakukan oleh pemilik akun, kecuali ada indikasi akses tanpa izin.",
      "Jangan menggunakan SportBook untuk melanggar hukum, mengganggu layanan, mengakses akun orang lain, atau mengirim konten yang melanggar hak orang lain.",
    ],
  },
  {
    title: "3. Booking dan ketersediaan slot",
    paragraphs: [
      "Booking dibuat untuk venue, lapangan, tanggal, waktu, durasi, dan equipment yang tercantum pada ringkasan pesanan. Periksa kembali rincian tersebut sebelum melanjutkan.",
      "Booking dapat berstatus menunggu pembayaran sebelum dikonfirmasi. Ikuti status dan batas waktu yang ditampilkan di halaman booking atau checkout. Slot hanya dianggap terkonfirmasi setelah status booking menunjukkan konfirmasi.",
      "Ketersediaan dapat berubah selama proses pemesanan. Jika slot tidak lagi tersedia, booking dapat ditolak atau dibatalkan dan pembayaran yang sudah terlanjur diterima akan ditinjau oleh pengelola.",
    ],
  },
  {
    title: "4. Harga dan pembayaran",
    paragraphs: [
      "Harga, pajak, biaya equipment, dan jumlah akhir ditampilkan pada ringkasan sebelum pembayaran. Jumlah yang perlu dibayar adalah jumlah akhir yang tercantum di sana.",
      "Pembayaran diproses melalui penyedia pembayaran yang ditampilkan saat checkout. Status pembayaran dapat memerlukan waktu untuk diperbarui. Simpan bukti transaksi dan periksa status booking setelah membayar.",
    ],
  },
  {
    title: "5. Pembatalan dan pengembalian dana",
    paragraphs: [
      "Ajukan pembatalan melalui fitur yang tersedia pada booking. Kelayakan dan jumlah pengembalian dana mengikuti ketentuan yang disampaikan untuk booking atau venue terkait sebelum pembayaran.",
      "Jika pembayaran berhasil tetapi booking tidak terkonfirmasi, jangan membuat pembayaran berulang. Catat kode booking dan bukti pembayaran agar pengelola dapat memeriksa transaksi dan menentukan tindak lanjut.",
    ],
  },
  {
    title: "6. Ulasan dan konten pengguna",
    paragraphs: [
      "Ulasan harus berkaitan dengan pengalaman booking yang sebenarnya dan tidak boleh berisi informasi pribadi orang lain, ujaran kebencian, ancaman, atau konten melanggar hukum.",
      "Nama tampilan, rating, dan isi ulasan dapat ditampilkan pada halaman venue. SportBook dapat menyembunyikan konten yang melanggar ketentuan ini.",
    ],
  },
  {
    title: "7. Perubahan dan ketersediaan layanan",
    paragraphs: [
      "SportBook dapat memperbarui fitur, informasi, atau ketentuan layanan. Perubahan syarat akan ditampilkan pada halaman ini beserta tanggal pembaruannya.",
    ],
  },
];

export default function TermsPage() {
  return (
    <main className="flex-1 bg-slate-50 px-4 py-10 sm:px-6 sm:py-14">
      <article className="mx-auto max-w-3xl rounded-2xl border bg-white p-6 shadow-sm sm:p-10">
        <header className="border-b pb-6">
          <p className="text-sm font-semibold text-emerald-700">SportBook</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Syarat &amp; Ketentuan
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Terakhir diperbarui: 6 Desember 2026
          </p>
        </header>

        <aside className="mt-6 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
          <strong>Catatan pengelola:</strong> Ini adalah draf awal. Sebelum
          diberlakukan, lengkapi identitas badan usaha, alamat, dan kanal kontak
          resmi SportBook; pastikan juga ketentuan pembatalan sesuai dengan
          proses operasional yang berlaku.
        </aside>

        <p className="mt-6 leading-7 text-slate-700">
          Dengan membuat akun atau menggunakan SportBook, kamu menyatakan telah
          membaca ketentuan berikut. Jika tidak setuju, jangan lanjutkan
          penggunaan layanan.
        </p>

        <div className="mt-8 space-y-8">
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="text-lg font-semibold text-slate-900">
                {section.title}
              </h2>
              <div className="mt-3 space-y-3 text-sm leading-7 text-slate-700">
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </section>
          ))}
        </div>
      </article>
    </main>
  );
}
