import type { ContentKey } from "../types";

/**
 * Editor layout of each content key. Mirrors the Go schemas in
 * backend/internal/modules/site/domain/content.go, with labels.
 */
export type SchemaField =
  | { name: string; label: string; kind: "text" | "long" | "url" | "strings" }
  | { name: string; label: string; kind: "object"; fields: SchemaField[] }
  | { name: string; label: string; kind: "objects"; addLabel: string; fields: { name: string; label: string; kind: "text" | "long" | "url" | "strings" }[] };

export interface ContentSchema {
  label: string;
  description: string;
  fields: SchemaField[];
  /** A key of the earlier site that no page reads any more: hidden from the editor. */
  legacy?: boolean;
}

const text = (name: string, label: string): SchemaField => ({ name, label, kind: "text" });
const long = (name: string, label: string): SchemaField => ({ name, label, kind: "long" });
const url = (name: string, label: string): SchemaField => ({ name, label, kind: "url" });
const lines = (name: string, label: string): SchemaField => ({ name, label, kind: "strings" });
const obj = (name: string, label: string, fields: SchemaField[]): SchemaField => ({ name, label, kind: "object", fields });

type ItemSpec = { name: string; label: string; kind: "text" | "long" | "url" | "strings" };
const list = (name: string, label: string, addLabel: string, fields: ItemSpec[]): SchemaField => ({ name, label, kind: "objects", addLabel, fields });
const it = (name: string, label: string, kind: ItemSpec["kind"] = "text"): ItemSpec => ({ name, label, kind });

/** Links are site paths (/training) or full URLs; "/#trial" opens the free-trial form. */
const LINK = "Tautan (/halaman, https://…, atau /#trial untuk form trial)";

const SCHEMAS_2026: Pick<Record<ContentKey, ContentSchema>, "landing" | "footer" | "story" | "venue" | "location" | "training_intro"> = {
  landing: {
    label: "Beranda",
    description: "Semua bagian laman utama sesuai desain Website 2026, dari hero sampai foto Socials.",
    fields: [
      obj("hero", "Hero", [text("title", "Judul"), url("image_url", "Foto latar")]),
      obj("intro", "Pembuka (Not your ordinary gym)", [
        text("kicker", "Kicker"),
        text("title", "Judul"),
        text("lead", "Kalimat pembuka"),
        long("text", "Paragraf (pisahkan paragraf dengan baris kosong)"),
        text("cta_label", "Label tombol"),
        text("cta_href", LINK),
        url("image_url", "Foto"),
      ]),
      obj("approach", "The NUHABIT Approach", [
        text("title", "Judul"),
        list("items", "Kartu (warna judul mengikuti urutan: oranye, biru, hijau)", "Tambah kartu", [
          it("title", "Judul"),
          it("lead", "Kalimat tebal"),
          it("text", "Teks", "long"),
          it("link_label", "Label tautan"),
          it("link_href", LINK),
          it("image_url", "Foto", "url"),
        ]),
      ]),
      obj("routine", "Change Your Routine", [text("line_1", "Baris 1"), text("line_2", "Baris 2"), url("image_url", "Foto latar")]),
      obj("training", "Train With Purpose (tab)", [
        text("kicker", "Kicker"),
        list("items", "Tab", "Tambah tab", [
          it("title", "Judul tab"),
          it("text", "Teks", "long"),
          it("image_url", "Foto", "url"),
          it("link_label", "Label tautan"),
          it("link_href", LINK),
        ]),
      ]),
      obj("facilities", "Lifestyle & Facilities", [
        text("title", "Judul"),
        list("items", "Fasilitas", "Tambah fasilitas", [it("title", "Nama"), it("text", "Teks", "long"), it("image_url", "Foto", "url")]),
      ]),
      obj("community", "Find Your People", [
        text("title", "Judul"),
        text("lead", "Kalimat pembuka"),
        long("text", "Teks"),
        text("cta_label", "Label tombol (membuka form trial)"),
        url("image_url", "Foto latar"),
      ]),
      obj("location", "Lokasi (alamat diisi di bagian Lokasi)", [text("title", "Judul")]),
      obj("socials", "Socials", [text("title", "Judul"), list("photos", "Foto berjalan", "Tambah foto", [it("image_url", "Foto", "url")])]),
    ],
  },
  footer: {
    label: "Footer & Newsletter",
    description: "Teks newsletter dan baris hak cipta di bawah setiap halaman.",
    fields: [
      text("newsletter_title", "Judul newsletter"),
      text("newsletter_placeholder", "Placeholder email"),
      text("newsletter_submit", "Label tombol"),
      text("newsletter_success", "Pesan setelah berlangganan"),
      text("copyright", "Baris hak cipta"),
    ],
  },
  story: {
    label: "Our Story",
    description: "Halaman /brand. Jangan masukkan angka pasar, pendapatan, atau info investasi dari deck.",
    fields: [
      text("kicker", "Kicker"),
      text("title", "Judul"),
      long("text", "Teks"),
      url("image_url", "Foto hero"),
      obj("shift", "Why we started", [text("kicker", "Kicker"), text("title", "Judul"), long("text", "Teks")]),
      obj("habits", "Empat kebiasaan (warna mengikuti urutan)", [
        text("kicker", "Kicker"),
        text("title", "Judul"),
        list("items", "Kebiasaan", "Tambah kebiasaan", [it("title", "Nama"), it("points", "Isi (satu per baris)", "strings")]),
      ]),
      obj("day", "A day at NUHABIT", [
        text("kicker", "Kicker"),
        text("title", "Judul"),
        long("text", "Teks"),
        list("moments", "Momen", "Tambah momen", [it("time", "Jam"), it("label", "Kegiatan"), it("image_url", "Foto", "url")]),
      ]),
      obj("cta", "Ajakan penutup", [text("title", "Judul"), text("label", "Label tombol"), text("href", LINK)]),
    ],
  },
  venue: {
    label: "The Space",
    description: "Halaman /space: area di Pasaraya Blok M dan galeri foto.",
    fields: [
      text("kicker", "Kicker"),
      text("title", "Judul"),
      long("text", "Teks"),
      url("image_url", "Foto hero"),
      list("zones", "Area", "Tambah area", [it("title", "Nama"), it("text", "Teks", "long"), it("image_url", "Foto", "url")]),
      list("gallery", "Galeri", "Tambah foto", [it("image_url", "Foto", "url")]),
    ],
  },
  location: {
    label: "Lokasi",
    description: "Alamat, peta dan akses gedung. Dipakai di beranda, The Space dan Contact.",
    fields: [
      text("name", "Nama tempat"),
      lines("address", "Alamat (satu baris per baris)"),
      text("map_query", "Kata kunci Google Maps"),
      text("map_label", "Label tombol peta"),
      text("kicker", "Kicker Getting here"),
      text("title", "Judul Getting here"),
      list("distances", "Jarak", "Tambah tempat", [it("place", "Tempat"), it("km", "Jarak (km)")]),
      lines("entrances", "Pintu masuk (satu per baris)"),
    ],
  },
  training_intro: {
    label: "Training: pembuka",
    description: "Hero dan daftar program di atas halaman /training.",
    fields: [text("kicker", "Kicker"), text("title", "Judul"), long("text", "Teks"), url("image_url", "Foto hero"), lines("portfolio", "Program (satu per baris)")],
  },
};

export const CONTENT_SCHEMAS: Record<ContentKey, ContentSchema> = {
  ...SCHEMAS_2026,
  home: {
    legacy: true,
    label: "Beranda (lama)",
    description: "Hero, partner, pilar, cerita anggota dan foto latihan. Gunakan hanya foto dan testimoni asli yang sudah diizinkan untuk tayang.",
    fields: [
      {
        name: "hero",
        label: "Hero",
        kind: "object",
        fields: [text("kicker", "Kicker"), text("title", "Judul"), long("subtitle", "Subjudul"), url("video_url", "Video (mp4)"), url("image_url", "Gambar latar"), text("cta_label", "Label tombol")],
      },
      { name: "partners", label: "Partner", kind: "objects", addLabel: "Tambah partner", fields: [{ name: "name", label: "Nama", kind: "text" }, { name: "logo_url", label: "Logo", kind: "url" }] },
      {
        name: "pillars",
        label: "Pilar",
        kind: "objects",
        addLabel: "Tambah pilar",
        fields: [{ name: "code", label: "Kode", kind: "text" }, { name: "title", label: "Judul", kind: "text" }, { name: "text", label: "Teks", kind: "long" }],
      },
      { name: "mission", label: "Misi", kind: "object", fields: [long("quote", "Kutipan"), text("author", "Penulis")] },
      { name: "reel", label: "Reel komunitas", kind: "objects", addLabel: "Tambah foto", fields: [{ name: "image_url", label: "Foto", kind: "url" }, { name: "caption", label: "Keterangan", kind: "text" }] },
      { name: "stories", label: "Cerita anggota terverifikasi", kind: "objects", addLabel: "Tambah cerita", fields: [{ name: "name", label: "Nama yang disetujui", kind: "text" }, { name: "role", label: "Keterangan anggota", kind: "text" }, { name: "quote", label: "Kutipan asli", kind: "long" }, { name: "outcome", label: "Hasil atau tonggak nyata (opsional)", kind: "text" }, { name: "image_url", label: "Foto berizin (opsional)", kind: "url" }] },
    ],
  },
  training: {
    label: "Training: kelas & pelatih",
    description: "Jenis kelas, blok 8 minggu, Hukum NüHabit, stasiun HYROX, pelatih dan FAQ.",
    fields: [
      { name: "intro", label: "Pembuka", kind: "object", fields: [text("title", "Judul"), long("text", "Teks")] },
      {
        name: "class_types",
        label: "Jenis kelas",
        kind: "objects",
        addLabel: "Tambah kelas",
        fields: [
          { name: "name", label: "Nama", kind: "text" },
          { name: "slug", label: "Slug halaman (mis. race-sim)", kind: "text" },
          { name: "duration", label: "Durasi", kind: "text" },
          { name: "level", label: "Level", kind: "text" },
          { name: "text", label: "Teks", kind: "long" },
          { name: "focus", label: "Fokus (satu per baris)", kind: "strings" },
          { name: "image_url", label: "Foto", kind: "url" },
        ],
      },
      {
        name: "block",
        label: "Blok 8 minggu",
        kind: "object",
        fields: [
          text("title", "Judul"),
          long("text", "Teks"),
          {
            name: "phases",
            label: "Fase",
            kind: "objects",
            addLabel: "Tambah fase",
            fields: [{ name: "name", label: "Nama", kind: "text" }, { name: "weeks", label: "Minggu", kind: "text" }, { name: "text", label: "Teks", kind: "long" }, { name: "items", label: "Isi fase (satu per baris)", kind: "strings" }],
          },
        ],
      },
      { name: "laws", label: "Hukum NüHabit", kind: "object", fields: [text("title", "Judul"), { name: "items", label: "Daftar (satu per baris)", kind: "strings" }] },
      {
        name: "stations",
        label: "Stasiun HYROX",
        kind: "objects",
        addLabel: "Tambah stasiun",
        fields: [
          { name: "name", label: "Nama", kind: "text" },
          { name: "slug", label: "Slug halaman (mis. sled-push)", kind: "text" },
          { name: "spec", label: "Jarak atau repetisi", kind: "text" },
          { name: "text", label: "Teks", kind: "long" },
          { name: "tips", label: "Tips teknik (satu per baris)", kind: "strings" },
          { name: "image_url", label: "Foto", kind: "url" },
        ],
      },
      {
        name: "coaches",
        label: "Pelatih",
        kind: "objects",
        addLabel: "Tambah pelatih",
        fields: [
          { name: "name", label: "Nama (sama dengan nama pelatih di jadwal)", kind: "text" },
          { name: "slug", label: "Slug halaman (mis. maya-kusuma)", kind: "text" },
          { name: "role", label: "Peran", kind: "text" },
          { name: "bio", label: "Bio", kind: "long" },
          { name: "quote", label: "Kutipan", kind: "long" },
          { name: "specialties", label: "Keahlian (satu per baris)", kind: "strings" },
          { name: "certifications", label: "Sertifikasi (satu per baris)", kind: "strings" },
          { name: "instagram", label: "Instagram (@handle)", kind: "text" },
          { name: "image_url", label: "Foto", kind: "url" },
        ],
      },
      { name: "faq", label: "FAQ", kind: "objects", addLabel: "Tambah pertanyaan", fields: [{ name: "question", label: "Pertanyaan", kind: "text" }, { name: "answer", label: "Jawaban", kind: "long" }] },
    ],
  },
  space: {
    legacy: true,
    label: "Ruang Latihan (lama)",
    description: "Judul, pengantar dan bagian bergambar.",
    fields: [
      text("title", "Judul"),
      long("intro", "Pengantar"),
      { name: "sections", label: "Bagian", kind: "objects", addLabel: "Tambah bagian", fields: [{ name: "title", label: "Judul", kind: "text" }, { name: "text", label: "Teks", kind: "long" }, { name: "image_url", label: "Gambar", kind: "url" }] },
    ],
  },
  brand: {
    legacy: true,
    label: "Cerita Kami (lama)",
    description: "Cerita merek dalam markdown dan nilai-nilai.",
    fields: [
      text("title", "Judul"),
      long("intro", "Pengantar"),
      long("story_md", "Cerita (markdown)"),
      { name: "values", label: "Nilai", kind: "objects", addLabel: "Tambah nilai", fields: [{ name: "title", label: "Judul", kind: "text" }, { name: "text", label: "Teks", kind: "long" }] },
      url("image_url", "Gambar"),
    ],
  },
  social: {
    label: "Sosial",
    description: "Tautan media sosial di footer.",
    fields: [text("instagram", "Instagram (URL)"), text("tiktok", "TikTok (URL)"), text("youtube", "YouTube (URL)"), text("whatsapp", "WhatsApp (nomor)"), text("email", "Email")],
  },
  legal_privacy: { label: "Kebijakan Privasi", description: "Halaman /privacy.", fields: [text("title", "Judul"), long("body_md", "Isi (markdown)")] },
  legal_terms: { label: "Syarat & Ketentuan", description: "Halaman /terms.", fields: [text("title", "Judul"), long("body_md", "Isi (markdown)")] },
  analytics: {
    label: "Analytics",
    description: "Dipasang di layout situs saat terisi.",
    fields: [text("gtm_id", "Google Tag Manager ID (GTM-…)"), text("meta_pixel_id", "Meta Pixel ID")],
  },
};

/** Editor order; the earlier site's keys stay out. */
export const CONTENT_KEYS = (Object.keys(CONTENT_SCHEMAS) as ContentKey[]).filter((key) => !CONTENT_SCHEMAS[key].legacy);
