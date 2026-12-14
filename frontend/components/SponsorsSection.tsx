"use client";

import Image from "next/image";
import { useEffect, useState, type TransitionEvent } from "react";
import {
  getSponsors,
  type PublicSponsor,
  type SponsorCategory,
} from "@/lib/sponsors";

const ROTATION_MS = 3000;

const categories: { category: SponsorCategory; title: string }[] = [
  { category: "corporate_support", title: "Apoyo Corporativo" },
  { category: "friend_organizations", title: "ONGs y Organismos Amigos" },
];

const sectionTitleClassName =
  "font-serif text-4xl leading-[1.05] text-foreground sm:text-5xl";
const categoryTitleClassName =
  "font-serif text-2xl text-foreground sm:text-3xl";

type Status = "loading" | "ready" | "error";

type Groups = Record<SponsorCategory, PublicSponsor[]>;

const emptyGroups: Groups = {
  corporate_support: [],
  friend_organizations: [],
};

export default function SponsorsSection() {
  const [groups, setGroups] = useState<Groups>(emptyGroups);
  const [status, setStatus] = useState<Status>("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      getSponsors("corporate_support"),
      getSponsors("friend_organizations"),
    ])
      .then(([corporate, friends]) => {
        if (cancelled) return;
        setGroups({
          corporate_support: corporate,
          friend_organizations: friends,
        });
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, [attempt]);

  if (status === "error") {
    return (
      <section
        id="aliados"
        aria-label="Marcas y patrocinadores"
        className="scroll-mt-24 lg:scroll-mt-32"
      >
        <p role="alert" className="text-sm text-muted">
          No pudimos cargar las marcas.
        </p>
        <button
          type="button"
          onClick={() => {
            setStatus("loading");
            setAttempt((current) => current + 1);
          }}
          className="mt-4 inline-flex cursor-pointer items-center justify-center rounded-full bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark"
        >
          Reintentar
        </button>
      </section>
    );
  }

  const hasAny =
    groups.corporate_support.length > 0 ||
    groups.friend_organizations.length > 0;

  if (status === "ready" && !hasAny) {
    return (
      <section
        id="aliados"
        aria-label="Marcas y patrocinadores"
        className="scroll-mt-24 lg:scroll-mt-32"
      >
        <p className="text-sm text-muted">
          Todavía no hay marcas publicadas.
        </p>
      </section>
    );
  }

  return (
    <section
      id="aliados"
      aria-label="Marcas y patrocinadores"
      className="scroll-mt-24 lg:scroll-mt-32"
    >
      <div className="flex flex-col gap-12">
        {categories.map(({ category, title }, index) => (
          <SponsorCarousel
            key={category}
            title={title}
            headingClassName={
              index === 0 ? sectionTitleClassName : categoryTitleClassName
            }
            sponsors={groups[category]}
            loading={status === "loading"}
          />
        ))}
      </div>
    </section>
  );
}

function SponsorCarousel({
  title,
  headingClassName,
  sponsors,
  loading,
}: {
  title: string;
  headingClassName: string;
  sponsors: PublicSponsor[];
  loading: boolean;
}) {
  const visible = useVisibleCount();

  if (loading) {
    return (
      <div>
        <h2 className={headingClassName}>{title}</h2>

        <div className="mt-6 flex overflow-hidden">
          {Array.from({ length: visible }).map((_, item) => (
            <div
              key={item}
              className="shrink-0 px-2 sm:px-3"
              style={{ flex: `0 0 ${100 / visible}%` }}
            >
              <div className="h-24 animate-pulse rounded-xl bg-white/70" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <SponsorCarouselContent
      key={`${title}-${sponsors.length}-${visible}`}
      title={title}
      headingClassName={headingClassName}
      sponsors={sponsors}
      visible={visible}
    />
  );
}

function SponsorCarouselContent({
  title,
  headingClassName,
  sponsors,
  visible,
}: {
  title: string;
  headingClassName: string;
  sponsors: PublicSponsor[];
  visible: number;
}) {
  const total = sponsors.length;
  const loop = total > visible;
  const [position, setPosition] = useState(total);
  const [animate, setAnimate] = useState(true);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (animate) return;

    const frame = requestAnimationFrame(() => setAnimate(true));
    return () => cancelAnimationFrame(frame);
  }, [animate]);

  useEffect(() => {
    if (paused || !loop) return;

    const timer = window.setInterval(() => {
      setAnimate(true);
      setPosition((current) =>
        current >= total * 2 ? total : current + 1,
      );
    }, ROTATION_MS);

    return () => window.clearInterval(timer);
  }, [paused, loop, total]);

  const goPrev = () => {
    setAnimate(true);
    setPosition((current) => (current <= 0 ? total : current - 1));
  };

  const goNext = () => {
    setAnimate(true);
    setPosition((current) =>
      current >= total * 2 ? total : current + 1,
    );
  };

  const handleTransitionEnd = (event: TransitionEvent<HTMLDivElement>) => {
    if (
      event.target !== event.currentTarget ||
      event.propertyName !== "transform"
    ) {
      return;
    }

    if (position >= total * 2) {
      setAnimate(false);
      setPosition(total);
    } else if (position <= 0) {
      setAnimate(false);
      setPosition(total);
    }
  };

  const slides = loop ? [...sponsors, ...sponsors, ...sponsors] : sponsors;
  const offset = (loop ? position : 0) * (100 / visible);

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="flex items-center justify-between gap-4">
        <h2 className={headingClassName}>{title}</h2>

        {loop ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goPrev}
              aria-label={`${title}: marcas anteriores`}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-foreground/15 bg-white text-foreground transition-colors hover:border-brand-blue hover:text-brand-blue"
            >
              <ArrowLeftIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label={`${title}: marcas siguientes`}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-brand-blue text-white transition-colors hover:bg-brand-blue-dark"
            >
              <ArrowRightIcon className="h-4 w-4" />
            </button>
          </div>
        ) : null}
      </div>

      {total === 0 ? (
        <p className="mt-4 text-sm text-muted">
          Todavía no hay marcas en esta categoría.
        </p>
      ) : (
        <div className="mt-6 overflow-hidden">
          <div
            className={`flex ${
              animate && loop
                ? "transition-transform duration-[400ms] ease-out"
                : ""
            }`}
            style={{ transform: `translateX(-${offset}%)` }}
            onTransitionEnd={handleTransitionEnd}
          >
            {slides.map((sponsor, index) => (
              <div
                key={`${sponsor.id}-${index}`}
                className="shrink-0 px-2 sm:px-3"
                style={{ flex: `0 0 ${100 / visible}%` }}
              >
                <SponsorCard sponsor={sponsor} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function SponsorCard({ sponsor }: { sponsor: PublicSponsor }) {
  const card = (
    <div className="flex h-24 items-center justify-center rounded-xl border border-line bg-white px-6 py-5 transition-colors group-hover:border-brand-blue/40">
      <span className="relative block h-full w-full">
        <Image
          src={sponsor.imageUrl}
          alt={sponsor.name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 33vw, 220px"
          className="object-contain"
        />
      </span>
    </div>
  );

  if (!sponsor.websiteUrl) {
    return card;
  }

  return (
    <a
      href={sponsor.websiteUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${sponsor.name} (sitio externo)`}
      className="group block rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/40"
    >
      {card}
    </a>
  );
}

function useVisibleCount(): number {
  const [visible, setVisible] = useState(5);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;

    const large = window.matchMedia("(min-width: 1024px)");
    const medium = window.matchMedia("(min-width: 768px)");
    const small = window.matchMedia("(min-width: 640px)");

    const update = () => {
      if (large.matches) {
        setVisible(5);
      } else if (medium.matches) {
        setVisible(3);
      } else if (small.matches) {
        setVisible(2);
      } else {
        setVisible(1);
      }
    };

    update();
    large.addEventListener("change", update);
    medium.addEventListener("change", update);
    small.addEventListener("change", update);

    return () => {
      large.removeEventListener("change", update);
      medium.removeEventListener("change", update);
      small.removeEventListener("change", update);
    };
  }, []);

  return visible;
}

function ArrowLeftIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </svg>
  );
}

function ArrowRightIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}
