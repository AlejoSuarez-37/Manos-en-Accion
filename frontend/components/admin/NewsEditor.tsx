"use client";

import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { ApiError } from "@/lib/api";
import {
  NEWS_CATEGORIES,
  NEWS_TTLS,
  NEWS_TTL_LABELS,
  computeNewsExpiresAt,
  createNews,
  formatNewsDate,
  newsExcerpt,
  updateNews,
  type NewsCategory,
  type NewsInput,
  type NewsTtl,
  type PublicNews,
  type PublicNewsListItem,
} from "@/lib/news";
import NewsCard from "@/components/news/NewsCard";
import NewsListItem from "@/components/news/NewsListItem";
import RichTextEditor from "./RichTextEditor";

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_BODY_LENGTH = 50_000;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

type Feedback = { kind: "success" | "error"; message: string } | null;

interface NewsEditorProps {
  news?: PublicNews | null;
  onSaved: (news: PublicNews) => void;
  onCancelEdit: () => void;
}

export default function NewsEditor({
  news,
  onSaved,
  onCancelEdit,
}: NewsEditorProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef("");
  const [title, setTitle] = useState(news?.title ?? "");
  const [subtitle, setSubtitle] = useState(news?.subtitle ?? "");
  const [category, setCategory] = useState<NewsCategory>(
    news?.category ?? "Eventos",
  );
  const [ttl, setTtl] = useState<NewsTtl>(news?.ttl ?? "6_months");
  const [bodyHtml, setBodyHtml] = useState(news?.bodyHtml ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  function updatePreview(selected: File | null) {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = "";
    }

    if (!selected) {
      setPreviewUrl("");
      return;
    }

    const url = URL.createObjectURL(selected);
    previewUrlRef.current = url;
    setPreviewUrl(url);
  }

  function clearFile() {
    setFile(null);
    updatePreview(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null;
    setFeedback(null);

    if (!selected) {
      clearFile();
      return;
    }

    if (!ALLOWED_TYPES.includes(selected.type)) {
      setFeedback({
        kind: "error",
        message: "La imagen debe ser JPG, PNG o WebP.",
      });
      event.target.value = "";
      clearFile();
      return;
    }

    if (selected.size > MAX_BYTES) {
      setFeedback({
        kind: "error",
        message: "La imagen no puede superar los 5 MiB.",
      });
      event.target.value = "";
      clearFile();
      return;
    }

    setFile(selected);
    updatePreview(selected);
  }

  function handleAuthError(error: unknown): boolean {
    if (error instanceof ApiError && error.status === 401) {
      router.replace("/login");
      return true;
    }
    return false;
  }

  function validate(): string | null {
    const trimmedTitle = title.trim();
    const trimmedSubtitle = subtitle.trim();

    if (!trimmedTitle) return "El título es obligatorio.";
    if (trimmedTitle.length > 200) {
      return "El título no puede superar los 200 caracteres.";
    }
    if (trimmedSubtitle.length > 300) {
      return "El subtítulo no puede superar los 300 caracteres.";
    }
    if (!newsExcerpt(bodyHtml, 1)) {
      return "El cuerpo de la noticia es obligatorio.";
    }
    if (bodyHtml.length > MAX_BODY_LENGTH) {
      return "El cuerpo no puede superar los 50.000 caracteres.";
    }
    if (!news && !file) {
      return "La imagen de la noticia es obligatoria.";
    }

    return null;
  }

  function resetForm() {
    setTitle("");
    setSubtitle("");
    setCategory("Eventos");
    setTtl("6_months");
    setBodyHtml("");
    clearFile();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    setFeedback(null);
    const validationError = validate();

    if (validationError) {
      setFeedback({ kind: "error", message: validationError });
      return;
    }

    const input: NewsInput = {
      title: title.trim(),
      subtitle: subtitle.trim() || null,
      bodyHtml,
      category,
      ttl,
    };

    setSaving(true);

    try {
      if (news) {
        const updated = await updateNews(news.id, input, file);
        setTitle(updated.title);
        setSubtitle(updated.subtitle ?? "");
        setCategory(updated.category);
        setBodyHtml(updated.bodyHtml);
        clearFile();
        setFeedback({
          kind: "success",
          message: "Noticia actualizada correctamente.",
        });
        onSaved(updated);
      } else {
        const created = await createNews(input, file as File);
        resetForm();
        setFeedback({
          kind: "success",
          message: "Noticia creada correctamente.",
        });
        onSaved(created);
      }
    } catch (error) {
      if (!handleAuthError(error)) {
        setFeedback({
          kind: "error",
          message: messageForError(error),
        });
      }
    } finally {
      setSaving(false);
    }
  }

  const imageUrl = previewUrl || news?.imageUrl || "";
  const ttlChanged = Boolean(news) && news!.ttl !== ttl;
  const expiryDate =
    ttl === "indefinite"
      ? null
      : ttlChanged || !news
        ? computeNewsExpiresAt(ttl)
        : news?.expiresAt
          ? new Date(news.expiresAt)
          : null;
  const expiryLabel =
    expiryDate === null
      ? "No caduca automáticamente"
      : `Caduca el ${formatNewsDate(expiryDate.toISOString())}`;
  const previewItem: PublicNewsListItem = {
    id: news?.id ?? "preview",
    title: title.trim() || "Título de la noticia",
    subtitle: subtitle.trim() || null,
    excerpt: newsExcerpt(bodyHtml),
    publishedAt: news?.publishedAt ?? new Date().toISOString(),
    category,
    authorId: news?.authorId ?? null,
    imageUrl,
    expiresAt: expiryDate ? expiryDate.toISOString() : null,
  };

  return (
    <section
      aria-labelledby="news-editor-heading"
      className="rounded-2xl border border-line bg-white p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="news-editor-heading"
            className="font-serif text-xl text-foreground"
          >
            {news ? "Editar noticia" : "Nueva noticia"}
          </h2>
          <p className="mt-1 text-sm text-muted">
            Completá los datos y revisá cómo se verá en la landing y en el
            listado público antes de guardar.
          </p>
        </div>

        {news ? (
          <button
            type="button"
            onClick={onCancelEdit}
            disabled={saving}
            className="inline-flex items-center justify-center rounded-full border border-line px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-tint cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancelar edición
          </button>
        ) : null}
      </div>

      <form onSubmit={handleSubmit} className="mt-6">
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-line bg-background p-5">
            <h3 className="font-serif text-lg text-foreground">Imagen</h3>
            <p className="mt-1 text-sm text-muted">
              Recomendado 1200×630. Formatos JPG, PNG o WebP hasta 5 MiB.
            </p>

            <label
              htmlFor="news-image"
              className="mt-4 block text-sm font-medium text-foreground"
            >
              Imagen de la noticia
            </label>
            <input
              ref={inputRef}
              id="news-image"
              name="image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              disabled={saving}
              className="mt-2 block w-full cursor-pointer rounded-xl border border-line bg-white px-4 py-3 text-sm text-foreground file:mr-4 file:rounded-full file:border-0 file:bg-brand-blue file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white file:cursor-pointer hover:file:bg-brand-blue-dark disabled:cursor-not-allowed disabled:opacity-60"
            />

            <div
              role="img"
              aria-label="Vista previa de la imagen de la noticia"
              className="mt-4 aspect-[4/3] w-full rounded-xl border border-line bg-tint bg-cover bg-center"
              style={imageUrl ? { backgroundImage: `url(${imageUrl})` } : undefined}
            />

            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="min-w-0 truncate text-sm text-muted">
                {file
                  ? file.name
                  : news?.imageUrl
                    ? "Imagen actual"
                    : "Sin imagen seleccionada"}
              </p>
              {file ? (
                <button
                  type="button"
                  onClick={clearFile}
                  disabled={saving}
                  className="inline-flex items-center justify-center rounded-full border border-line px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-tint cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Quitar imagen nueva
                </button>
              ) : null}
            </div>
          </div>

          <div className="rounded-xl border border-line bg-background p-5">
            <h3 className="font-serif text-lg text-foreground">Contenido</h3>

            <div className="mt-4">
              <label
                htmlFor="news-title"
                className="text-sm font-medium text-foreground"
              >
                Título
              </label>
              <input
                id="news-title"
                type="text"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={200}
                disabled={saving}
                className="mt-2 block w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-foreground outline-none focus:border-brand-blue disabled:cursor-not-allowed disabled:opacity-60"
              />
            </div>

            <div className="mt-4">
              <label
                htmlFor="news-subtitle"
                className="text-sm font-medium text-foreground"
              >
                Subtítulo (opcional)
              </label>
              <input
                id="news-subtitle"
                type="text"
                value={subtitle}
                onChange={(event) => setSubtitle(event.target.value)}
                maxLength={300}
                disabled={saving}
                className="mt-2 block w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-foreground outline-none focus:border-brand-blue disabled:cursor-not-allowed disabled:opacity-60"
              />
            </div>

            <div className="mt-4">
              <label
                htmlFor="news-category"
                className="text-sm font-medium text-foreground"
              >
                Categoría
              </label>
              <select
                id="news-category"
                value={category}
                onChange={(event) =>
                  setCategory(event.target.value as NewsCategory)
                }
                disabled={saving}
                className="mt-2 block w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-foreground outline-none focus:border-brand-blue disabled:cursor-not-allowed disabled:opacity-60"
              >
                {NEWS_CATEGORIES.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-4">
              <span className="text-sm font-medium text-foreground">
                Caducidad
              </span>
              <div
                role="radiogroup"
                aria-label="Tiempo de caducidad de la noticia"
                className="mt-2 flex flex-col gap-2"
              >
                {NEWS_TTLS.map((option) => (
                  <label
                    key={option}
                    className="flex cursor-pointer items-center gap-2 rounded-xl border border-line px-4 py-2.5 text-sm text-foreground has-[:checked]:border-brand-blue has-[:checked]:bg-tint"
                  >
                    <input
                      type="radio"
                      name="news-ttl"
                      value={option}
                      checked={ttl === option}
                      onChange={() => setTtl(option)}
                      disabled={saving}
                      className="accent-brand-blue disabled:cursor-not-allowed"
                    />
                    {NEWS_TTL_LABELS[option]}
                  </label>
                ))}
              </div>
              <p
                aria-live="polite"
                className="mt-2 text-xs font-medium text-muted"
              >
                {expiryLabel}
              </p>
            </div>

            <div className="mt-4">
              <span className="text-sm font-medium text-foreground">
                Cuerpo
              </span>
              <p className="mt-1 text-xs text-muted">
                Usá la barra de formato para agregar negrita, cursiva,
                subtítulos y listas.
              </p>
              <div className="mt-2">
                <RichTextEditor
                  id="news-body"
                  value={bodyHtml}
                  onChange={setBodyHtml}
                  disabled={saving}
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-line bg-background p-5">
            <h3 className="font-serif text-lg text-foreground">
              Vista en la landing page
            </h3>
            <p className="mt-1 text-sm text-muted">
              Así aparecerá la tarjeta en la sección de noticias del inicio.
            </p>
            <div className="mt-4">
              <NewsCard
                news={previewItem}
                index={0}
                unoptimized={Boolean(previewUrl)}
              />
            </div>
          </div>

          <div className="rounded-xl border border-line bg-background p-5">
            <h3 className="font-serif text-lg text-foreground">
              Vista en pantalla de noticias
            </h3>
            <p className="mt-1 text-sm text-muted">
              Así se verá la noticia en el listado público.
            </p>
            <div className="mt-4 rounded-xl bg-white px-4">
              <NewsListItem
                news={previewItem}
                index={0}
                compact
                unoptimized={Boolean(previewUrl)}
                preview
              />
            </div>
          </div>
        </div>

        {feedback ? (
          <p
            role={feedback.kind === "error" ? "alert" : "status"}
            className={`mt-6 rounded-xl px-4 py-3 text-sm ${
              feedback.kind === "error"
                ? "bg-red-50 text-red-700"
                : "bg-tint text-foreground"
            }`}
          >
            {feedback.message}
          </p>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center rounded-full bg-brand-blue px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving
              ? "Guardando..."
              : news
                ? "Guardar cambios"
                : "Publicar noticia"}
          </button>

          {news ? (
            <button
              type="button"
              onClick={onCancelEdit}
              disabled={saving}
              className="inline-flex items-center justify-center rounded-full border border-line px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-tint cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
            >
              Cancelar
            </button>
          ) : null}
        </div>
      </form>
    </section>
  );
}

function messageForError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) {
      return "No tenés permisos para administrar noticias.";
    }
    if (error.status === 400) {
      return "Revisá los datos ingresados e intentá de nuevo.";
    }
    if (error.status === 415) {
      return "El formato de la imagen no es válido.";
    }
  }

  return "No pudimos guardar la noticia. Intentá de nuevo.";
}
