-- SEO fields on site.articles, edited in Situs → Artikel.
--
--   seo_title        the <title> and share title; empty falls back to title
--   seo_description  the meta description; empty falls back to excerpt
--   og_image_url     the share image; empty falls back to cover_image_url
--   noindex          keeps the article out of search engines and the sitemap
-- Idempotent.

ALTER TABLE site.articles
  ADD COLUMN IF NOT EXISTS seo_title text,
  ADD COLUMN IF NOT EXISTS seo_description text,
  ADD COLUMN IF NOT EXISTS og_image_url text,
  ADD COLUMN IF NOT EXISTS noindex boolean NOT NULL DEFAULT false;
