"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import {
  getMissionVision,
  type PublicMissionVision,
} from "@/lib/mission-vision";
import { getTeamMembers, type PublicTeamMember } from "@/lib/team";

const ROTATION_MS = 6000;
const CAROUSEL_LIMIT = 4;

const staticGridColumns: Record<number, string> = {
  1: "",
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
  4: "sm:grid-cols-2 lg:grid-cols-4",
};

export default function AboutSection() {
  const [info, setInfo] = useState<PublicMissionVision | null>(null);
  const [infoStatus, setInfoStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [members, setMembers] = useState<PublicTeamMember[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );

  useEffect(() => {
    let cancelled = false;

    getMissionVision()
      .then((data) => {
        if (cancelled) return;
        setInfo(data);
        setInfoStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setInfoStatus("error");
      });

    getTeamMembers()
      .then((data) => {
        if (cancelled) return;
        setMembers(data);
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const hasInfo = Boolean(info?.whoWeAre || info?.mission || info?.vision);

  return (
    <section
      id="quienes-somos"
      aria-labelledby="about-heading"
      className="scroll-mt-24 lg:scroll-mt-32"
    >
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-brand-blue">
            <UsersIcon className="h-4 w-4 text-brand-blue" />
            Información institucional
          </span>
          <h2
            id="about-heading"
            className="mt-4 max-w-2xl font-serif text-4xl leading-[1.05] text-foreground sm:text-5xl"
          >
            Manos que acompañan, historias que transforman.
          </h2>
        </div>
      </div>

      {infoStatus === "loading" && <InfoSkeleton />}

      {infoStatus === "error" && (
        <p className="mt-6 text-sm text-muted">
          No pudimos cargar la información institucional.
        </p>
      )}

      {infoStatus === "ready" && info && hasInfo && (
        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {info.whoWeAre ? (
            <InfoCard
              title="Quiénes somos"
              text={info.whoWeAre}
              backgroundColor="#F7C84A"
            />
          ) : null}
          {info.mission ? (
            <InfoCard
              title="Nuestra misión"
              text={info.mission}
              backgroundColor="#ED6A4E"
            />
          ) : null}
          {info.vision ? (
            <InfoCard
              title="Nuestra visión"
              text={info.vision}
              backgroundColor="#7EB3C8"
            />
          ) : null}
        </div>
      )}

      <div className="mt-14">
        <h3 className="font-serif text-2xl text-foreground">Nuestro equipo</h3>

        {status === "loading" && <SkeletonGrid />}

        {status === "error" && (
          <p className="mt-10 text-sm text-muted">
            No pudimos cargar el equipo.
          </p>
        )}

        {status === "ready" && members.length === 0 && (
          <p className="mt-10 text-sm text-muted">
            Todavía no hay integrantes del equipo publicados.
          </p>
        )}

        {status === "ready" &&
          members.length > 0 &&
          members.length <= CAROUSEL_LIMIT && (
            <div
              className={`mt-10 grid gap-x-8 gap-y-12 ${staticGridColumns[members.length]}`}
            >
              {members.map((member) => (
                <TeamMemberCard key={member.id} member={member} />
              ))}
            </div>
          )}

        {status === "ready" && members.length > CAROUSEL_LIMIT && (
          <TeamCarousel members={members} />
        )}
      </div>
    </section>
  );
}

function InfoCard({
  title,
  text,
  backgroundColor,
}: {
  title: string;
  text: string;
  backgroundColor: string;
}) {
  return (
    <article
      className="rounded-2xl border border-transparent p-6"
      style={{ backgroundColor }}
    >
      <h3 className="font-serif text-xl text-foreground">{title}</h3>
      <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-foreground/80">
        {text}
      </p>
    </article>
  );
}

function InfoSkeleton() {
  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-3">
      {[0, 1, 2].map((index) => (
        <div
          key={index}
          className="rounded-2xl border border-line bg-white p-6"
        >
          <div className="h-6 w-40 animate-pulse rounded bg-foreground/10" />
          <div className="mt-4 space-y-2">
            <div className="h-4 w-full animate-pulse rounded bg-foreground/10" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-foreground/10" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-foreground/10" />
          </div>
        </div>
      ))}
    </div>
  );
}

function TeamCarousel({ members }: { members: PublicTeamMember[] }) {
  const visible = useVisibleCount();

  return (
    <TeamCarouselContent
      key={`${members.length}-${visible}`}
      members={members}
      visible={visible}
    />
  );
}

function TeamCarouselContent({
  members,
  visible,
}: {
  members: PublicTeamMember[];
  visible: number;
}) {
  const total = members.length;
  const [position, setPosition] = useState(total);
  const [animate, setAnimate] = useState(true);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (animate) return;

    const frame = requestAnimationFrame(() => setAnimate(true));
    return () => cancelAnimationFrame(frame);
  }, [animate]);

  useEffect(() => {
    if (paused) return;

    const timer = window.setInterval(() => {
      setAnimate(true);
      setPosition((current) =>
        current >= total * 2 ? total : current + 1,
      );
    }, ROTATION_MS);

    return () => window.clearInterval(timer);
  }, [paused, total]);

  const goNext = () => {
    setAnimate(true);
    setPosition((current) => (current >= total * 2 ? total : current + 1));
  };

  const goPrev = () => {
    setAnimate(true);
    setPosition((current) => (current <= 0 ? total : current - 1));
  };

  const goTo = (index: number) => {
    setAnimate(false);
    setPosition(total + index);
  };

  const handleTransitionEnd = () => {
    if (position >= total * 2) {
      setAnimate(false);
      setPosition(total);
    } else if (position <= 0) {
      setAnimate(false);
      setPosition(total);
    }
  };

  const active = ((position % total) + total) % total;
  const slides = [...members, ...members, ...members];
  const offset = position * (100 / visible);

  return (
    <div
      className="mt-10"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="overflow-hidden">
        <div
          className={`flex ${animate ? "transition-transform duration-500 ease-out" : ""}`}
          style={{ transform: `translateX(-${offset}%)` }}
          onTransitionEnd={handleTransitionEnd}
        >
          {slides.map((member, index) => (
            <div
              key={`${member.id}-${index}`}
              className="shrink-0 px-3 sm:px-4"
              style={{ flex: `0 0 ${100 / visible}%` }}
            >
              <TeamMemberCard member={member} />
            </div>
          ))}
        </div>
      </div>

      <div className="mt-10 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={goPrev}
          aria-label="Integrante anterior"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-foreground/20 text-foreground transition-colors hover:border-brand-blue hover:text-brand-blue"
        >
          <ArrowLeftIcon className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-1.5">
          {members.map((member, index) => (
            <button
              key={member.id}
              type="button"
              onClick={() => goTo(index)}
              aria-label={`Ir a ${member.name}`}
              aria-pressed={index === active}
              className={`h-1.5 rounded-full transition-all ${
                index === active
                  ? "w-6 bg-brand-blue"
                  : "w-1.5 bg-foreground/20 hover:bg-foreground/40"
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={goNext}
          aria-label="Integrante siguiente"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-foreground/20 text-foreground transition-colors hover:border-brand-blue hover:text-brand-blue"
        >
          <ArrowRightIcon className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function useVisibleCount(): number {
  const [visible, setVisible] = useState(4);

  useEffect(() => {
    const large = window.matchMedia("(min-width: 1024px)");
    const medium = window.matchMedia("(min-width: 768px)");
    const small = window.matchMedia("(min-width: 640px)");

    const update = () => {
      if (large.matches) {
        setVisible(4);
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

function TeamMemberCard({ member }: { member: PublicTeamMember }) {
  return (
    <article className="flex flex-col items-center text-center">
      <div className="relative aspect-square w-28 overflow-hidden rounded-full border-2 border-line bg-tint sm:w-32">
        <span className="absolute inset-0 flex items-center justify-center">
          <UsersIcon className="h-10 w-10 text-brand-blue/15" />
        </span>
        <Image
          src={member.imageUrl}
          alt={member.name}
          fill
          sizes="(max-width: 640px) 112px, 128px"
          className="object-cover"
        />
      </div>
      <h3 className="mt-4 font-serif text-xl leading-snug text-foreground">
        {member.name}
      </h3>
      <p className="mt-1 text-sm text-muted">{member.role}</p>
    </article>
  );
}

function SkeletonGrid() {
  return (
    <div className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
      {[0, 1, 2, 3].map((index) => (
        <div key={index} className="flex animate-pulse flex-col items-center">
          <div className="aspect-square w-28 rounded-full bg-tint sm:w-32" />
          <div className="mt-4 h-6 w-32 rounded bg-foreground/10" />
          <div className="mt-2 h-4 w-24 rounded bg-foreground/10" />
        </div>
      ))}
    </div>
  );
}

function UsersIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="9" cy="8" r="3.5" />
      <path d="M3 19v-1.4A3.6 3.6 0 0 1 6.6 14h4.8a3.6 3.6 0 0 1 3.6 3.6V19" />
      <path d="M16 4.9a3.5 3.5 0 0 1 0 6.8" />
      <path d="M17.5 14.3a3.6 3.6 0 0 1 3.5 3.6V19" />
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
