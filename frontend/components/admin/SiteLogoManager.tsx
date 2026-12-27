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
import { getImageDimensions } from "@/lib/image-dimensions";
import {
  LOGO_CONTENT_RATIO,
  NORMALIZED_LOGO_SIZE,
  normalizeLogoImage,
} from "@/lib/logo-normalizer";
import {
  DEFAULT_SITE_LOGO,
  createSiteLogo,
  deleteSiteLogo,
  getSiteLogo,
  updateSiteLogo,
} from "@/lib/site-logo";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MIN_LOGO_SIDE = 512;
const CONTENT_PERCENT = Math.round(LOGO_CONTENT_RATIO * 100);

type LoadStatus = "loading" | "ready" | "error";
type Feedback = { kind: "success" | "error"; message: string } | null;

const secondaryButtonClassName =
  "inline-flex cursor-pointer items-center justify-center rounded-full border border-line px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-tint disabled:cursor-not-allowed disabled:opacity-60";

export default function SiteLogoManager() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef("");
  const validationIdRef = useRef(0);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [attempt, setAttempt] = useState(0);
  const [currentImageUrl, setCurrentImageUrl] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);

  useEffect(() => {
    let cancelled = false;

    getSiteLogo()
      .then((data) => {
        if (cancelled) return;
        setCurrentImageUrl(data.imageUrl);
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

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  function handleAuthError(error: unknown): boolean {
    if (error instanceof ApiError && error.status === 401) {
      router.replace("/login");
      return true;
    }
    return false;
  }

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

  function clearSelectedImage() {
    validationIdRef.current += 1;
    setFile(null);
    updatePreview(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const selected = input.files?.[0] ?? null;
    setFeedback(null);
    setConfirmDelete(false);

    if (!selected) {
      clearSelectedImage();
      return;
    }

    if (!ALLOWED_TYPES.includes(selected.type)) {
      setFeedback({
        kind: "error",
        message: "El logo debe ser JPG, PNG o WebP.",
      });
      input.value = "";
      clearSelectedImage();
      return;
    }

    if (selected.size > MAX_BYTES) {
      setFeedback({
        kind: "error",
        message: "La imagen no puede superar los 5 MiB.",
      });
      input.value = "";
      clearSelectedImage();
      return;
    }

    const validationId = validationIdRef.current + 1;
    validationIdRef.current = validationId;
    const dimensions = await getImageDimensions(selected).catch(() => null);

    if (validationId !== validationIdRef.current) return;

    if (
      !dimensions ||
      dimensions.width <= 0 ||
      dimensions.height <= 0
    ) {
      setFeedback({
        kind: "error",
        message:
          "No pudimos leer las dimensiones de la imagen. Probá con otra imagen.",
      });
      input.value = "";
      clearSelectedImage();
      return;
    }

    if (dimensions.width !== dimensions.height) {
      setFeedback({
        kind: "error",
        message: "El logo debe ser cuadrado (1:1).",
      });
      input.value = "";
      clearSelectedImage();
      return;
    }

    if (dimensions.width < MIN_LOGO_SIDE) {
      setFeedback({
        kind: "error",
        message: `El logo debe medir al menos ${MIN_LOGO_SIDE}×${MIN_LOGO_SIDE} px.`,
      });
      input.value = "";
      clearSelectedImage();
      return;
    }

    let normalized: File;

    try {
      normalized = await normalizeLogoImage(selected);
    } catch {
      if (validationId !== validationIdRef.current) return;
      setFeedback({
        kind: "error",
        message:
          "No pudimos procesar la imagen del logo. Probá con otra imagen.",
      });
      input.value = "";
      clearSelectedImage();
      return;
    }

    if (validationId !== validationIdRef.current) return;

    setFile(normalized);
    updatePreview(normalized);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || deleting) return;

    setFeedback(null);

    if (!file) {
      setFeedback({
        kind: "error",
        message: "Seleccioná una imagen para el logo.",
      });
      return;
    }

    const replacing = Boolean(currentImageUrl);
    setSaving(true);

    try {
      const saved = replacing
        ? await updateSiteLogo(file)
        : await createSiteLogo(file);

      setCurrentImageUrl(saved.imageUrl);
      clearSelectedImage();
      setConfirmDelete(false);
      setFeedback({
        kind: "success",
        message: replacing
          ? "Logo actualizado correctamente."
          : "Logo cargado correctamente.",
      });
    } catch (error) {
      if (!handleAuthError(error)) {
        setFeedback({
          kind: "error",
          message:
            error instanceof ApiError && error.status === 409
              ? "El logo ya estaba cargado. Recargá la página."
              : error instanceof ApiError && error.status === 404
                ? "El logo ya no existe. Recargá la página."
                : error instanceof ApiError && error.status === 415
                  ? "El formato de la imagen no es válido."
                  : "No pudimos guardar el logo. Intentá de nuevo.",
        });
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!currentImageUrl || deleting || saving) return;

    setDeleting(true);
    setFeedback(null);

    try {
      await deleteSiteLogo();
      setCurrentImageUrl(null);
      clearSelectedImage();
      setConfirmDelete(false);
      setFeedback({
        kind: "success",
        message:
          "Logo eliminado correctamente. Se restauró el logo predeterminado.",
      });
    } catch (error) {
      if (!handleAuthError(error)) {
        setFeedback({
          kind: "error",
          message:
            "No pudimos eliminar el logo. Intentá de nuevo.",
        });
      }
    } finally {
      setDeleting(false);
    }
  }

  const busy = saving || deleting;
  const currentLogoUrl = currentImageUrl ?? DEFAULT_SITE_LOGO;

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-10 lg:px-8">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-blue">
          Panel
        </p>
        <h1 className="mt-1 font-serif text-3xl text-foreground">
          Logo del sitio
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Cargá, reemplazá o eliminá el logo que se muestra en el encabezado y
          el pie de página. Si no hay un logo personalizado, se usa el logo
          predeterminado.
        </p>
      </header>

      {status === "loading" ? (
        <section className="mt-8 rounded-2xl border border-line bg-white p-6">
          <div className="h-6 w-48 animate-pulse rounded bg-foreground/10" />
          <div className="mt-6 h-40 w-full animate-pulse rounded-xl bg-tint sm:w-72" />
          <div className="mt-6 h-10 w-40 animate-pulse rounded-full bg-tint" />
        </section>
      ) : null}

      {status === "error" ? (
        <section className="mt-8 rounded-2xl border border-line bg-white p-6 text-center">
          <p role="alert" className="text-sm text-red-600">
            No pudimos cargar el logo del sitio.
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
        <>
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

          <section className="mt-8 rounded-2xl border border-line bg-white p-6">
            <h2 className="font-serif text-xl text-foreground">
              {currentImageUrl ? "Logo actual" : "Logo predeterminado"}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {currentImageUrl
                ? "Este es el logo personalizado que se muestra actualmente en el sitio."
                : "Todavía no se cargó un logo personalizado. Se muestra el logo predeterminado del sitio."}
            </p>

            <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center">
              <LogoContrastPreview
                url={currentLogoUrl}
                label="Vista previa del logo actual"
              />
              <span className="text-sm font-medium text-foreground">
                {currentImageUrl ? "Logo personalizado" : "Logo predeterminado"}
              </span>
            </div>
          </section>

          <section className="mt-8 rounded-2xl border border-line bg-white p-6">
            <h2 className="font-serif text-xl text-foreground">
              {currentImageUrl ? "Reemplazar logo" : "Cargar logo"}
            </h2>
            <p className="mt-1 text-sm text-muted">
              Dimensiones recomendadas: {NORMALIZED_LOGO_SIZE}×
              {NORMALIZED_LOGO_SIZE} px (1:1); mínimo {MIN_LOGO_SIDE}×
              {MIN_LOGO_SIDE} px. Formatos JPG, PNG o WebP hasta 5 MiB. Se
              recomienda PNG o WebP con fondo transparente: se muestra sobre
              fondo blanco en el encabezado y el pie de página.
            </p>

            <form onSubmit={handleSubmit} noValidate className="mt-5">
              <div>
                <label
                  htmlFor="site-logo-image"
                  className="text-sm font-medium text-foreground"
                >
                  Archivo de imagen
                </label>
                <input
                  ref={inputRef}
                  id="site-logo-image"
                  name="image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  disabled={busy}
                  className="mt-2 block w-full cursor-pointer rounded-xl border border-line bg-white px-4 py-3 text-sm text-foreground file:mr-4 file:cursor-pointer file:rounded-full file:border-0 file:bg-brand-blue file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-brand-blue-dark disabled:cursor-not-allowed disabled:opacity-60"
                />
              </div>

              {file ? (
                <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <LogoContrastPreview
                    url={previewUrl}
                    label="Vista previa del nuevo logo"
                  />
                  <div className="flex flex-col gap-2">
                    <p className="text-xs text-muted">{file.name}</p>
                    <button
                      type="button"
                      onClick={clearSelectedImage}
                      disabled={busy}
                      className={`${secondaryButtonClassName} w-fit px-4 py-1.5 text-xs`}
                    >
                      Quitar selección
                    </button>
                  </div>
                </div>
              ) : null}

              <button
                type="submit"
                disabled={busy}
                className="mt-5 inline-flex cursor-pointer items-center justify-center rounded-full bg-brand-blue px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving
                  ? "Guardando..."
                  : currentImageUrl
                    ? "Guardar nuevo logo"
                    : "Cargar logo"}
              </button>
            </form>
          </section>

          {currentImageUrl ? (
            <section className="mt-8 rounded-2xl border border-red-200 bg-white p-6">
              <h2 className="font-serif text-xl text-foreground">
                Eliminar logo
              </h2>
              <p className="mt-1 text-sm text-muted">
                Si eliminás el logo personalizado, el sitio volverá a mostrar
                el logo predeterminado.
              </p>

              {confirmDelete ? (
                <div
                  role="alert"
                  className="mt-4 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <p className="text-sm text-red-700">
                    ¿Eliminar el logo personalizado? Se restaurará el logo
                    predeterminado.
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
                      className={secondaryButtonClassName}
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  disabled={busy}
                  className="mt-4 inline-flex cursor-pointer items-center justify-center rounded-full border border-red-600 px-5 py-2.5 text-sm font-semibold text-red-600 transition-colors hover:bg-red-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Eliminar logo
                </button>
              )}
            </section>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

function LogoContrastPreview({ url, label }: { url: string; label: string }) {
  return (
    <div
      role="img"
      aria-label={label}
      className="flex shrink-0 flex-wrap gap-3"
    >
      <div className="flex flex-col items-center gap-1.5">
        <div
          aria-hidden="true"
          className="h-28 w-28 rounded-xl border border-line bg-white bg-contain bg-center bg-no-repeat"
          style={{ backgroundImage: `url(${url})` }}
        />
        <span className="text-[11px] font-medium text-muted">
          Encabezado (fondo blanco)
        </span>
      </div>
      <div className="flex flex-col items-center gap-1.5">
        <div
          aria-hidden="true"
          className="flex h-28 w-28 items-center justify-center rounded-xl border border-line bg-brand-blue"
        >
          <div
            className="h-14 w-14 shrink-0 rounded-xl bg-white bg-contain bg-center bg-no-repeat"
            style={{ backgroundImage: `url(${url})` }}
          />
        </div>
        <span className="text-[11px] font-medium text-muted">
          Pie (fondo azul)
        </span>
      </div>
    </div>
  );
}
