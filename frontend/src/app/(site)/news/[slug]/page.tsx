import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticlePage } from "@/features/site/components/news-page";
import { fetchArticle } from "@/features/site/lib/public-api";
import { articleDescription, articleImage, articleJsonLd, siteOrigin } from "@/features/site/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const article = await fetchArticle((await params).slug);
  if (!article) return { title: "Article" };
  const title = article.seo_title || article.title;
  const description = articleDescription(article);
  const image = articleImage(article);
  return {
    title,
    description,
    alternates: { canonical: `/news/${article.slug}` },
    robots: article.noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      type: "article",
      title,
      description,
      url: `/news/${article.slug}`,
      publishedTime: article.published_at ?? undefined,
      modifiedTime: article.updated_at,
      images: image ? [image] : undefined,
    },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, images: image ? [image] : undefined },
  };
}

export default async function Page({ params }: Props) {
  const article = await fetchArticle((await params).slug);
  if (!article) notFound();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: articleJsonLd(article, await siteOrigin()) }} />
      <ArticlePage article={article} />
    </>
  );
}
