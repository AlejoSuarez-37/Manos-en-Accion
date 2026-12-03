import BannersSection from "@/components/BannersSection";
import NewsSection from "@/components/news/NewsSection";
import SiteHeader from "@/components/SiteHeader";

export default function Home() {
  return (
    <div className="flex min-h-full flex-col bg-background">
      <SiteHeader />

      <main className="flex-1">
        <div className="mx-auto w-full max-w-[1240px] px-5 pb-10 pt-4 lg:px-8 lg:pb-12 lg:pt-6">
          <BannersSection />
        </div>

        <div className="border-t border-dotted border-line" />

        <div className="mx-auto w-full max-w-[1240px] px-5 py-14 lg:px-8 lg:py-20">
          <NewsSection />
        </div>
      </main>
    </div>
  );
}
