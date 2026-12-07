# Panduan desain situs publik (Website 2026)

Sumber: "Galo's Website Design 2026" (Figma, satu frame beranda 1440 × 7132,
`design-src/galo-website-design-2026.fig`). Klien hanya menggambar beranda.
Halaman lain mengikuti aturan yang diturunkan dari frame itu, seperti tertulis
di bawah. Kalau klien mengirim frame baru, frame itu menang atas dokumen ini.

## Warna

| Token | Nilai | Pakai untuk |
|-------|-------|-------------|
| `nh-orange` | `#E08605` | tombol utama, kicker, angka, tautan aktif |
| hitam | `#000000` | kanvas halaman |
| `nh-night` | `#131313` | pita newsletter dan footer |
| `nh-panel` | `#232323` (50% di atas hitam) | header, kartu, panel |
| `nh-paper` | `#F5F2E8` | teks footer, kolom input newsletter |
| putih | `#FFFFFF` | judul dan teks isi |
| `nh-recovery` | `#29369E` | judul kartu Recovery saja |
| `nh-lime` | `#DAFF58` | judul kartu Community saja |

Lime dan hijau tua dari palet lama tidak dipakai lagi di situs publik.

## Huruf

Semua teks memakai **Outfit**.

- Judul halaman (h1): Medium 50px, huruf kapital, line-height 1.
- Judul seksi (h2): Medium 40px, huruf kapital.
- Kicker di atas judul: Medium 20px, kapital, oranye ("NOT YOUR ORDINARY GYM").
- Lead: Regular 24px. Teks isi: Regular 16px.
- Judul kartu: ExtraBold 24px, kapital.
- Tombol: ExtraBold 14px, kapital.
- Menu header dan footer: Regular 16px, kapital, warna `#F5F1E8`.

## Bentuk dan jarak

- Lebar konten 1360px dengan margin 40px (16px di ponsel).
- Foto dan kartu: radius 5px, tanpa garis tepi.
- Tombol: pil (radius penuh), tinggi 40px, padding 40px × 14px, oranye dengan teks hitam.
- Jarak antar seksi besar: 73 sampai 182px di desktop.
- Header: bar mengambang 70px, `nh-panel` 50% dengan blur, 21px dari atas.

## Komponen yang sudah ada

Pakai komponen ini di halaman baru, jangan menulis gaya sendiri:

- `features/site/components/site-section.tsx`: `Container`, `Section`, `Kicker`,
  `SectionHeading`, `PageHero`, `Tile`, `Picture`, `ArrowSquare`.
- `features/site/components/landing/`: `LandingHeader`, `LandingFooter`,
  `OrangeButton`, `Wordmark`, `NewsletterForm`, `SocialLinks`.
- `Button` dari `components/ui/button` di dalam situs: `default` menjadi oranye,
  `ink` menjadi pil krem untuk tombol kedua.

## Tema

`SiteShell` memasang kelas `.nh-site` dan `data-theme="dark"` di pembungkus
situs dan di `<body>`. Blok `.nh-site` di `src/app/globals.css` memetakan token
aplikasi (background, card, border, accent, forest, font) ke warna di atas,
jadi halaman lama yang memakai token ikut berubah tanpa disentuh.

Toko (`/apparel`, `/shop/*`) tetap terang lewat `.theme-light`. Di dalam situs,
hijau dan lime toko diganti hitam dan oranye.

## Halaman yang belum ada di Figma

Halaman ini ditata dengan aturan di atas dan perlu dicek klien:
Training dan sub-halamannya, The Space, Our Story, Membership, Locations, News,
Contact, Careers, Own a Gym, Equipment, Privacy dan Terms, Shop.

Navigasi Figma tidak memuat Locations, News, Shop, Equipment, Careers dan
Own a Gym. Untuk sementara tautannya ada di menu ponsel dan di kolom keempat
footer.

Isi Our Story, The Space, intro Training dan blok "Getting here" diambil dari
deck NUHABIT 2026 (`features/site/components/about/content.ts`), bukan dari CMS.
Data pasar, pendapatan, harga pembanding, penawaran investasi dan timeline
proyek dari deck itu sengaja tidak dimuat di situs.

Logo yang dipakai: wordmark NUHABIT (`/brand/wordmark-nuhabit-white.png`).
Favicon memakai huruf N dari wordmark itu, putih di atas hitam.
