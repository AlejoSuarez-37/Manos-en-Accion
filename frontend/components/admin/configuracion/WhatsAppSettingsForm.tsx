"use client";

import { useRouter } from "next/navigation";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { ApiError } from "@/lib/api";
import { updateWhatsAppSettings } from "@/lib/settings";

type Status = "idle" | "saving" | "success" | "error";

type Feedback = { kind: "success" | "error"; message: string } | null;

const fieldClassName =
  "mt-2 w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted/70 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/15 disabled:cursor-not-allowed disabled:opacity-60";

const buttonClassName =
  "inline-flex cursor-pointer items-center justify-center rounded-full bg-brand-blue px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark disabled:cursor-not-allowed disabled:opacity-60";

export default function WhatsAppSettingsForm({
  initial,
}: {
  initial: string | null;
}) {
  const router = useRouter();
  const [phone, setPhone] = useState(initial ?? "");
  const [status, setStatus] = useState<Status>("idle");
  const [feedback, setFeedback] = useState<Feedback>(null);

  const isSaving = status === "saving";

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setPhone(event.target.value);
    if (status !== "idle") {
      setStatus("idle");
      setFeedback(null);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;

    const value = phone.trim();
    if (!value) {
      setStatus("error");
      setFeedback({
        kind: "error",
        message: "Ingresá el número de WhatsApp de la organización.",
      });
      return;
    }

    setStatus("saving");
    setFeedback(null);

    try {
      const saved = await updateWhatsAppSettings({ whatsappPhone: value });
      setPhone(saved.whatsappPhone);
      setStatus("success");
      setFeedback({
        kind: "success",
        message: "Número de WhatsApp actualizado correctamente.",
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
            ? "Revisá el número ingresado. Debe incluir el código de país."
            : "No pudimos guardar el número. Intentá de nuevo en unos minutos.",
      });
    }
  }

  return (
    <section className="rounded-2xl border border-line bg-white p-6">
      <h2 className="font-serif text-xl text-foreground">WhatsApp</h2>
      <p className="mt-2 max-w-2xl text-sm text-muted">
        Este número alimenta el botón flotante de WhatsApp del sitio público.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-5">
        <div className="max-w-md">
          <label
            htmlFor="settings-whatsapp-phone"
            className="text-sm font-medium text-foreground"
          >
            Número de WhatsApp
          </label>
          <input
            id="settings-whatsapp-phone"
            name="whatsappPhone"
            type="tel"
            required
            maxLength={30}
            autoComplete="tel"
            placeholder="+54 9 11 1234-5678"
            value={phone}
            onChange={handleChange}
            disabled={isSaving}
            className={fieldClassName}
          />
          <p className="mt-2 text-xs text-muted">
            Incluí el código de país. Solo se guardan los dígitos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" disabled={isSaving} className={buttonClassName}>
            {isSaving ? "Guardando..." : "Guardar número"}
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
