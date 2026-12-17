"use client";

import { useRouter } from "next/navigation";
import {
  useEffect,
  useState,
  type FormEvent,
} from "react";
import { ApiError } from "@/lib/api";
import {
  createSocialLink,
  deleteSocialLink,
  getSocialLinks,
  SOCIAL_LINK_ICON_OPTIONS,
  updateSocialLink,
  type PublicSocialLink,
  type SocialLinkIcon,
} from "@/lib/social-links";
import SocialIcon from "@/components/SocialIcon";

const MAX_NAME = 120;
const MAX_URL = 2048;

type Status = "loading" | "ready" | "error";
type Feedback = { kind: "success" | "error"; message: string };

function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function duplicateIconMessage(icon: SocialLinkIcon): string {
  const label =
    SOCIAL_LINK_ICON_OPTIONS.find((option) => option.value === icon)?.label ??
    "ese ícono";
  return `Ya existe una red social con el ícono ${label}. Editá la existente o elegí otro ícono.`;
}

export default function RedesManager() {
  const router = useRouter();
  const [links, setLinks] = useState<PublicSocialLink[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [attempt, setAttempt] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [icon, setIcon] = useState<SocialLinkIcon>("other");
  const [saving, setSaving] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PublicSocialLink | null>(
    null,
  );
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    let cancelled = false;

    getSocialLinks()
      .then((data) => {
        if (cancelled) return;
        setLinks(data);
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

  function resetForm() {
    setEditingId(null);
    setName("");
    setUrl("");
    setIcon("other");
  }

  function startEdit(link: PublicSocialLink) {
    setEditingId(link.id);
    setName(link.name);
    setUrl(link.url);
    setIcon(link.icon);
    setDeleteTarget(null);
    setFeedback(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    setFeedback(null);

    const trimmedName = name.trim();
    const trimmedUrl = url.trim();

    if (!trimmedName) {
      setFeedback({
        kind: "error",
        message: "El nombre es obligatorio.",
      });
      return;
    }
    if (trimmedName.length > MAX_NAME) {
      setFeedback({
        kind: "error",
        message: "El nombre no puede superar los 120 caracteres.",
      });
      return;
    }
    if (!trimmedUrl) {
      setFeedback({
        kind: "error",
        message: "El enlace es obligatorio.",
      });
      return;
    }
    if (trimmedUrl.length > MAX_URL) {
      setFeedback({
        kind: "error",
        message: "El enlace no puede superar los 2048 caracteres.",
      });
      return;
    }
    if (!isValidHttpUrl(trimmedUrl)) {
      setFeedback({
        kind: "error",
        message: "Ingresá una URL válida que empiece con http o https.",
      });
      return;
    }

    setSaving(true);

    try {
      if (editingId) {
        await updateSocialLink(editingId, {
          name: trimmedName,
          url: trimmedUrl,
          icon,
        });
        resetForm();
        setFeedback({
          kind: "success",
          message: "Red social actualizada correctamente.",
        });
      } else {
        await createSocialLink({
          name: trimmedName,
          url: trimmedUrl,
          icon,
        });
        resetForm();
        setFeedback({
          kind: "success",
          message: "Red social agregada correctamente.",
        });
      }

      reload();
    } catch (error) {
      if (!handleAuthError(error)) {
        setFeedback({
          kind: "error",
          message:
            error instanceof ApiError && error.status === 409
              ? duplicateIconMessage(icon)
              : "No pudimos guardar la red social. Intentá de nuevo.",
        });
      }
    } finally {
      setSaving(false);
    }
  }

  function moveBy(id: string, direction: -1 | 1) {
    setLinks((current) => {
      const index = current.findIndex((link) => link.id === id);
      const target = index + direction;

      if (index < 0 || target < 0 || target >= current.length) return current;

      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    setDirty(true);
    setFeedback(null);
  }

  async function handleSaveOrder() {
    if (!dirty || savingOrder) return;

    setSavingOrder(true);
    setFeedback(null);
    const snapshot = links;

    try {
      for (let index = 0; index < snapshot.length; index += 1) {
        const link = snapshot[index];
        const position = index + 1;

        if (link.position !== position) {
          await updateSocialLink(link.id, { position });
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
      await deleteSocialLink(deleteTarget.id);

      if (editingId === deleteTarget.id) {
        resetForm();
      }

      setDeleteTarget(null);
      setDirty(false);
      setFeedback({
        kind: "success",
        message: "Red social eliminada correctamente.",
      });
      reload();
    } catch (error) {
      if (!handleAuthError(error)) {
        setFeedback({
          kind: "error",
          message: "No pudimos eliminar la red social. Intentá de nuevo.",
        });
      }
    } finally {
      setDeletingId(null);
    }
  }

  const busy = saving || savingOrder || Boolean(deletingId);

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-10 lg:px-8">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-blue">
          Panel
        </p>
        <h1 className="mt-1 font-serif text-3xl text-foreground">
          Redes sociales
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Administrá los enlaces a las redes sociales que se muestran en el pie
          de página del sitio.
        </p>
      </header>

      <section className="mt-8 rounded-2xl border border-line bg-white p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-serif text-xl text-foreground">
              {editingId ? "Editar red social" : "Agregar red social"}
            </h2>
            <p className="mt-1 text-sm text-muted">
              Indicá el nombre visible, el enlace completo y el ícono que la
              representa.
            </p>
          </div>

          {editingId ? (
            <button
              type="button"
              onClick={() => {
                resetForm();
                setFeedback(null);
              }}
              disabled={saving}
              className="inline-flex items-center justify-center rounded-full border border-line px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-tint cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
            >
              Cancelar edición
            </button>
          ) : null}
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

        <form
          onSubmit={handleSubmit}
          className="mt-5 grid gap-4 md:grid-cols-2"
        >
          <div>
            <label
              htmlFor="social-link-name"
              className="text-sm font-medium text-foreground"
            >
              Nombre
            </label>
            <input
              id="social-link-name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={MAX_NAME}
              disabled={saving}
              className="mt-2 block w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-foreground outline-none focus:border-brand-blue disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="social-link-url"
              className="text-sm font-medium text-foreground"
            >
              Enlace
            </label>
            <input
              id="social-link-url"
              type="url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              maxLength={MAX_URL}
              placeholder="https://..."
              disabled={saving}
              className="mt-2 block w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-foreground outline-none focus:border-brand-blue disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="social-link-icon"
              className="text-sm font-medium text-foreground"
            >
              Ícono
            </label>
            <select
              id="social-link-icon"
              value={icon}
              onChange={(event) =>
                setIcon(event.target.value as SocialLinkIcon)
              }
              disabled={saving}
              className="mt-2 block w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-foreground outline-none focus:border-brand-blue disabled:cursor-not-allowed disabled:opacity-60"
            >
              {SOCIAL_LINK_ICON_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-background text-brand-blue">
              <SocialIcon icon={icon} className="h-5 w-5" />
            </span>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center rounded-full bg-brand-blue px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving
                ? "Guardando..."
                : editingId
                  ? "Guardar cambios"
                  : "Agregar red"}
            </button>
          </div>
        </form>
      </section>

      <section className="mt-8 rounded-2xl border border-line bg-white p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-serif text-xl text-foreground">
              Redes publicadas
            </h2>
            <p className="mt-1 text-sm text-muted">
              Usá las flechas para ordenar las redes y guardá los cambios con
              “Guardar orden”.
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

        {deleteTarget ? (
          <div className="mt-4 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-red-700">
              ¿Eliminar la red social “{deleteTarget.name}”?
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleDelete}
                disabled={Boolean(deletingId)}
                className="rounded-full bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
              >
                {deletingId ? "Eliminando..." : "Sí, eliminar"}
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={Boolean(deletingId)}
                className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-tint cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
              >
                Cancelar
              </button>
            </div>
          </div>
        ) : null}

        {status === "loading" ? (
          <div className="mt-6 flex flex-col gap-3">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="h-20 animate-pulse rounded-xl bg-tint"
              />
            ))}
          </div>
        ) : null}

        {status === "error" ? (
          <div className="mt-6 rounded-xl border border-line bg-background p-6 text-center">
            <p role="alert" className="text-sm text-red-600">
              No pudimos cargar las redes sociales.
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

        {status === "ready" && links.length === 0 ? (
          <p className="mt-6 rounded-xl border border-dashed border-line bg-background p-6 text-center text-sm text-muted">
            Todavía no hay redes sociales cargadas.
          </p>
        ) : null}

        {status === "ready" && links.length > 0 ? (
          <ul className="mt-6 flex flex-col gap-3">
            {links.map((link, index) => (
              <li
                key={link.id}
                className="flex flex-col gap-4 rounded-xl border border-line bg-background p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-white text-brand-blue">
                    <SocialIcon icon={link.icon} className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground">
                      {link.name}
                    </p>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 block break-all text-xs text-muted underline-offset-2 hover:underline"
                    >
                      {link.url}
                    </a>
                    <p className="mt-1 text-xs text-muted">
                      Posición {index + 1}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => moveBy(link.id, -1)}
                    disabled={index === 0 || busy}
                    aria-label={`Mover ${link.name} a la izquierda`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line text-sm font-semibold text-foreground transition-colors hover:bg-tint cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    onClick={() => moveBy(link.id, 1)}
                    disabled={index === links.length - 1 || busy}
                    aria-label={`Mover ${link.name} a la derecha`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line text-sm font-semibold text-foreground transition-colors hover:bg-tint cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    →
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(link)}
                    disabled={busy}
                    aria-label={`Editar ${link.name}`}
                    className="inline-flex items-center justify-center rounded-full border border-line px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-tint cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteTarget(link);
                      setFeedback(null);
                    }}
                    disabled={busy}
                    aria-label={`Eliminar ${link.name}`}
                    className="inline-flex items-center justify-center rounded-full border border-red-600 px-4 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-600 hover:text-white cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Eliminar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  );
}
