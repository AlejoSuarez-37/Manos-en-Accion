"use client";

import Link from "next/link";
import { useState, type ChangeEvent, type FormEvent } from "react";
import {
  sendDonationContact,
  sendVolunteerContact,
} from "@/lib/contact";

type Status = "idle" | "sending" | "success" | "error";

type FormKind = "volunteer" | "donation";

const SEDES = [
  {
    name: "Casa Manos en Acción Río Luján",
    address:
      "Terrada y Santa María, Río Luján, Pilar, Pcia. de Buenos Aires.",
    phone: "0230 4440753",
    embedUrl:
      "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3290.1618735608854!2d-58.97221544448736!3d-34.448038579830786!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x95bc825e65e08617%3A0x53db42720fe26787!2sSanta%20Maria%20%26%20Terrada%2C%20B1633%20Fatima%2C%20Provincia%20de%20Buenos%20Aires!5e0!3m2!1ses!2sar!4v1797443359261!5m2!1ses!2sar",
  },
  {
    name: "Casa Manos en Acción Luchetti",
    address:
      "García 349, entre Amazonas y Volga, Barrio Luchetti, Pilar, Pcia. de Buenos Aires.",
    phone: "0230 4443083",
    embedUrl:
      "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d411.2405363422266!2d-58.99555667562494!3d-34.454069684025335!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x95bc836e07881e15%3A0xa3a872d02bf2629b!2sManos%20En%20ACCI%C3%93N%20B%C2%B0Luchetti!5e0!3m2!1ses!2sar!4v1797444490189!5m2!1ses!2sar",
  },
  {
    name: "Centro Comunitario Manzanares",
    address: "Cafayate 56, Manzanares, Pilar, Pcia. de Buenos Aires.",
    phone: "0230 4491090",
    embedUrl:
      "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d282.52796144688335!2d-59.0025494429081!3d-34.4495639574571!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x95bc821988d36be7%3A0x87c40bbf09de0bae!2sCafayate%2056%2C%20B1629%20Pilar%2C%20Provincia%20de%20Buenos%20Aires!5e0!3m2!1ses!2sar!4v1797444568229!5m2!1ses!2sar",
  },
] as const;

const fieldClassName =
  "mt-2 w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted/70 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/15 disabled:cursor-not-allowed disabled:opacity-60";

const submitButtonClassName =
  "inline-flex cursor-pointer items-center justify-center rounded-full bg-brand-blue px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark disabled:cursor-not-allowed disabled:opacity-60";

export default function SumarTusManosSection() {
  return (
    <div className="mx-auto w-full max-w-[1240px] px-5 py-10 lg:px-8 lg:py-14">
      <header className="max-w-3xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-blue">
          Sumá tus manos
        </p>
        <h1 className="mt-2 font-serif text-4xl leading-tight text-foreground lg:text-5xl">
          Tu tiempo también transforma
        </h1>
        <p className="mt-4 text-base leading-7 text-muted">
          Hay muchas formas de colaborar con Manos en Acción. Escribinos para
          sumarte como voluntario o consultanos cualquier duda sobre donaciones,
          y acercate a alguna de nuestras sedes.
        </p>
      </header>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <MessageForm kind="volunteer" />
        <MessageForm kind="donation" />
      </div>

      <section
        id="padrinazgo"
        aria-labelledby="padrinazgo-title"
        className="mt-10 rounded-3xl border border-line bg-white p-6 lg:p-8"
      >
        <h2
          id="padrinazgo-title"
          className="font-serif text-2xl text-foreground"
        >
          Padrinazgo Corporativo
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Si querés convertirte en padrino de Manos en Acción,{" "}
          <Link
            href="/#contacto"
            className="font-medium text-brand-blue transition-colors hover:text-brand-blue-dark"
          >
            contactate con nosotros
          </Link>
          .
        </p>
      </section>

      <section
        id="sedes"
        aria-labelledby="sedes-title"
        className="mt-14 scroll-mt-24 lg:scroll-mt-32"
      >
        <h2
          id="sedes-title"
          className="font-serif text-3xl text-foreground"
        >
          Nuestras sedes
        </h2>
        <p className="mt-3 max-w-2xl text-base leading-7 text-muted">
          Conocé dónde estamos y acercate a charlar con el equipo.
        </p>

        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {SEDES.map((sede) => (
            <article
              key={sede.name}
              className="overflow-hidden rounded-3xl border border-line bg-white shadow-sm"
            >
              <iframe
                src={sede.embedUrl}
                title={`Mapa de ${sede.name}`}
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
                className="aspect-[4/3] w-full border-0"
              />
              <div className="p-6">
                <h3 className="font-serif text-xl text-foreground">
                  {sede.name}
                </h3>
                <address className="mt-2 text-sm not-italic leading-6 text-muted">
                  {sede.address}
                </address>
                <p className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-brand-blue">
                  <PhoneIcon className="h-4 w-4" />
                  {sede.phone}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

function MessageForm({ kind }: { kind: FormKind }) {
  const isVolunteer = kind === "volunteer";
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [feedback, setFeedback] = useState("");

  const isSending = status === "sending";

  const title = isVolunteer
    ? "Quiero ser voluntario"
    : "Consultas sobre donaciones";
  const description = isVolunteer
    ? "Contanos cómo te gustaría colaborar y te contactamos."
    : "¿Tenés dudas sobre cómo donar? Escribinos y te respondemos.";
  const placeholder = isVolunteer
    ? "Contanos en qué áreas te gustaría sumarte."
    : "Contanos qué querés saber sobre las donaciones.";
  const successMessage = isVolunteer
    ? "Tu consulta de voluntariado fue enviada correctamente."
    : "Tu consulta sobre donaciones fue enviada correctamente.";
  const errorMessage = isVolunteer
    ? "No pudimos enviar tu consulta de voluntariado. Intentá de nuevo en unos minutos."
    : "No pudimos enviar tu consulta sobre donaciones. Intentá de nuevo en unos minutos.";

  function handleChange(
    setter: (value: string) => void,
  ): (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void {
    return (event) => {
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

    const input = { email: email.trim(), message: message.trim() };

    if (!input.email || !input.message) {
      setStatus("error");
      setFeedback("Completá todos los campos para enviar tu consulta.");
      return;
    }

    setStatus("sending");
    setFeedback("");

    try {
      const result = isVolunteer
        ? await sendVolunteerContact(input)
        : await sendDonationContact(input);
      setStatus("success");
      setFeedback(result.message);
      setEmail("");
      setMessage("");
    } catch {
      setStatus("error");
      setFeedback(errorMessage);
    }
  }

  return (
    <section
      aria-labelledby={`${kind}-form-title`}
      className="rounded-3xl border border-line bg-white p-6 shadow-sm lg:p-8"
    >
      <h2 id={`${kind}-form-title`} className="font-serif text-2xl text-foreground">
        {title}
      </h2>
      <p className="mt-2 text-sm leading-6 text-muted">{description}</p>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-5">
        <div>
          <label
            htmlFor={`${kind}-email`}
            className="text-sm font-medium text-foreground"
          >
            Correo electrónico
          </label>
          <input
            id={`${kind}-email`}
            name="email"
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            placeholder="tu@correo.com"
            value={email}
            onChange={handleChange(setEmail)}
            disabled={isSending}
            className={fieldClassName}
          />
        </div>

        <div>
          <label
            htmlFor={`${kind}-message`}
            className="text-sm font-medium text-foreground"
          >
            Mensaje
          </label>
          <textarea
            id={`${kind}-message`}
            name="message"
            required
            maxLength={50000}
            rows={5}
            placeholder={placeholder}
            value={message}
            onChange={handleChange(setMessage)}
            disabled={isSending}
            className={`${fieldClassName} resize-y`}
          />
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <button
            type="submit"
            disabled={isSending}
            className={submitButtonClassName}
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
            {status === "success" ? successMessage : feedback}
          </p>
        </div>
      </form>
    </section>
  );
}

function PhoneIcon({ className }: { className?: string }) {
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
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92Z" />
    </svg>
  );
}
