"use client";

import { useRouter } from "next/navigation";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { ApiError } from "@/lib/api";
import { updateContactSettings, type AdminSettings } from "@/lib/settings";

type Status = "idle" | "saving" | "success" | "error";

type Feedback = { kind: "success" | "error"; message: string } | null;

const fieldClassName =
  "mt-2 w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted/70 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/15 disabled:cursor-not-allowed disabled:opacity-60";

const buttonClassName =
  "inline-flex cursor-pointer items-center justify-center rounded-full bg-brand-blue px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark disabled:cursor-not-allowed disabled:opacity-60";

export default function ContactSettingsForm({
  initial,
}: {
  initial: AdminSettings["contact"];
}) {
  const router = useRouter();
  const [corporateEmail, setCorporateEmail] = useState(
    initial.corporateEmail ?? "",
  );
  const [volunteerEmail, setVolunteerEmail] = useState(
    initial.volunteerEmail ?? "",
  );
  const [donationEmail, setDonationEmail] = useState(
    initial.donationEmail ?? "",
  );
  const [status, setStatus] = useState<Status>("idle");
  const [feedback, setFeedback] = useState<Feedback>(null);

  const isSaving = status === "saving";

  function handleChange(
    setter: (value: string) => void,
  ): (event: ChangeEvent<HTMLInputElement>) => void {
    return (event) => {
      setter(event.target.value);
      if (status !== "idle") {
        setStatus("idle");
        setFeedback(null);
      }
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;

    const corporate = corporateEmail.trim();
    const volunteer = volunteerEmail.trim();
    const donation = donationEmail.trim();

    if (!corporate || !volunteer || !donation) {
      setStatus("error");
      setFeedback({
        kind: "error",
        message: "Completá las tres casillas de correo.",
      });
      return;
    }

    setStatus("saving");
    setFeedback(null);

    try {
      const saved = await updateContactSettings({
        corporateEmail: corporate,
        volunteerEmail: volunteer,
        donationEmail: donation,
      });
      setCorporateEmail(saved.corporateEmail);
      setVolunteerEmail(saved.volunteerEmail);
      setDonationEmail(saved.donationEmail);
      setStatus("success");
      setFeedback({
        kind: "success",
        message: "Correos receptores actualizados correctamente.",
      });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        router.replace("/login");
        return;
      }

      setStatus("error");
      setFeedback({
        kind: "error",
        message:
          error instanceof ApiError && error.status === 400
            ? "Revisá los correos ingresados e intentá de nuevo."
            : "No pudimos guardar los correos. Intentá de nuevo en unos minutos.",
      });
    }
  }

  return (
    <section className="rounded-2xl border border-line bg-white p-6">
      <h2 className="font-serif text-xl text-foreground">Contacto</h2>
      <p className="mt-2 max-w-2xl text-sm text-muted">
        Elegí qué casillas reciben las consultas empresariales, las consultas
        de voluntariado y las consultas sobre donaciones.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-5">
        <div className="grid gap-5 lg:grid-cols-2">
          <div>
            <label
              htmlFor="settings-corporate-email"
              className="text-sm font-medium text-foreground"
            >
              Correo para consultas empresariales
            </label>
            <input
              id="settings-corporate-email"
              name="corporateEmail"
              type="email"
              required
              maxLength={254}
              autoComplete="email"
              value={corporateEmail}
              onChange={handleChange(setCorporateEmail)}
              disabled={isSaving}
              className={fieldClassName}
            />
          </div>

          <div>
            <label
              htmlFor="settings-volunteer-email"
              className="text-sm font-medium text-foreground"
            >
              Correo para consultas de voluntariado
            </label>
            <input
              id="settings-volunteer-email"
              name="volunteerEmail"
              type="email"
              required
              maxLength={254}
              autoComplete="email"
              value={volunteerEmail}
              onChange={handleChange(setVolunteerEmail)}
              disabled={isSaving}
              className={fieldClassName}
            />
          </div>

          <div>
            <label
              htmlFor="settings-donation-email"
              className="text-sm font-medium text-foreground"
            >
              Correo para consultas sobre donaciones
            </label>
            <input
              id="settings-donation-email"
              name="donationEmail"
              type="email"
              required
              maxLength={254}
              autoComplete="email"
              value={donationEmail}
              onChange={handleChange(setDonationEmail)}
              disabled={isSaving}
              className={fieldClassName}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" disabled={isSaving} className={buttonClassName}>
            {isSaving ? "Guardando..." : "Guardar correos"}
          </button>

          <p
            role={status === "error" ? "alert" : "status"}
            aria-live="polite"
            className={`min-h-5 text-sm ${
              status === "error"
                ? "text-red-600"
                : status === "success"
                  ? "text-accent"
                  : "text-muted"
            }`}
          >
            {feedback?.message ?? ""}
          </p>
        </div>
      </form>
    </section>
  );
}
