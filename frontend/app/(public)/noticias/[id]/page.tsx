import type { Metadata } from "next";
import { Suspense } from "react";
import NewsDetail from "@/components/news/NewsDetail";
import NewsDetailSkeleton from "@/components/news/NewsDetailSkeleton";
import { getNewsById, type PublicNews } from "@/lib/news";

const fallbackDescription =
  "Historias, encuentros y aprendizajes de una comunidad que se pone en acción.";

export async function generateMetadata({
  params,
}: PageProps<"/noticias/[id]">): Promise<Metadata> {
  const { id } = await params;

  try {
    const news = await getNewsById(id);
    const description = newsDescription(news);

    return {
      title: `${news.title} | Manos en Acción`,
      description,
      openGraph: {
        title: news.title,
        description,
        type: "article",
        publishedTime: news.publishedAt,
        images: [{ url: news.imageUrl, alt: news.title }],
      },
    };
  } catch {
    return {
      title: "Noticia | Manos en Acción",
      description: fallbackDescription,
    };
  }
}

function newsDescription(news: PublicNews): string {
  const subtitle = news.subtitle?.trim();
  if (subtitle) return subtitle;

  const text = news.bodyHtml
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();

  if (!text) return fallbackDescription;

  return text.length > 160 ? `${text.slice(0, 157).trimEnd()}...` : text;
}

export default function NoticiaPage(props: PageProps<"/noticias/[id]">) {
  return (
    <main className="flex flex-1 flex-col bg-background">
      <Suspense fallback={<NewsDetailSkeleton />}>
        <NoticiaContent params={props.params} />
      </Suspense>
    </main>
  );
}

async function NoticiaContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <NewsDetail key={id} newsId={id} />;
}
