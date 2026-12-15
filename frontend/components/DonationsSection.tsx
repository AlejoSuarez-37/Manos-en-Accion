"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { ApiError } from "@/lib/api";
import { createMercadoPagoPreference } from "@/lib/donations";
import {
  DEFAULT_DONATION_SETTINGS,
  getPublicSettings,
  type DonationTransferSettings,
} from "@/lib/settings";

type SubmitStatus = "idle" | "submitting" | "error";

type BankField = {
  label: string;
  value: string;
  copyable?: boolean;
};

const BANK_FIELD_LABELS = {
  bankName: "Banco",
  accountType: "Tipo de cuenta",
  accountNumber: "Núm. de cuenta",
  cbu: "CBU / CVU",
  alias: "Alias",
  holder: "Titular",
  legalName: "Razón social",
  cuit: "CUIT",
} as const;

const COPYABLE_FIELDS = new Set(["accountNumber", "cbu", "alias", "cuit"]);

function buildBankFields(
  settings: DonationTransferSettings,
): BankField[] {
  return (
    Object.keys(BANK_FIELD_LABELS) as (keyof typeof BANK_FIELD_LABELS)[]
  ).flatMap((field) => {
    const value = settings[field];
    if (!value?.trim()) return [];

    return [
      {
        label: BANK_FIELD_LABELS[field],
        value: value.trim(),
        copyable: COPYABLE_FIELDS.has(field),
      },
    ];
  });
}

const PRESET_AMOUNTS = [2000, 5000, 10000, 20000];

const fieldClassName =
  "mt-2 w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted/70 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/15 disabled:cursor-not-allowed disabled:opacity-60";

export default function DonationsSection() {
  const [amountInput, setAmountInput] = useState("");
  const [selectedPreset, setSelectedPreset] = useState<number | null>(null);
  const [status, setStatus] = useState<SubmitStatus>("idle");
  const [feedback, setFeedback] = useState("");
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [donationSettings, setDonationSettings] =
    useState<DonationTransferSettings>(DEFAULT_DONATION_SETTINGS);

  const isSubmitting = status === "submitting";
  const bankFields = buildBankFields(donationSettings);

  useEffect(() => {
    let active = true;

    getPublicSettings()
      .then((settings) => {
        if (active) {
          setDonationSettings(settings.donations);
        }
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, []);

  function handleAmountChange(event: ChangeEvent<HTMLInputElement>) {
    const value = event.target.value;
    setAmountInput(value);
    setSelectedPreset(null);
    if (status === "error") {
      setStatus("idle");
      setFeedback("");
    }
  }

  function handlePreset(amount: number) {
    setSelectedPreset(amount);
    setAmountInput(String(amount));
    if (status === "error") {
      setStatus("idle");
      setFeedback("");
    }
  }

  function parseAmount(value: string): number | null {
    const normalized = value.replace(/\s+/g, "").replace(",", ".");
    if (!normalized) return null;
    const amount = Number(normalized);
    if (!Number.isFinite(amount)) return null;
    return amount;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const amount = parseAmount(amountInput);
    if (amount === null || amount <= 0) {
      setStatus("error");
      setFeedback("Ingresá un monto válido mayor a cero.");
      return;
    }

    if (amount > 5_000_000) {
      setStatus("error");
      setFeedback("El monto supera el máximo permitido.");
      return;
    }

    setStatus("submitting");
    setFeedback("");

    try {
      const preference = await createMercadoPagoPreference({ amount });
      window.location.assign(preference.init_point);
    } catch (error) {
      setStatus("error");
      setFeedback(getDonationErrorMessage(error));
    }
  }

  async function handleCopy(label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      window.setTimeout(() => {
        setCopiedField((current) => (current === label ? null : current));
      }, 2000);
    } catch {
      setCopiedField(null);
      setFeedback("No pudimos copiar el dato. Podés copiarlo manualmente.");
      setStatus("error");
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1240px] px-5 py-10 lg:px-8 lg:py-14">
      <header className="max-w-3xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-blue">
          Colaborá
        </p>
        <h1 className="mt-2 font-serif text-4xl leading-tight text-foreground lg:text-5xl">
          Tu aporte impulsa nuestras acciones
        </h1>
        <p className="mt-4 text-base leading-7 text-muted">
          Cada donación nos ayuda a sostener proyectos, talleres y acciones
          solidarias junto a la comunidad. Podés colaborar de forma rápida y
          segura a través de Mercado Pago o elegir un medio alternativo.
        </p>
      </header>

      <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <section
          aria-labelledby="donacion-mercadopago"
          className="rounded-3xl border border-brand-blue/20 bg-white p-6 shadow-sm lg:p-8"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="inline-flex rounded-full bg-tint px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-blue">
                Método principal
              </p>
              <h2
                id="donacion-mercadopago"
                className="mt-4 font-serif text-2xl text-foreground"
              >
                Donar con Mercado Pago
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
                Elegí un monto o ingresá el que prefieras. Te vamos a redirigir
                a Mercado Pago para completar el pago de forma segura.
              </p>
            </div>
            <span className="inline-flex items-center rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
              Pago seguro
            </span>
          </div>

          <form onSubmit={handleSubmit} className="mt-8">
            <fieldset>
              <legend className="text-sm font-medium text-foreground">
                Monto a donar
              </legend>

              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {PRESET_AMOUNTS.map((amount) => {
                  const isSelected = selectedPreset === amount;
                  return (
                    <button
                      key={amount}
                      type="button"
                      onClick={() => handlePreset(amount)}
                      disabled={isSubmitting}
                      aria-pressed={isSelected}
                      className={`rounded-xl border px-4 py-3 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                        isSelected
                          ? "border-brand-blue bg-brand-blue text-white"
                          : "border-line bg-tint/40 text-foreground hover:border-brand-blue/40 hover:bg-tint"
                      }`}
                    >
                      ${amount.toLocaleString("es-AR")}
                    </button>
                  );
                })}
              </div>

              <div className="mt-5">
                <label
                  htmlFor="donation-amount"
                  className="text-sm font-medium text-foreground"
                >
                  Otro monto (ARS)
                </label>
                <div className="relative mt-2">
                  <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted">
                    $
                  </span>
                  <input
                    id="donation-amount"
                    name="amount"
                    type="number"
                    min="1"
                    max="5000000"
                    step="1"
                    inputMode="numeric"
                    placeholder="Ingresá un monto"
                    value={amountInput}
                    onChange={handleAmountChange}
                    disabled={isSubmitting}
                    className={`${fieldClassName} mt-0 pl-8`}
                  />
                </div>
                <p className="mt-2 text-xs text-muted">
                  Monto mínimo: $1. Máximo: $5.000.000.
                </p>
              </div>
            </fieldset>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-blue px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {isSubmitting ? "Redirigiendo a Mercado Pago..." : "Donar con Mercado Pago"}
              {!isSubmitting ? <HeartIcon className="h-4 w-4" /> : null}
            </button>

            <p
              role={status === "error" ? "alert" : "status"}
              aria-live="polite"
              className={`mt-4 min-h-5 text-sm ${
                status === "error" ? "text-red-600" : "text-muted"
              }`}
            >
              {feedback}
            </p>
          </form>
        </section>

        <section
          aria-labelledby="donacion-alternativas"
          className="rounded-3xl border border-line bg-tint/30 p-6 lg:p-8"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
            Otras formas de colaborar
          </p>
          <h2
            id="donacion-alternativas"
            className="mt-3 font-serif text-2xl text-foreground"
          >
            Medios alternativos
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Si preferís, también podés colaborar por transferencia bancaria o a
            través de plataformas externas.
          </p>

          <div className="mt-6 rounded-2xl border border-line bg-white p-5">
            <h3 className="text-sm font-semibold text-foreground">
              Transferencia bancaria
            </h3>
            <dl className="mt-4 space-y-3">
              {bankFields.map((field) => (
                <div
                  key={field.label}
                  className="flex items-start justify-between gap-3 border-b border-line/70 pb-3 last:border-b-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                      {field.label}
                    </dt>
                    <dd className="mt-1 break-words text-sm text-foreground">
                      {field.value}
                    </dd>
                  </div>
                  {field.copyable ? (
                    <button
                      type="button"
                      onClick={() => handleCopy(field.label, field.value)}
                      className="shrink-0 rounded-lg border border-line px-2.5 py-1.5 text-xs font-medium text-brand-blue transition-colors hover:border-brand-blue/30 hover:bg-tint"
                      aria-label={`Copiar ${field.label}`}
                    >
                      {copiedField === field.label ? "Copiado" : "Copiar"}
                    </button>
                  ) : null}
                </div>
              ))}
            </dl>
          </div>

          <div className="mt-5 grid gap-3">
            <ExternalOption
              title="Donar Online"
              description="Plataforma para donaciones recurrentes o locales."
              href={donationSettings.donarOnlineUrl ?? ""}
            />
            <ExternalOption
              title="Help"
              description="Canal recomendado para donaciones internacionales."
              href={donationSettings.helpUrl ?? ""}
            />
          </div>
        </section>
      </div>
    </div>
  );
}

function ExternalOption({
  title,
  description,
  href,
}: {
  title: string;
  description: string;
  href: string;
}) {
  const available = href.trim().length > 0;

  return (
    <div className="rounded-2xl border border-line bg-white p-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-foreground">{title}</p>
          <p className="mt-1 text-sm text-muted">{description}</p>
        </div>
        {available ? (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-brand-blue px-4 py-2 text-xs font-semibold text-brand-blue transition-colors hover:bg-brand-blue hover:text-white"
          >
            Ir al sitio
            <ArrowUpRightIcon className="h-3.5 w-3.5" />
          </a>
        ) : (
          <span className="shrink-0 rounded-full border border-line px-4 py-2 text-xs font-medium text-muted">
            Próximamente
          </span>
        )}
      </div>
    </div>
  );
}

function getDonationErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 400) {
      return "Revisá el monto ingresado e intentá de nuevo.";
    }
    if (error.status === 503) {
      return "Mercado Pago no está configurado en este momento. Podés usar un medio alternativo.";
    }
    if (error.status === 502) {
      return "No pudimos conectar con Mercado Pago. Intentá de nuevo en unos minutos.";
    }
  }

  return "No pudimos iniciar la donación. Intentá de nuevo en unos minutos.";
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
