import AboutSection from "@/components/AboutSection";
import BannersSection from "@/components/BannersSection";
import NewsSection from "@/components/news/NewsSection";
import ContactSection from "@/components/ContactSection";
import FocusAreasSection from "@/components/FocusAreasSection";
import SponsorsSection from "@/components/SponsorsSection";


export default function Home() {
  return (
    <main className="flex flex-1 flex-col bg-background">
      <div className="mx-auto w-full max-w-[1240px] px-5 pb-10 pt-4 lg:px-8 lg:pb-12 lg:pt-6">
        <BannersSection />
      </div>

      <div className="border-t border-dotted border-line" />

      <div className="mx-auto w-full max-w-[1240px] px-5 py-14 lg:px-8 lg:py-20">
        <NewsSection />
      </div>

      <div className="border-t border-dotted border-line" />

      <div className="bg-focus-areas">
        <div className="mx-auto w-full max-w-[1240px] px-5 py-14 lg:px-8 lg:py-20">
          <FocusAreasSection />
        </div>
      </div>

      <div className="border-t border-dotted border-line" />

      <div className="bg-background">
        <div className="mx-auto w-full max-w-[1240px] px-5 py-14 lg:px-8 lg:py-20">
          <AboutSection />
        </div>
      </div>

      <div className="border-t border-dotted border-line" />

      <div className="bg-tint">
        <div className="mx-auto w-full max-w-[1240px] px-5 py-14 lg:px-8 lg:py-20">
          <SponsorsSection />
        </div>
      </div>

      <div className="border-t border-dotted border-line" />

      <div className="bg-background">
        <div className="mx-auto w-full max-w-[1240px] px-5 py-14 lg:px-8 lg:py-20">
          <ContactSection />
        </div>
      </div>
    </main>
  );
}
