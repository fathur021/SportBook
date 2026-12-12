// ---------------------------------------------------------------------------
// Modul Logika Penyaringan Venue (filterVenues)
//
// Modul ini bertugas menyaring array data mentah venue (venueListings) di sisi server
// berdasarkan kriteria query string yang diterima dari URL (searchParams).
//
// Alur kerja:
// 1. Ekstraksi parameter URL (olahraga, tanggal, kota, harga, lantai, fasilitas, instant).
// 2. Normalisasi teks pencarian dan pencocokan kata kunci (synonyms/keywords).
// 3. Evaluasi setiap venue: jika ada satu saja kriteria yang tidak cocok, venue diabaikan.
// ---------------------------------------------------------------------------

import type { VenueListing } from "@/lib/venue/listings";

// Tipe parameter pencarian yang diterima dari URL / Next.js Page searchParams
export type SearchParams = {
  [key: string]: string | string[] | undefined;
};

// ---------------------------------------------------------------------------
// Helper Ekstraksi Query Param
// ---------------------------------------------------------------------------

// Mengubah query param yang dipisah koma menjadi array string
// Contoh: "padel,futsal" -> ["padel", "futsal"]
const list = (v: string | string[] | undefined) =>
  (Array.isArray(v) ? v[0] : v)?.split(",").filter(Boolean) ?? [];

// Mengambil satu nilai string pertama jika berupa array
const one = (v: string | string[] | undefined) =>
  Array.isArray(v) ? v[0] : v;

// ---------------------------------------------------------------------------
// Helper Normalisasi & Pencocokan String
// ---------------------------------------------------------------------------

// Membersihkan teks: huruf kecil, ubah tanda "&" jadi "and", hapus simbol selain alfanumerik
const normalize = (value: string) =>
  value
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

// Mengecek apakah suatu teks mengandung salah satu kata kunci dari daftar
const includesAny = (value: string, keywords: string[]) => {
  const normalizedValue = normalize(value);
  return keywords.some((keyword) => normalizedValue.includes(normalize(keyword)));
};

// ---------------------------------------------------------------------------
// Kamus Kata Kunci (Keywords & Sinonim untuk Pencarian Toleran)
// ---------------------------------------------------------------------------

// Pemetaan slug olahraga ke kata kunci pencarian
const sportKeywords: Record<string, string[]> = {
  padel: ["padel"],
  badminton: ["badminton"],
  futsal: ["futsal"],
  tennis: ["tennis"],
  basketball: ["basketball"],
  volleyball: ["volleyball"],
};

// Pemetaan jenis lantai ke sinonim/istilah teknis lantai
const flooringKeywords: Record<string, string[]> = {
  "Taraflex / Vinyl": ["taraflex", "vinyl", "gerflor"],
  "Synthetic Turf": ["synthetic turf", "turf"],
  "Hard Court": ["hard court", "acrylic"],
  "Wood Parquet": ["wood", "wooden", "maple", "parquet"],
  "Interlock Polymer": ["interlock", "polymer"],
};

// Pemetaan fasilitas ke sinonim kata kunci yang mungkin tercantum di spesifikasi venue
const amenityKeywords: Record<string, string[]> = {
  ac: ["ac", "air cooled", "air conditioned", "air circulation", "indoor"],
  showers: ["shower", "changing", "spa"],
  parking: ["parking", "valet"],
  rental: ["rental", "pro shop", "ball boy", "shoe rental"],
  canteen: ["cafe", "canteen", "hydration", "lounge", "kiosk", "bar", "beverage"],
};

// Pemetaan nilai city dari form ke nama kota yang mungkin ada di data.
const cityKeywords: Record<string, string[]> = {
  "south-jakarta": ["jakarta selatan", "south jakarta"],
  "central-jakarta": ["jakarta pusat", "central jakarta"],
  bandung: ["bandung"],
};

// ---------------------------------------------------------------------------
// Helper Ekstraksi Informasi Venue
// ---------------------------------------------------------------------------

// Menggabungkan seluruh teks informasi venue (kategori, tag verifikasi, spesifikasi, dan fasilitas)
// menjadi satu string gabungan besar untuk memudahkan pencarian teks
const searchableVenueText = (venue: VenueListing) =>
  [
    venue.sportTag,
    venue.verifiedTag,
    venue.specs.join(" "),
    venue.facilities.join(" "),
  ].join(" ");

// Teks untuk pencarian bebas: nama, alamat, slug, cabang, specs, dan fasilitas.
const searchableKeywordText = (venue: VenueListing) =>
  [
    venue.name,
    venue.address,
    venue.city,
    venue.slug,
    venue.sportTag,
    venue.specs.join(" "),
    venue.facilities.join(" "),
  ].join(" ");

const hasAvailabilityOnSelectedDate = (venue: VenueListing) => {
  if (typeof venue.hasAvailability === "boolean") return venue.hasAvailability;
  return Boolean(venue.nextAvailable);
};

// ---------------------------------------------------------------------------
// Fungsi Utama: filterVenues
// ---------------------------------------------------------------------------
export function filterVenues(venues: VenueListing[], sp: SearchParams) {
  // 1. Urai semua nilai dari searchParams URL
  const sports = list(sp.sport);
  const floors = list(sp.floor);
  const amenities = list(sp.amenity);
  const cities = list(sp.city);
  const date = one(sp.date);
  const min = Number(one(sp.min) ?? 0);
  const max = Number(one(sp.max) ?? Infinity);
  const instant = one(sp.instant) === "1";
  const keyword = normalize(one(sp.q) ?? "");

  // 2. Evaluasi setiap venue dalam array
  return venues.filter((v) => {
    const venueText = searchableVenueText(v);

    // Kriteria 0: Kata kunci bebas dari search bar (?q=...)
    if (keyword && !normalize(searchableKeywordText(v)).includes(keyword)) {
      return false;
    }

    // Kriteria 1: Instant Book
    // Venue harus masih punya minimal satu slot kosong pada tanggal terpilih.
    if (instant && !hasAvailabilityOnSelectedDate(v)) return false;

    // Kriteria 2: Cabang Olahraga (OR: cocok jika memenuhi salah satu cabang terpilih)
    if (sports.length && !sports.some((sport) => includesAny(v.sportTag, sportKeywords[sport] ?? [sport]))) {
      return false;
    }

    // Kriteria 3: Kota / area
    if (
      cities.length &&
      !cities.some((city) =>
        includesAny(`${v.city} ${v.address}`, cityKeywords[city] ?? [city.replace(/-/g, " ")]),
      )
    ) {
      return false;
    }

    // Kriteria 4: Rentang Harga per Jam
    // Harga sewa harus berada di antara nilai minimum dan maksimum
    if (v.pricePerHour < min || v.pricePerHour > max) return false;

    // Kriteria 5: Tanggal Main
    // "today"/"tomorrow"/yyyy-mm-dd dipakai oleh halaman explore untuk menghitung
    // ketersediaan nyata, lalu disimpan di hasAvailability.
    if (date && !hasAvailabilityOnSelectedDate(v)) return false;

    // Kriteria 6: Jenis Lantai (OR: cocok jika salah satu jenis lantai ada di venueText)
    if (floors.length && !floors.some((floor) => includesAny(venueText, flooringKeywords[floor] ?? [floor]))) {
      return false;
    }

    // Kriteria 7: Fasilitas (AND: venue HARUS memiliki SEMUA fasilitas yang dicentang user)
    if (amenities.length && !amenities.every((amenity) => includesAny(venueText, amenityKeywords[amenity] ?? [amenity])))
      return false;

    // Jika lolos seluruh kriteria di atas, venue dimasukkan ke hasil pencarian
    return true;
  });
}

// ---------------------------------------------------------------------------
// Pengurutan venue untuk halaman Explore.
// Nilai sort dibaca dari query param `?sort=...`.
// ---------------------------------------------------------------------------
export type VenueSort = "rating" | "price_asc" | "price_desc" | "name";

export function sortVenues(venues: VenueListing[], sort: string | undefined) {
  const sorted = [...venues];

  switch (sort) {
    case "price_asc":
      sorted.sort(
        (a, b) => a.pricePerHour - b.pricePerHour || a.name.localeCompare(b.name),
      );
      break;
    case "price_desc":
      sorted.sort(
        (a, b) => b.pricePerHour - a.pricePerHour || a.name.localeCompare(b.name),
      );
      break;
    case "name":
      sorted.sort((a, b) => a.name.localeCompare(b.name));
      break;
    case "rating":
    default:
      sorted.sort(
        (a, b) =>
          b.rating - a.rating ||
          b.reviewCount - a.reviewCount ||
          a.name.localeCompare(b.name),
      );
      break;
  }

  return sorted;
}
