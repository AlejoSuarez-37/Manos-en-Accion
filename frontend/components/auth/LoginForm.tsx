"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { ApiError } from "@/lib/api";
import { getCurrentUser, login } from "@/lib/auth";

type Status = "idle" | "submitting" | "error";

const fieldClassName =
  "mt-2 w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted/70 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/15 disabled:cursor-not-allowed disabled:opacity-60";

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [feedback, setFeedback] = useState("");

  const isSubmitting = status === "submitting";

  useEffect(() => {
    let active = true;

    getCurrentUser()
      .then(() => {
        if (active) {
          router.replace("/admin");
        }
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [router]);

  function handleChange(setter: (value: string) => void) {
    return (event: ChangeEvent<HTMLInputElement>) => {
      setter(event.target.value);

      if (status === "error") {
        setStatus("idle");
        setFeedback("");
      }
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) return;

    const input = {
      email: email.trim(),
      password,
    };

    if (!input.email || !input.password) {
      setStatus("error");
      setFeedback("Completá tu correo y contraseña para ingresar.");
      return;
    }

    setStatus("submitting");
    setFeedback("");

    try {
      await login(input);
      router.replace("/admin");
    } catch (error) {
      setStatus("error");
      setFeedback(
        error instanceof ApiError && error.status === 401
          ? "Correo o contraseña incorrectos."
          : "No pudimos iniciar sesión. Intentá de nuevo en unos minutos.",
      );
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-5">
      <div>
        <label
          htmlFor="login-email"
          className="text-sm font-medium text-foreground"
        >
          Correo electrónico
        </label>
        <input
          id="login-email"
          name="email"
          type="email"
          required
          maxLength={254}
          autoComplete="email"
          placeholder="tu@correo.com"
          value={email}
          onChange={handleChange(setEmail)}
          disabled={isSubmitting}
          className={fieldClassName}
        />
      </div>

      <div>
        <label
          htmlFor="login-password"
          className="text-sm font-medium text-foreground"
        >
          Contraseña
        </label>
        <input
          id="login-password"
          name="password"
          type="password"
          required
          maxLength={200}
          autoComplete="current-password"
          placeholder="Tu contraseña"
          value={password}
          onChange={handleChange(setPassword)}
          disabled={isSubmitting}
          className={fieldClassName}
        />
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="inline-flex items-center justify-center rounded-full bg-brand-blue px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? "Ingresando..." : "Ingresar"}
      </button>

      <p
        role={status === "error" ? "alert" : "status"}
        aria-live="polite"
        className={`min-h-5 text-sm ${
          status === "error" ? "text-red-600" : "text-accent"
        }`}
      >
        {feedback}
      </p>
    </form>
  );
}
