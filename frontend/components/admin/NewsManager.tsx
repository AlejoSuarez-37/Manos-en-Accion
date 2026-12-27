"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiError } from "@/lib/api";
import {
  NEWS_CATEGORIES,
  deleteNews,
  getNews,
  getNewsById,
  type NewsCategory,
  type PublicNews,
  type PublicNewsListItem,
} from "@/lib/news";
import NewsEditor from "./NewsEditor";

const PAGE_SIZE = 20;

const dateFormatter = new Intl.DateTimeFormat("es-AR", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

type LoadStatus = "loading" | "ready" | "error";
type Feedback = { kind: "success" | "error"; message: string } | null;

export default function NewsManager() {
  const router = useRouter();
  const [items, setItems] = useState<PublicNewsListItem[]>([]);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [page, setPage] = useState(1);
  const [category, setCategory] = useState<NewsCategory | "">("");
  const [totalPages, setTotalPages] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const [editing, setEditing] = useState<PublicNews | null>(null);
  const [draftKey, setDraftKey] = useState(0);
  const [loadingEditId, setLoadingEditId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);

  useEffect(() => {
    let cancelled = false;

    getNews({ page, limit: PAGE_SIZE, category: category || undefined })
      .then((data) => {
        if (cancelled) return;
        setItems(data.items);
        setTotalPages(Math.max(1, data.totalPages));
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
  }, [page, category, attempt, reloadKey, router]);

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
    setEditing(null);
    setDraftKey((current) => current + 1);
    setConfirmDeleteId(null);
    setFeedback(null);
  }

  async function handleEdit(id: string) {
    if (loadingEditId) return;

    setLoadingEditId(id);
    setFeedback(null);
    setConfirmDeleteId(null);

    try {
      const full = await getNewsById(id);
      setEditing(full);
    } catch (error) {
      if (!handleAuthError(error)) {
        setFeedback({
          kind: "error",
          message:
            error instanceof ApiError && error.status === 404
              ? "La noticia ya no existe. Recargá el listado."
              : "No pudimos cargar la noticia para editar.",
        });
      }
    } finally {
      setLoadingEditId(null);
    }
  }

  async function handleDelete(id: string) {
    if (deletingId) return;

    setDeletingId(id);
    setFeedback(null);

    try {
      await deleteNews(id);
      setConfirmDeleteId(null);
      if (editing?.id === id) {
        setEditing(null);
      }
      setFeedback({
        kind: "success",
        message: "Noticia eliminada correctamente.",
      });

      if (items.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        reload();
      }
    } catch (error) {
      if (!handleAuthError(error)) {
        setFeedback({
          kind: "error",
          message: "No pudimos eliminar la noticia. Intentá de nuevo.",
        });
      }
    } finally {
      setDeletingId(null);
    }
  }

  function handleSaved(saved: PublicNews) {
    if (editing) {
      setEditing(saved);
    }
    reload();
  }

  const busy = Boolean(deletingId);

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-10 lg:px-8">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-blue">
          Panel
        </p>
        <h1 className="mt-1 font-serif text-3xl text-foreground">Noticias</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Creá y editá las noticias que se muestran en la landing y en el
          listado público.
        </p>
      </header>

      <div className="mt-8">
        <NewsEditor
          key={editing?.id ?? `draft-${draftKey}`}
          news={editing}
          onSaved={handleSaved}
          onCancelEdit={startNew}
        />
      </div>

      <section className="mt-8 rounded-2xl border border-line bg-white p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-serif text-xl text-foreground">
              Noticias publicadas
            </h2>
            <p className="mt-1 text-sm text-muted">
              Editá o eliminá las noticias existentes. Las más recientes
              aparecen primero.
            </p>
          </div>

          <button
            type="button"
            onClick={startNew}
            className="inline-flex items-center justify-center rounded-full border border-line px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-tint cursor-pointer"
          >
            Nueva noticia
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
          <label
            htmlFor="news-filter-category"
            className="text-sm font-medium text-foreground"
          >
            Filtrar por categoría
          </label>
          <select
            id="news-filter-category"
            value={category}
            onChange={(event) => {
              setCategory(event.target.value as NewsCategory | "");
              setPage(1);
            }}
            className="w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-foreground outline-none focus:border-brand-blue sm:w-64"
          >
            <option value="">Todas las categorías</option>
            {NEWS_CATEGORIES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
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
              No pudimos cargar las noticias.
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

        {status === "ready" && items.length === 0 ? (
          <p className="mt-6 rounded-xl border border-dashed border-line bg-background p-6 text-center text-sm text-muted">
            {category
              ? "No hay noticias en esta categoría."
              : "Todavía no hay noticias publicadas."}
          </p>
        ) : null}

        {status === "ready" && items.length > 0 ? (
          <ul className="mt-6 divide-y divide-line">
            {items.map((item) => {
              const confirming = confirmDeleteId === item.id;
              const deleting = deletingId === item.id;

              return (
                <li
                  key={item.id}
                  className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <div
                      role="img"
                      aria-label={`Imagen de ${item.title}`}
                      className="h-16 w-24 shrink-0 rounded-lg border border-line bg-tint bg-cover bg-center"
                      style={{
                        backgroundImage: `url(${item.imageUrl})`,
                      }}
                    />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-foreground">
                        {item.title}
                      </p>
                      <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                        <span className="rounded-full bg-tint px-2 py-0.5 font-semibold text-brand-blue">
                          {item.category}
                        </span>
                        <span>{formatDate(item.publishedAt)}</span>
                        <span className="text-muted">
                          {item.expiresAt
                            ? `Caduca: ${formatDate(item.expiresAt)}`
                            : "Sin caducidad"}
                        </span>
                      </p>
                    </div>
                  </div>

                  {confirming ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm text-red-700">
                        ¿Eliminar esta noticia?
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        disabled={deleting}
                        className="rounded-full bg-red-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-700 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {deleting ? "Eliminando..." : "Sí, eliminar"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        disabled={deleting}
                        className="rounded-full border border-line px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-tint cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleEdit(item.id)}
                        disabled={busy || Boolean(loadingEditId)}
                        className="rounded-full border border-line px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-tint cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {loadingEditId === item.id ? "Cargando..." : "Editar"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        disabled={busy}
                        className="rounded-full border border-red-600 px-4 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-600 hover:text-white cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Eliminar
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        ) : null}

        {status === "ready" && totalPages > 1 ? (
          <div className="mt-6 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page <= 1}
              className="rounded-full border border-line px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-tint cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
            >
              Anterior
            </button>
            <span className="text-sm text-muted">
              Página {page} de {totalPages}
            </span>
            <button
              type="button"
              onClick={() =>
                setPage((current) => Math.min(totalPages, current + 1))
              }
              disabled={page >= totalPages}
              className="rounded-full border border-line px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-tint cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
            >
              Siguiente
            </button>
          </div>
        ) : null}
      </section>
    </div>
  );
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : dateFormatter.format(date);
}
