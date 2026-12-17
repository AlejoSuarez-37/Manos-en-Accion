"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ApiError } from "@/lib/api";
import {
  createMissionVision,
  deleteMissionVision,
  getMissionVision,
  updateMissionVision,
  type MissionVisionInput,
  type PublicMissionVision,
} from "@/lib/mission-vision";

const MAX_LENGTH = 4000;

type LoadStatus = "loading" | "ready" | "error";
type Feedback = { kind: "success" | "error"; message: string } | null;

const fieldClassName =
  "mt-2 w-full rounded-xl border border-line bg-white px-4 py-3 text-sm leading-relaxed text-foreground outline-none transition-colors placeholder:text-muted/70 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/15 disabled:cursor-not-allowed disabled:opacity-60";

const buttonClassName =
  "inline-flex cursor-pointer items-center justify-center rounded-full bg-brand-blue px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark disabled:cursor-not-allowed disabled:opacity-60";

export default function QuienesSomosManager() {
  const router = useRouter();
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [attempt, setAttempt] = useState(0);
  const [exists, setExists] = useState(false);
  const [whoWeAre, setWhoWeAre] = useState("");
  const [mission, setMission] = useState("");
  const [vision, setVision] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);

  useEffect(() => {
    let cancelled = false;

    getMissionVision()
      .then((data) => {
        if (cancelled) return;
        applyLoaded(data);
        setStatus("ready");
      })
      .catch((error) => {
        if (cancelled) return;
        if (error instanceof ApiError && error.status === 401) {
          router.replace("/login");
          return;
        }
        setStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, [attempt, router]);

  function applyLoaded(data: PublicMissionVision) {
    setWhoWeAre(data.whoWeAre ?? "");
    setMission(data.mission ?? "");
    setVision(data.vision ?? "");
    setExists(Boolean(data.whoWeAre || data.mission || data.vision));
  }

  function handleFieldChange(setter: (value: string) => void, value: string) {
    setter(value);
    if (feedback) setFeedback(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || deleting) return;

    const payload: MissionVisionInput = {
      whoWeAre: whoWeAre.trim(),
      mission: mission.trim(),
      vision: vision.trim(),
    };

    if (!payload.whoWeAre || !payload.mission || !payload.vision) {
      setFeedback({
        kind: "error",
        message: "Completá los tres textos institucionales.",
      });
      return;
    }

    if (
      payload.whoWeAre.length > MAX_LENGTH ||
      payload.mission.length > MAX_LENGTH ||
      payload.vision.length > MAX_LENGTH
    ) {
      setFeedback({
        kind: "error",
        message: "Cada texto puede tener hasta 4000 caracteres.",
      });
      return;
    }

    setSaving(true);
    setFeedback(null);

    try {
      const saved = exists
        ? await updateMissionVision(payload)
        : await createMissionVision(payload);

      applyLoaded(saved);
      setConfirmDelete(false);
      setFeedback({
        kind: "success",
        message: exists
          ? "Información institucional actualizada correctamente."
          : "Información institucional creada correctamente.",
      });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        router.replace("/login");
        return;
      }

      setFeedback({
        kind: "error",
        message:
          error instanceof ApiError && error.status === 400
            ? "Revisá los textos ingresados e intentá de nuevo."
            : error instanceof ApiError && error.status === 409
              ? "La información institucional ya existe. Recargá la página."
              : "No pudimos guardar la información institucional. Intentá de nuevo.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!exists || deleting) return;

    setDeleting(true);
    setFeedback(null);

    try {
      await deleteMissionVision();
      setWhoWeAre("");
      setMission("");
      setVision("");
      setExists(false);
      setConfirmDelete(false);
      setFeedback({
        kind: "success",
        message: "Información institucional eliminada correctamente.",
      });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        router.replace("/login");
        return;
      }

      setFeedback({
        kind: "error",
        message:
          "No pudimos eliminar la información institucional. Intentá de nuevo.",
      });
    } finally {
      setDeleting(false);
    }
  }

  const busy = saving || deleting;

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-10 lg:px-8">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-blue">
          Panel
        </p>
        <h1 className="mt-1 font-serif text-3xl text-foreground">
          Quiénes somos
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Editá los textos institucionales que se muestran en la sección
          “¿Quiénes somos?” de la página principal, arriba del carrusel de
          integrantes.
        </p>
      </header>

      {status === "loading" ? (
        <section className="mt-8 rounded-2xl border border-line bg-white p-6">
          <div className="h-6 w-56 animate-pulse rounded bg-foreground/10" />
          <div className="mt-6 space-y-6">
            {[0, 1, 2].map((index) => (
              <div key={index}>
                <div className="h-4 w-32 animate-pulse rounded bg-foreground/10" />
                <div className="mt-3 h-24 w-full animate-pulse rounded-xl bg-tint" />
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {status === "error" ? (
        <section className="mt-8 rounded-2xl border border-line bg-white p-6 text-center">
          <p role="alert" className="text-sm text-red-600">
            No pudimos cargar la información institucional.
          </p>
          <button
            type="button"
            onClick={() => {
              setStatus("loading");
              setAttempt((current) => current + 1);
            }}
            className="mt-4 inline-flex cursor-pointer items-center justify-center rounded-full bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark"
          >
            Reintentar
          </button>
        </section>
      ) : null}

      {status === "ready" ? (
        <section className="mt-8 rounded-2xl border border-line bg-white p-6">
          <h2 className="font-serif text-xl text-foreground">
            {exists
              ? "Editar información institucional"
              : "Crear información institucional"}
          </h2>
          <p className="mt-2 text-sm text-muted">
            Estos tres textos se muestran en la landing antes del equipo. Cada
            uno admite hasta 4000 caracteres.
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-5">
            <div>
              <label
                htmlFor="mission-vision-who-we-are"
                className="text-sm font-medium text-foreground"
              >
                Quiénes somos
              </label>
              <textarea
                id="mission-vision-who-we-are"
                name="whoWeAre"
                rows={5}
                maxLength={MAX_LENGTH}
                value={whoWeAre}
                onChange={(event) =>
                  handleFieldChange(setWhoWeAre, event.target.value)
                }
                disabled={busy}
                className={fieldClassName}
              />
            </div>

            <div>
              <label
                htmlFor="mission-vision-mission"
                className="text-sm font-medium text-foreground"
              >
                Nuestra misión
              </label>
              <textarea
                id="mission-vision-mission"
                name="mission"
                rows={5}
                maxLength={MAX_LENGTH}
                value={mission}
                onChange={(event) =>
                  handleFieldChange(setMission, event.target.value)
                }
                disabled={busy}
                className={fieldClassName}
              />
            </div>

            <div>
              <label
                htmlFor="mission-vision-vision"
                className="text-sm font-medium text-foreground"
              >
                Nuestra visión
              </label>
              <textarea
                id="mission-vision-vision"
                name="vision"
                rows={5}
                maxLength={MAX_LENGTH}
                value={vision}
                onChange={(event) =>
                  handleFieldChange(setVision, event.target.value)
                }
                disabled={busy}
                className={fieldClassName}
              />
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="submit"
                disabled={busy}
                className={buttonClassName}
              >
                {saving
                  ? "Guardando..."
                  : exists
                    ? "Guardar cambios"
                    : "Crear información"}
              </button>

              {exists ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  disabled={busy}
                  className="inline-flex cursor-pointer items-center justify-center rounded-full border border-red-600 px-5 py-3 text-sm font-semibold text-red-600 transition-colors hover:bg-red-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Eliminar información
                </button>
              ) : null}
            </div>
          </form>

          {confirmDelete && exists ? (
            <div
              role="alert"
              className="mt-4 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <p className="text-sm text-red-700">
                ¿Eliminar la información institucional? Los textos dejarán de
                mostrarse en la página principal.
              </p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="cursor-pointer rounded-full bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {deleting ? "Eliminando..." : "Sí, eliminar"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  disabled={deleting}
                  className="cursor-pointer rounded-full border border-line px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-tint disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Cancelar
                </button>
              </div>
            </div>
          ) : null}

          {feedback ? (
            <p
              role={feedback.kind === "error" ? "alert" : "status"}
              className={`mt-4 rounded-xl px-4 py-3 text-sm ${
                feedback.kind === "error"
                  ? "bg-red-50 text-red-700"
                  : "bg-tint text-foreground"
              }`}
            >
              {feedback.message}
            </p>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
