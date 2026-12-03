"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { sendCorporateContact } from "@/lib/contact";

type Status = "idle" | "sending" | "success" | "error";

const fieldClassName =
  "mt-2 w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted/70 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/15 disabled:cursor-not-allowed disabled:opacity-60";

export default function ContactSection() {
  const [email, setEmail] = useState("");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [feedback, setFeedback] = useState("");

  const isSending = status === "sending";

  function handleChange(
    setter: (value: string) => void,
  ) {
    return (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setter(event.target.value);

      if (status === "success" || status === "error") {
        setStatus("idle");
        setFeedback("");
      }
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSending) return;

    const input = {
      email: email.trim(),
      title: title.trim(),
      message: message.trim(),
    };

    if (!input.email || !input.title || !input.message) {
      setStatus("error");
      setFeedback("Completá todos los campos para enviar tu consulta.");
      return;
    }

    setStatus("sending");
    setFeedback("");

    try {
      const result = await sendCorporateContact(input);
      setStatus("success");
      setFeedback(result.message);
      setEmail("");
      setTitle("");
      setMessage("");
    } catch {
      setStatus("error");
      setFeedback(
        "No pudimos enviar tu consulta. Intentá de nuevo en unos minutos.",
      );
    }
  }

  return (
    <section
      id="contacto"
      aria-label="Contacto"
      className="scroll-mt-24 lg:scroll-mt-32"
    >
      <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted">
        <MailIcon className="h-4 w-4 text-brand-blue" />
        Contacto
      </span>

      <form
        onSubmit={handleSubmit}
        className="mt-8 grid max-w-3xl gap-6 lg:grid-cols-2"
      >
        <div>
          <label
            htmlFor="contact-email"
            className="text-sm font-medium text-foreground"
          >
            Correo electrónico
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            placeholder="tu@empresa.com"
            value={email}
            onChange={handleChange(setEmail)}
            disabled={isSending}
            className={fieldClassName}
          />
        </div>

        <div>
          <label
            htmlFor="contact-title"
            className="text-sm font-medium text-foreground"
          >
            Asunto
          </label>
          <input
            id="contact-title"
            name="title"
            type="text"
            required
            maxLength={200}
            placeholder="Propuesta de alianza"
            value={title}
            onChange={handleChange(setTitle)}
            disabled={isSending}
            className={fieldClassName}
          />
        </div>

        <div className="lg:col-span-2">
          <label
            htmlFor="contact-message"
            className="text-sm font-medium text-foreground"
          >
            Mensaje
          </label>
          <textarea
            id="contact-message"
            name="message"
            required
            maxLength={50000}
            rows={6}
            placeholder="Contanos en qué podemos colaborar."
            value={message}
            onChange={handleChange(setMessage)}
            disabled={isSending}
            className={`${fieldClassName} resize-y`}
          />
        </div>

        <div className="flex flex-col gap-3 lg:col-span-2 sm:flex-row sm:items-center">
          <button
            type="submit"
            disabled={isSending}
            className="inline-flex items-center justify-center rounded-full bg-brand-blue px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSending ? "Enviando..." : "Enviar consulta"}
          </button>

          <p
            role={status === "error" ? "alert" : "status"}
            aria-live="polite"
            className={`text-sm ${
              status === "error" ? "text-red-600" : "text-accent"
            }`}
          >
            {feedback}
          </p>
        </div>
      </form>
    </section>
  );
}

function MailIcon({ className }: { className?: string }) {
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
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  );
}
