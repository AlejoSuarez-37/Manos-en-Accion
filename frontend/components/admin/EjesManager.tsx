"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiError } from "@/lib/api";
import {
  deleteFocusArea,
  deleteWorkshop,
  getFocusAreas,
  updateFocusArea,
  updateWorkshop,
  type PublicFocusArea,
  type PublicWorkshop,
} from "@/lib/focus-areas";
import EjesEditor from "./EjesEditor";

type LoadStatus = "loading" | "ready" | "error";
type Feedback = { kind: "success" | "error"; message: string } | null;
type DeleteTarget =
  | { type: "area"; id: string }
  | { type: "workshop"; id: string }
  | null;

export default function EjesManager() {
  const router = useRouter();
  const [areas, setAreas] = useState<PublicFocusArea[]>([]);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [attempt, setAttempt] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const [editingFocusArea, setEditingFocusArea] =
    useState<PublicFocusArea | null>(null);
  const [editingWorkshop, setEditingWorkshop] =
    useState<PublicWorkshop | null>(null);
  const [draftKey, setDraftKey] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);

  useEffect(() => {
    let cancelled = false;

    getFocusAreas()
      .then((data) => {
        if (cancelled) return;
        setAreas(data);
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
  }, [attempt, reloadKey, router]);

  function reload() {
    setReloadKey((current) => current + 1);
  }

  function handleAuthError(error: unknown): boolean {
    if (error instanceof ApiError && error.status === 401) {
      router.replace("/login");
      return true;
    }
    return false;
  }

  function startNew() {
    setEditingFocusArea(null);
    setEditingWorkshop(null);
    setDraftKey((current) => current + 1);
    setDeleteTarget(null);
    setFeedback(null);
  }

  function handleEditArea(area: PublicFocusArea) {
    setEditingFocusArea(area);
    setEditingWorkshop(null);
    setDeleteTarget(null);
    setFeedback(null);
  }

  function handleEditWorkshop(workshop: PublicWorkshop) {
    setEditingWorkshop(workshop);
    setEditingFocusArea(null);
    setDeleteTarget(null);
    setFeedback(null);
  }

  function handleSaved() {
    reload();
  }

  function moveArea(id: string, direction: -1 | 1) {
    setAreas((current) => {
      const index = current.findIndex((area) => area.id === id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.length) return current;

      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    setDirty(true);
  }

  function moveWorkshop(
    areaId: string,
    workshopId: string,
    direction: -1 | 1,
  ) {
    setAreas((current) =>
      current.map((area) => {
        if (area.id !== areaId) return area;

        const index = area.workshops.findIndex(
          (workshop) => workshop.id === workshopId,
        );
        const target = index + direction;
        if (index < 0 || target < 0 || target >= area.workshops.length) {
          return area;
        }

        const workshops = [...area.workshops];
        [workshops[index], workshops[target]] = [
          workshops[target],
          workshops[index],
        ];
        return { ...area, workshops };
      }),
    );
    setDirty(true);
  }

  async function handleSaveOrder() {
    if (!dirty || savingOrder) return;

    setSavingOrder(true);
    setFeedback(null);
    const snapshot = areas;

    try {
      for (let areaIndex = 0; areaIndex < snapshot.length; areaIndex += 1) {
        const area = snapshot[areaIndex];
        const areaPosition = areaIndex + 1;

        if (area.position !== areaPosition) {
          await updateFocusArea(area.id, { position: areaPosition });
        }

        for (
          let workshopIndex = 0;
          workshopIndex < area.workshops.length;
          workshopIndex += 1
        ) {
          const workshop = area.workshops[workshopIndex];
          const workshopPosition = workshopIndex + 1;

          if (workshop.position !== workshopPosition) {
            await updateWorkshop(workshop.id, {
              position: workshopPosition,
            });
          }
        }
      }

      setDirty(false);
      setFeedback({
        kind: "success",
        message: "Orden guardado correctamente.",
      });
      reload();
    } catch (error) {
      if (!handleAuthError(error)) {
        setFeedback({
          kind: "error",
          message:
            "No pudimos guardar el orden. Recargamos la lista para reintentar.",
        });
      }
      setDirty(false);
      reload();
    } finally {
      setSavingOrder(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget || deletingId) return;

    setDeletingId(deleteTarget.id);
    setFeedback(null);

    try {
      if (deleteTarget.type === "area") {
        await deleteFocusArea(deleteTarget.id);
        if (editingFocusArea?.id === deleteTarget.id) {
          setEditingFocusArea(null);
        }
        setFeedback({
          kind: "success",
          message: "Eje de acción eliminado correctamente.",
        });
      } else {
        await deleteWorkshop(deleteTarget.id);
        if (editingWorkshop?.id === deleteTarget.id) {
          setEditingWorkshop(null);
        }
        setFeedback({
          kind: "success",
          message: "Programa eliminado correctamente.",
        });
      }

      setDeleteTarget(null);
      reload();
    } catch (error) {
      if (!handleAuthError(error)) {
        setFeedback({
          kind: "error",
          message:
            error instanceof ApiError && error.status === 409
              ? "No se puede eliminar el eje porque tiene programas asociados."
              : "No pudimos eliminar. Intentá de nuevo.",
        });
      }
    } finally {
      setDeletingId(null);
    }
  }

  const busy = savingOrder || Boolean(deletingId);

  return (
    <div className="mx-auto w-full max-w-[90rem] px-5 py-10 lg:px-8">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-blue">
          Panel
        </p>
        <h1 className="mt-1 font-serif text-3xl text-foreground">
          Ejes de Acción
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Cargá los ejes de acción y sus programas, editá su contenido y definí
          el orden en que se muestran en la landing.
        </p>
      </header>

      <div className="mt-8">
        <EjesEditor
          key={
            editingFocusArea?.id ??
            editingWorkshop?.id ??
            `draft-${draftKey}`
          }
          areas={areas}
          focusArea={editingFocusArea}
          workshop={editingWorkshop}
          onSaved={handleSaved}
          onCancelEdit={startNew}
        />
      </div>

      <section className="mt-8 rounded-2xl border border-line bg-white p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-serif text-xl text-foreground">
              Ejes y programas publicados
            </h2>
            <p className="mt-1 text-sm text-muted">
              Editá el contenido o usá las flechas para ordenar los ejes y sus
              programas. Los cambios de orden se guardan al presionar “Guardar
              orden”.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSaveOrder}
            disabled={!dirty || savingOrder}
            className="inline-flex items-center justify-center rounded-full bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
          >
            {savingOrder ? "Guardando..." : "Guardar orden"}
          </button>
        </div>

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

        {status === "loading" ? (
          <div className="mt-6 space-y-3">
            {[0, 1].map((item) => (
              <div
                key={item}
                className="h-28 animate-pulse rounded-xl bg-tint"
              />
            ))}
          </div>
        ) : null}

        {status === "error" ? (
          <div className="mt-6 rounded-xl border border-line bg-background p-6 text-center">
            <p role="alert" className="text-sm text-red-600">
              No pudimos cargar los ejes de acción.
            </p>
            <button
              type="button"
              onClick={() => {
                setStatus("loading");
                setAttempt((current) => current + 1);
              }}
              className="mt-4 inline-flex items-center justify-center cursor-pointer rounded-full bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark"
            >
              Reintentar
            </button>
          </div>
        ) : null}

        {status === "ready" && areas.length === 0 ? (
          <p className="mt-6 rounded-xl border border-dashed border-line bg-background p-6 text-center text-sm text-muted">
            Todavía no hay ejes de acción cargados.
          </p>
        ) : null}

        {status === "ready" && areas.length > 0 ? (
          <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {areas.map((area, areaIndex) => (
              <li
                key={area.id}
                className="flex flex-col rounded-xl border border-line bg-background p-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    role="img"
                    aria-label={`Imagen del eje ${area.name}`}
                    className="h-14 w-14 shrink-0 rounded-lg border border-line bg-tint bg-cover bg-center"
                    style={{ backgroundImage: `url(${area.imageUrl})` }}
                  />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-foreground">
                      {area.name}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {area.workshops.length === 1
                        ? "1 programa"
                        : `${area.workshops.length} programas`}
                    </p>
                  </div>
                </div>

                {deleteTarget?.type === "area" &&
                deleteTarget.id === area.id ? (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="text-sm text-red-700">
                      ¿Eliminar este eje?
                    </span>
                    <button
                      type="button"
                      onClick={handleDelete}
                      disabled={busy}
                      className="rounded-full bg-red-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-700 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {deletingId === area.id ? "Eliminando..." : "Sí, eliminar"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(null)}
                      disabled={busy}
                      className="rounded-full border border-line px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-tint cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveArea(area.id, -1)}
                        disabled={areaIndex === 0 || busy}
                        aria-label={`Mover ejes: mover ${area.name} a la izquierda`}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-foreground transition-colors hover:border-brand-blue hover:text-brand-blue cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <ArrowLeftIcon className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveArea(area.id, 1)}
                        disabled={areaIndex === areas.length - 1 || busy}
                        aria-label={`Mover ejes: mover ${area.name} a la derecha`}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-foreground transition-colors hover:border-brand-blue hover:text-brand-blue cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <ArrowRightIcon className="h-4 w-4" />
                      </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleEditArea(area)}
                          disabled={busy}
                          className="rounded-full border border-line px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-tint cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          Editar eje
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget({ type: "area", id: area.id })
                          }
                          disabled={busy}
                          className="rounded-full border border-red-600 px-4 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-600 hover:text-white cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          Eliminar eje
                        </button>
                      </div>
                    </div>
                )}

                {area.workshops.length > 0 ? (
                  <ul className="mt-4 space-y-2 border-t border-line pt-4">
                    {area.workshops.map((workshop, workshopIndex) => (
                      <li
                        key={workshop.id}
                        className="flex flex-col gap-2 rounded-lg bg-white p-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {workshop.title}
                          </p>
                          <p className="mt-1 text-xs text-muted">
                            {workshop.pdfName
                              ? `PDF: ${workshop.pdfName}`
                              : "Sin PDF"}
                          </p>
                        </div>

                        {deleteTarget?.type === "workshop" &&
                        deleteTarget.id === workshop.id ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm text-red-700">
                              ¿Eliminar este programa?
                            </span>
                            <button
                              type="button"
                              onClick={handleDelete}
                              disabled={busy}
                              className="rounded-full bg-red-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-700 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              {deletingId === workshop.id
                                ? "Eliminando..."
                                : "Sí, eliminar"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(null)}
                              disabled={busy}
                              className="rounded-full border border-line px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-tint cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2">
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  moveWorkshop(area.id, workshop.id, -1)
                                }
                                disabled={workshopIndex === 0 || busy}
                                aria-label={`Mover programas de ${area.name}: subir ${workshop.title}`}
                                className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-foreground transition-colors hover:border-brand-blue hover:text-brand-blue cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <ArrowUpIcon className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  moveWorkshop(area.id, workshop.id, 1)
                                }
                                disabled={
                                  workshopIndex === area.workshops.length - 1 ||
                                  busy
                                }
                                aria-label={`Mover programas de ${area.name}: bajar ${workshop.title}`}
                                className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-foreground transition-colors hover:border-brand-blue hover:text-brand-blue cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <ArrowDownIcon className="h-4 w-4" />
                              </button>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleEditWorkshop(workshop)}
                                disabled={busy}
                                className="rounded-full border border-line px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-tint cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                Editar
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteTarget({
                                    type: "workshop",
                                    id: workshop.id,
                                  })
                                }
                                disabled={busy}
                                className="rounded-full border border-red-600 px-4 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-600 hover:text-white cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                Eliminar
                              </button>
                            </div>
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 border-t border-line pt-4 text-xs text-muted">
                    Todavía no hay programas en este eje.
                  </p>
                )}
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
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

function ArrowUpIcon({ className }: { className?: string }) {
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
      <path d="M12 19V5M6 11l6-6 6 6" />
    </svg>
  );
}

function ArrowDownIcon({ className }: { className?: string }) {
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
      <path d="M12 5v14M6 13l6 6 6-6" />
    </svg>
  );
}
