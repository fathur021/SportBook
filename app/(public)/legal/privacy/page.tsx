import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Kebijakan Privasi | SportBook",
  description: "Informasi tentang data pribadi yang diproses oleh SportBook.",
};

const sections = [
  {
    title: "1. Data yang kami proses",
    paragraphs: [
      "Saat kamu membuat akun, SportBook memproses nama, alamat email, dan informasi akun yang diperlukan untuk login. Jika kamu memilih masuk melalui Google, penyedia login tersebut dapat membagikan informasi profil dasar sesuai pilihan dan pengaturan akunmu.",
      "Saat kamu menggunakan layanan booking, kami memproses rincian booking seperti venue, lapangan, tanggal, waktu, durasi, equipment yang dipilih, catatan yang kamu kirim, serta status dan nilai transaksi.",
      "Untuk keamanan dan pengelolaan sesi, sistem autentikasi dapat memproses informasi teknis seperti alamat IP, jenis browser, dan token sesi. Kami juga memproses rating, komentar, dan nama tampilan jika kamu mengirim ulasan.",
    ],
  },
  {
    title: "2. Tujuan penggunaan data",
    paragraphs: [
      "Data digunakan untuk membuat dan mengelola akun, menampilkan booking, memeriksa ketersediaan lapangan, memproses pembayaran, menampilkan ulasan, menjaga keamanan layanan, dan menangani kendala transaksi.",
    ],
  },
  {
    title: "3. Pembagian data",
    paragraphs: [
      "Informasi yang diperlukan untuk memproses pembayaran dapat diteruskan kepada penyedia pembayaran yang digunakan saat checkout, termasuk Midtrans. Pemrosesan oleh penyedia tersebut juga mengikuti kebijakan mereka.",
      "Nama tampilan, rating, dan komentar ulasan dapat terlihat oleh pengunjung halaman venue. Kami tidak menampilkan alamat email akun pada ulasan publik.",
      "Data dapat diproses oleh penyedia autentikasi, basis data, hosting, dan layanan teknis lain sejauh diperlukan untuk menjalankan SportBook. Kami tidak menjual data pribadi untuk iklan.",
    ],
  },
  {
    title: "4. Cookie dan sesi login",
    paragraphs: [
      "SportBook menggunakan cookie atau teknologi serupa yang diperlukan untuk mempertahankan sesi login dan membantu melindungi akun. Jika cookie tersebut dinonaktifkan, beberapa fitur akun mungkin tidak berfungsi.",
    ],
  },
  {
    title: "5. Penyimpanan dan keamanan",
    paragraphs: [
      "Data disimpan selama diperlukan untuk menyediakan layanan, mengelola booking dan transaksi, menjaga keamanan, serta memenuhi kewajiban yang berlaku. Lama penyimpanan setiap jenis data perlu ditetapkan oleh pengelola SportBook.",
      "Kami menerapkan langkah teknis dan organisasi untuk melindungi data. Namun, tidak ada sistem elektronik yang dapat dijamin sepenuhnya bebas dari risiko keamanan.",
    ],
  },
  {
    title: "6. Pilihan dan permintaan terkait data",
    paragraphs: [
      "Kamu dapat meminta akses, koreksi, atau penghapusan data pribadi, serta menyampaikan pertanyaan tentang pemrosesan datamu. Permintaan dapat dibatasi jika data masih diperlukan untuk booking, keamanan, penyelesaian transaksi, atau kewajiban hukum.",
      "Kanal resmi untuk permintaan privasi harus ditetapkan dan dicantumkan oleh pengelola SportBook sebelum kebijakan ini diberlakukan.",
    ],
  },
  {
    title: "7. Perubahan kebijakan",
    paragraphs: [
      "Kami dapat memperbarui kebijakan ini jika cara kerja layanan atau ketentuan yang berlaku berubah. Versi terbaru dan tanggal pembaruan akan tersedia pada halaman ini.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <main className="flex-1 bg-slate-50 px-4 py-10 sm:px-6 sm:py-14">
      <article className="mx-auto max-w-3xl rounded-2xl border bg-white p-6 shadow-sm sm:p-10">
        <header className="border-b pb-6">
          <p className="text-sm font-semibold text-emerald-700">SportBook</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Kebijakan Privasi
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Terakhir diperbarui: 6 Desember 2026
          </p>
        </header>

        <aside className="mt-6 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
          <strong>Catatan pengelola:</strong> Ini adalah draf awal. Sebelum
          diberlakukan, lengkapi identitas pengendali data, alamat, kanal kontak
          privasi, masa retensi data, dan daftar penyedia layanan yang digunakan.
        </aside>

        <p className="mt-6 leading-7 text-slate-700">
          Kebijakan ini menjelaskan data yang diproses saat kamu menggunakan
          SportBook dan cara data tersebut digunakan. Pengelolaan data pribadi
          perlu mengikuti peraturan yang berlaku, termasuk{" "}
          <a
            href="https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-emerald-700 underline underline-offset-4"
          >
            Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi
          </a>
          .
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
