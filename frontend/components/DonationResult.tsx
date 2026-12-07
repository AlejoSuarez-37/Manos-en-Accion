import Link from "next/link";

type DonationResultTone = "success" | "warning" | "error";

type DonationResultProps = {
  tone: DonationResultTone;
  eyebrow: string;
  title: string;
  description: string;
};

const toneStyles: Record<
  DonationResultTone,
  { badge: string; iconWrap: string; icon: string }
> = {
  success: {
    badge: "bg-accent/10 text-accent border-accent/20",
    iconWrap: "bg-accent/10 text-accent",
    icon: "M5 13l4 4L19 7",
  },
  warning: {
    badge: "bg-amber-50 text-amber-700 border-amber-200",
    iconWrap: "bg-amber-50 text-amber-700",
    icon: "M12 8v5m0 4h.01",
  },
  error: {
    badge: "bg-red-50 text-red-700 border-red-200",
    iconWrap: "bg-red-50 text-red-700",
    icon: "M6 18 18 6M6 6l12 12",
  },
};

export default function DonationResult({
  tone,
  eyebrow,
  title,
  description,
}: DonationResultProps) {
  const styles = toneStyles[tone];

  return (
    <div className="mx-auto flex w-full max-w-[1240px] flex-1 items-center px-5 py-14 lg:px-8 lg:py-20">
      <section className="mx-auto w-full max-w-2xl rounded-3xl border border-line bg-white p-8 text-center shadow-sm lg:p-12">
        <div
          className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${styles.iconWrap}`}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="h-7 w-7"
          >
            <path d={styles.icon} />
          </svg>
        </div>

        <p
          className={`mt-6 inline-flex rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] ${styles.badge}`}
        >
          {eyebrow}
        </p>

        <h1 className="mt-4 font-serif text-3xl leading-tight text-foreground lg:text-4xl">
          {title}
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-muted">
          {description}
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/donaciones"
            className="inline-flex items-center justify-center rounded-full bg-brand-blue px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark"
          >
            Volver a donaciones
          </Link>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-full border border-line px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:border-brand-blue/30 hover:bg-tint"
          >
            Ir al inicio
          </Link>
        </div>
      </section>
    </div>
  );
}
