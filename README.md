<div align="center">

<img src="public/logo.png" alt="SportBook" width="96" />

# SportBook

### Temukan lapangan. Atur jadwal. Langsung main.

Platform booking lapangan olahraga dengan pencarian venue, ketersediaan jadwal, pembayaran, dan dashboard pengelolaan dalam satu tempat.

<img src="public/hero.webp" alt="Lapangan padel indoor" width="900" />

![Next.js 16](https://img.shields.io/badge/Next.js-16-111111?logo=next.js&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)

</div>

## Tentang SportBook

SportBook membantu pemain menemukan venue dan memesan lapangan olahraga dengan alur yang praktis. Pemilik venue dan admin dapat mengelola operasional booking dari dashboard.

### Yang bisa dilakukan

| Untuk pemain | Untuk admin |
| --- | --- |
| Jelajahi dan filter venue | Kelola venue, lapangan, dan perlengkapan |
| Lihat jadwal dan ketersediaan lapangan | Pantau jadwal dan status booking |
| Booking lapangan dan perlengkapan | Kelola pengguna, pengaturan, dan laporan |
| Bayar melalui Midtrans dan lihat riwayat booking | Tinjau ulasan dan permintaan refund |
| Beri ulasan setelah bermain | Atur jam operasional dan kebijakan booking |

## Teknologi

**Next.js 16** | **React 19** | **TypeScript** | **Tailwind CSS 4** | **PostgreSQL 17** | **Prisma 7** | **Better Auth** | **Midtrans**

## Mulai dalam beberapa menit

### Kebutuhan

- Node.js 22 atau lebih baru
- npm
- Docker dengan Docker Compose

### 1. Pasang dependensi dan siapkan environment

```bash
npm ci
cp .env.docker.example .env
```

Di Windows PowerShell, gunakan `Copy-Item .env.docker.example .env` untuk menyalin file.

Pastikan nilai `POSTGRES_PASSWORD` cocok dengan password pada `DATABASE_URL` dan `DATABASE_URL_DOCKER`. URL database untuk aplikasi yang berjalan langsung di komputer harus memakai host `localhost`; URL untuk container harus memakai host `db`. Atur `BETTER_AUTH_SECRET` menjadi nilai acak dengan panjang minimal 32 karakter dan gunakan `http://localhost:3000` sebagai `BETTER_AUTH_URL` saat pengembangan.

### 2. Siapkan jaringan dan database

Compose memakai jaringan eksternal `sportbook-network`. Buat jaringan ini sekali:

```bash
docker network create sportbook-network
npm run db:up
```

### 3. Terapkan skema dan isi data contoh

```bash
npx prisma migrate deploy
npm run db:seed
```

Seed menyiapkan venue, lapangan, dan perlengkapan contoh. Jalankan aplikasi:

```bash
npm run dev
```

Buka **[http://localhost:3000](http://localhost:3000)** untuk mulai menjelajah.

## Menjalankan seluruh aplikasi dengan Docker

Isi `.env.docker.example` yang sudah disalin menjadi `.env`. Ganti semua nilai contoh, terutama password database, secret autentikasi, dan URL aplikasi. Untuk deployment, set `BETTER_AUTH_URL` ke URL publik aplikasi.

```bash
docker network create sportbook-network
docker compose up --build -d
```

Lihat log aplikasi:

```bash
docker compose logs -f app
```

Compose menunggu database siap, menerapkan migrasi, lalu menjalankan aplikasi pada port `3000`. PostgreSQL dan file unggahan menggunakan Docker volumes agar datanya bertahan setelah container berhenti.

```bash
docker compose down
```

Perintah tersebut menghentikan container tanpa menghapus volume data.

## Konfigurasi

| Variabel | Keterangan |
| --- | --- |
| `POSTGRES_USER` | Pengguna PostgreSQL |
| `POSTGRES_PASSWORD` | Password PostgreSQL; samakan dengan password pada URL koneksi |
| `POSTGRES_DB` | Nama database |
| `DATABASE_URL` | URL PostgreSQL untuk proses yang berjalan di host, biasanya `localhost` |
| `DATABASE_URL_DOCKER` | URL PostgreSQL untuk container, dengan hostname `db` |
| `BETTER_AUTH_SECRET` | Secret autentikasi, minimal 32 karakter |
| `BETTER_AUTH_URL` | URL dasar aplikasi |
| `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY` | Client key Midtrans yang dapat diakses browser |
| `MIDTRANS_SERVER_KEY` | Server key Midtrans untuk pembayaran dan refund |
| `MIDTRANS_SIGNATURE_KEY` | Kunci untuk validasi webhook pembayaran |

Midtrans bersifat opsional untuk pengembangan lokal. Jangan masukkan `.env` atau secret ke version control.

## Perintah praktis

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Jalankan server pengembangan |
| `npm run build` | Buat build produksi |
| `npm run start` | Jalankan build produksi |
| `npm run lint` | Periksa kode dengan ESLint |
| `npm run db:up` | Nyalakan PostgreSQL |
| `npm run db:down` | Hentikan layanan Compose |
| `npm run db:status` | Lihat status layanan Compose |
| `npm run db:seed` | Isi atau perbarui data contoh |

## Struktur proyek

```text
app/          Halaman, route API, dan dashboard admin
components/   Komponen antarmuka
lib/          Utilitas, autentikasi, dan koneksi database
modules/      Logika domain aplikasi
prisma/       Skema, migrasi, dan seed database
public/       Aset statis dan unggahan
```

## Health check

Endpoint `GET /api/health` memeriksa koneksi database. Endpoint ini digunakan sebagai health check pada container.

---

<div align="center">

Dibuat untuk memudahkan semua orang menemukan tempat bermain dan segera mulai berolahraga.

</div>
