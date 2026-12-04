"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { ApiError } from "@/lib/api";
import { changePassword } from "@/lib/auth";

type Status = "idle" | "submitting" | "success" | "error";

const fieldClassName =
  "mt-2 w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted/70 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/15 disabled:cursor-not-allowed disabled:opacity-60";

export default function AccountManager() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [feedback, setFeedback] = useState("");

  const isSubmitting = status === "submitting";

  function handleChange(setter: (value: string) => void) {
    return (event: ChangeEvent<HTMLInputElement>) => {
      setter(event.target.value);

      if (status === "error" || status === "success") {
        setStatus("idle");
        setFeedback("");
      }
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) return;

    if (!currentPassword) {
      setStatus("error");
      setFeedback("Ingresá tu contraseña actual.");
      return;
    }

    if (newPassword.length < 12) {
      setStatus("error");
      setFeedback("La nueva contraseña debe tener al menos 12 caracteres.");
      return;
    }

    if (newPassword.length > 128) {
      setStatus("error");
      setFeedback("La nueva contraseña no puede superar los 128 caracteres.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setStatus("error");
      setFeedback("Las contraseñas nuevas no coinciden.");
      return;
    }

    setStatus("submitting");
    setFeedback("");

    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setStatus("success");
      setFeedback(
        "Contraseña actualizada correctamente. Se cerraron las demás sesiones.",
      );
    } catch (error) {
      setStatus("error");
      setFeedback(
        error instanceof ApiError && error.status === 401
          ? "La contraseña actual no es correcta."
          : error instanceof ApiError && error.status === 400
            ? "Revisá los datos ingresados e intentá de nuevo."
            : "No pudimos actualizar la contraseña. Intentá de nuevo en unos minutos.",
      );
    }
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-5 py-10 lg:px-8">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-blue">
          Panel
        </p>
        <h1 className="mt-1 font-serif text-3xl text-foreground">Cuenta</h1>
        <p className="mt-2 max-w-xl text-sm text-muted">
          Actualizá la contraseña con la que ingresás al panel. Al guardarla se
          cerrarán las demás sesiones abiertas.
        </p>
      </header>

      <section className="mt-8 rounded-2xl border border-line bg-white p-6">
        <h2 className="font-serif text-xl text-foreground">Cambiar contraseña</h2>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-5">
          <div>
            <label
              htmlFor="account-current-password"
              className="text-sm font-medium text-foreground"
            >
              Contraseña actual
            </label>
            <input
              id="account-current-password"
              name="currentPassword"
              type="password"
              required
              maxLength={4096}
              autoComplete="current-password"
              value={currentPassword}
              onChange={handleChange(setCurrentPassword)}
              disabled={isSubmitting}
              className={fieldClassName}
            />
          </div>

          <div>
            <label
              htmlFor="account-new-password"
              className="text-sm font-medium text-foreground"
            >
              Nueva contraseña
            </label>
            <input
              id="account-new-password"
              name="newPassword"
              type="password"
              required
              minLength={12}
              maxLength={128}
              autoComplete="new-password"
              value={newPassword}
              onChange={handleChange(setNewPassword)}
              disabled={isSubmitting}
              className={fieldClassName}
            />
            <p className="mt-2 text-xs text-muted">
              Entre 12 y 128 caracteres.
            </p>
          </div>

          <div>
            <label
              htmlFor="account-confirm-password"
              className="text-sm font-medium text-foreground"
            >
              Repetir nueva contraseña
            </label>
            <input
              id="account-confirm-password"
              name="confirmPassword"
              type="password"
              required
              minLength={12}
              maxLength={128}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={handleChange(setConfirmPassword)}
              disabled={isSubmitting}
              className={fieldClassName}
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex cursor-pointer items-center justify-center rounded-full bg-brand-blue px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "Guardando..." : "Guardar contraseña"}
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
            {feedback}
          </p>
        </form>
      </section>
    </div>
  );
}
