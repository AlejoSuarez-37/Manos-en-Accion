"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { getBanners, type PublicBanner } from "@/lib/banners";

const ROTATION_MS = 6000;

export default function BannersSection() {
  const [banners, setBanners] = useState<PublicBanner[]>([]);
  const [active, setActive] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    let cancelled = false;

    getBanners()
      .then((data) => {
        if (cancelled) return;
        setBanners(data.slice(0, 3));
        setActive(0);
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const total = banners.length;

  useEffect(() => {
    if (total <= 1 || paused) return;

    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % total);
    }, ROTATION_MS);

    return () => window.clearInterval(timer);
  }, [total, paused]);

  const goTo = (index: number) => {
    if (total === 0) return;
    setActive(((index % total) + total) % total);
  };

  const main = banners[active];
  const thumbCount = Math.min(2, Math.max(total - 1, 0));
  const thumbs = Array.from(
    { length: thumbCount },
    (_, index) => banners[(active + index + 1) % total],
  );

  return (
    <section
      className="w-full"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div
        className={`grid gap-3 ${
          thumbs.length > 0 ? "lg:grid-cols-[minmax(0,1fr)_170px]" : ""
        }`}
      >
        <div className="relative aspect-[16/10] overflow-hidden rounded-3xl bg-tint lg:aspect-auto lg:h-[420px]">
          {status === "loading" && (
            <div className="absolute inset-0 animate-pulse bg-tint" />
          )}

          {status === "error" && (
            <Placeholder message="No pudimos cargar los banners." />
          )}

          {status === "ready" && !main && (
            <Placeholder message="Todavía no hay banners cargados." />
          )}

          {main && (
            <Image
              key={main.id}
              src={main.imageUrl}
              alt={`Banner ${active + 1} de Manos en Acción`}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 72vw"
              className="object-cover"
            />
          )}
        </div>

        {thumbs.length > 0 && (
          <div
            className={`grid gap-3 ${
              thumbs.length === 1 ? "grid-cols-1" : "grid-cols-2 lg:grid-cols-1"
            }`}
          >
            {thumbs.map((banner) => (
              <button
                key={banner.id}
                type="button"
                onClick={() =>
                  goTo(banners.findIndex((item) => item.id === banner.id))
                }
                className={`group relative overflow-hidden rounded-2xl bg-tint focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue ${
                  thumbs.length === 1
                    ? "aspect-[16/10] lg:aspect-auto lg:h-[420px]"
                    : "aspect-[4/3] lg:aspect-auto lg:h-[204px]"
                }`}
                aria-label={`Ver banner ${banner.position}`}
              >
                <Image
                  src={banner.imageUrl}
                  alt=""
                  fill
                  sizes="170px"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-foreground">
                  {String(banner.position).padStart(2, "0")}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-8 flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium tabular-nums text-foreground">
            {String(total > 0 ? active + 1 : 0).padStart(2, "0")}
            <span className="ml-1 text-muted">
              / {String(total).padStart(2, "0")}
            </span>
          </span>

          {total > 1 && (
            <div className="flex items-center gap-1.5">
              {banners.map((banner, index) => (
                <button
                  key={banner.id}
                  type="button"
                  onClick={() => goTo(index)}
                  aria-label={`Ir al banner ${index + 1}`}
                  aria-pressed={index === active}
                  className={`h-1.5 rounded-full transition-all ${
                    index === active
                      ? "w-6 bg-brand-blue"
                      : "w-1.5 bg-foreground/20 hover:bg-foreground/40"
                  }`}
                />
              ))}
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => goTo(active - 1)}
              disabled={total === 0}
              aria-label="Banner anterior"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-foreground/20 text-foreground transition-colors hover:border-brand-blue hover:text-brand-blue disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowLeftIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => goTo(active + 1)}
              disabled={total === 0}
              aria-label="Banner siguiente"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-foreground/20 text-foreground transition-colors hover:border-brand-blue hover:text-brand-blue disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowRightIcon className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <a
            href="#"
            className="inline-flex items-center gap-2 rounded-full bg-brand-blue px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark"
          >
            Quiero donar
            <HeartIcon className="h-4 w-4 text-white" />
          </a>
          <a
            href="#"
            className="inline-flex items-center gap-2 rounded-full border border-brand-blue px-6 py-3 text-sm font-semibold text-brand-blue transition-colors hover:bg-brand-blue hover:text-white"
          >
            Sumarme
            <ArrowUpRightIcon className="h-4 w-4" />
          </a>
        </div>
      </div>
    </section>
  );
}

function Placeholder({ message }: { message: string }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-tint via-white to-announce px-6 text-center">
      <span className="font-serif text-lg text-foreground/70">{message}</span>
      <span className="text-xs text-muted">
        Los banners se administran desde el panel.
      </span>
    </div>
  );
}

function HeartIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 21s-7.5-4.6-9.5-9.1C1.2 8.5 3 5 6.4 5c2 0 3.4 1.1 4.3 2.4l1.3 1.9 1.3-1.9C14.2 6.1 15.6 5 17.6 5 21 5 22.8 8.5 21.5 11.9 19.5 16.4 12 21 12 21Z" />
    </svg>
  );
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

function ArrowUpRightIcon({ className }: { className?: string }) {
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
      <path d="M7 17 17 7M9 7h8v8" />
    </svg>
  );
}
