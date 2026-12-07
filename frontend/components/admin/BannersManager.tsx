"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import { ApiError } from "@/lib/api";
import {
  createBanner,
  deleteBanner,
  getBanners,
  updateBannerPosition,
  type PublicBanner,
} from "@/lib/banners";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

type LoadStatus = "loading" | "ready" | "error";
type Feedback = { kind: "success" | "error"; message: string } | null;

export default function BannersManager() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef("");
  const [banners, setBanners] = useState<PublicBanner[]>([]);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [attempt, setAttempt] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);

  useEffect(() => {
    let cancelled = false;

    getBanners()
      .then((data) => {
        if (cancelled) return;
        setBanners(data);
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, [attempt]);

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

  function handleAuthError(error: unknown): boolean {
    if (error instanceof ApiError && error.status === 401) {
      router.replace("/login");
      return true;
    }
    return false;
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
        message: "El banner debe ser JPG, PNG o WebP.",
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

  function clearFile() {
    setFile(null);
    updatePreview(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  async function handleUpload() {
    if (!file || uploading) return;

    setUploading(true);
    setFeedback(null);

    try {
      const created = await createBanner(file);
      setBanners((current) => [...current, created]);
      setStatus("ready");
      clearFile();
      setFeedback({
        kind: "success",
        message: "Banner cargado correctamente.",
      });
    } catch (error) {
      if (!handleAuthError(error)) {
        setFeedback({
          kind: "error",
          message:
            error instanceof ApiError && error.status === 415
              ? "El formato de la imagen no es válido."
              : "No pudimos cargar el banner. Intentá de nuevo.",
        });
      }
    } finally {
      setUploading(false);
    }
  }

  function reorder(fromId: string, toId: string) {
    if (fromId === toId) return;

    setBanners((current) => {
      const from = current.findIndex((banner) => banner.id === fromId);
      const to = current.findIndex((banner) => banner.id === toId);

      if (from < 0 || to < 0 || from === to) return current;

      const next = [...current];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
    setDirty(true);
  }

  function moveBy(id: string, direction: -1 | 1) {
    setBanners((current) => {
      const index = current.findIndex((banner) => banner.id === id);
      const target = index + direction;

      if (index < 0 || target < 0 || target >= current.length) return current;

      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    setDirty(true);
  }

  function handleDragStart(event: DragEvent<HTMLLIElement>, id: string) {
    setDraggedId(id);
    event.dataTransfer.effectAllowed = "move";
  }

  function handleDragEnter(event: DragEvent<HTMLLIElement>, id: string) {
    event.preventDefault();
    if (draggedId) reorder(draggedId, id);
  }

  function handleDragOver(event: DragEvent<HTMLLIElement>) {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }

  function handleDragEnd() {
    setDraggedId(null);
  }

  async function handleSaveOrder() {
    if (!dirty || savingOrder) return;

    setSavingOrder(true);
    setFeedback(null);
    const snapshot = banners;
    let authFailed = false;

    try {
      for (let index = 0; index < snapshot.length; index += 1) {
        const banner = snapshot[index];
        const position = index + 1;

        if (banner.position !== position) {
          const updated = await updateBannerPosition(banner.id, position);
          setBanners((current) =>
            current.map((item) => (item.id === updated.id ? updated : item)),
          );
        }
      }

      setDirty(false);
      setFeedback({
        kind: "success",
        message: "Orden guardado correctamente.",
      });
    } catch (error) {
      authFailed = handleAuthError(error);

      if (!authFailed) {
        setFeedback({
          kind: "error",
          message:
            "No pudimos guardar el orden. Recargamos la lista para reintentar.",
        });
      }

      try {
        const data = await getBanners();
        setBanners(data);
        setDirty(false);
      } catch {
        // Si la recarga falla, se conserva el estado local.
      }
    } finally {
      setSavingOrder(false);
    }
  }

  async function handleDelete() {
    if (!selectedId || deleting) return;

    setDeleting(true);
    setFeedback(null);

    try {
      await deleteBanner(selectedId);
      setSelectedId(null);
      setConfirmDelete(false);

      try {
        setBanners(await getBanners());
      } catch {
        setBanners((current) =>
          current.filter((banner) => banner.id !== selectedId),
        );
      }

      setDirty(false);
      setFeedback({
        kind: "success",
        message: "Banner eliminado correctamente.",
      });
    } catch (error) {
      if (!handleAuthError(error)) {
        setFeedback({
          kind: "error",
          message: "No pudimos eliminar el banner. Intentá de nuevo.",
        });
      }
    } finally {
      setDeleting(false);
    }
  }

  const selectedBanner = banners.find((banner) => banner.id === selectedId);
  const busy = uploading || savingOrder || deleting;

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-10 lg:px-8">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-blue">
          Panel
        </p>
        <h1 className="mt-1 font-serif text-3xl text-foreground">Banners</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Cargá las imágenes del carrusel principal y definí el orden en que se
          muestran en la landing.
        </p>
      </header>

      <section className="mt-8 rounded-2xl border border-line bg-white p-6">
        <h2 className="font-serif text-xl text-foreground">Cargar banner</h2>
        <p className="mt-2 text-sm text-muted">
          Recomendado 1920×1080 (16:9) para obtener los mejores resultados.
          Formatos JPG, PNG o WebP hasta 5 MiB.
        </p>

        <div className="mt-5 flex flex-col gap-4 md:flex-row md:items-end">
          <div className="flex-1">
            <label
              htmlFor="banner-image"
              className="text-sm font-medium text-foreground"
            >
              Archivo de imagen
            </label>
            <input
              ref={inputRef}
              id="banner-image"
              name="image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              disabled={uploading}
              className="mt-2 block w-full cursor-pointer rounded-xl border border-line bg-white px-4 py-3 text-sm text-foreground file:mr-4 file:rounded-full file:border-0 file:bg-brand-blue file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white file:cursor-pointer hover:file:bg-brand-blue-dark disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>

          <button
            type="button"
            onClick={handleUpload}
            disabled={!file || uploading}
            className="inline-flex items-center justify-center rounded-full bg-brand-blue px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
          >
            {uploading ? "Cargando..." : "Cargar banner"}
          </button>
        </div>

        {file && previewUrl ? (
          <div className="mt-5 flex flex-col gap-3 rounded-xl border border-line bg-background p-3 sm:flex-row sm:items-center">
            <div
              role="img"
              aria-label="Vista previa del banner seleccionado"
              className="aspect-[16/9] w-full rounded-lg bg-tint bg-cover bg-center sm:w-48"
              style={{ backgroundImage: `url(${previewUrl})` }}
            />
            <p className="min-w-0 truncate text-sm text-muted">{file.name}</p>
          </div>
        ) : null}
      </section>

      <section className="mt-8 rounded-2xl border border-line bg-white p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-serif text-xl text-foreground">
              Banners cargados
            </h2>
            <p className="mt-1 text-sm text-muted">
              Arrastrá las tarjetas o usá las flechas para ordenarlas. Los
              cambios se guardan al presionar “Guardar orden”.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleSaveOrder}
              disabled={!dirty || savingOrder}
              className="inline-flex items-center justify-center rounded-full bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
            >
              {savingOrder ? "Guardando..." : "Guardar orden"}
            </button>

            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              disabled={!selectedId || busy}
              className="inline-flex items-center justify-center rounded-full border border-red-600 px-5 py-2.5 text-sm font-semibold text-red-600 transition-colors hover:bg-red-600 hover:text-white cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
            >
              Eliminar seleccionado
            </button>
          </div>
        </div>

        {confirmDelete && selectedBanner ? (
          <div
            role="alert"
            className="mt-4 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <p className="text-sm text-red-700">
              ¿Eliminar este banner? La imagen también se borrará.
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="rounded-full bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
              >
                {deleting ? "Eliminando..." : "Sí, eliminar"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                disabled={deleting}
                className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-tint cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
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

        {status === "loading" ? (
          <div className="mt-6 flex gap-4 overflow-hidden">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="aspect-[16/9] w-56 shrink-0 animate-pulse rounded-xl bg-tint"
              />
            ))}
          </div>
        ) : null}

        {status === "error" ? (
          <div className="mt-6 rounded-xl border border-line bg-background p-6 text-center">
            <p role="alert" className="text-sm text-red-600">
              No pudimos cargar los banners.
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

        {status === "ready" && banners.length === 0 ? (
          <p className="mt-6 rounded-xl border border-dashed border-line bg-background p-6 text-center text-sm text-muted">
            Todavía no hay banners cargados.
          </p>
        ) : null}

        {status === "ready" && banners.length > 0 ? (
          <ul className="mt-6 flex snap-x gap-4 overflow-x-auto pb-3">
            {banners.map((banner, index) => {
              const selected = banner.id === selectedId;

              return (
                <li
                  key={banner.id}
                  draggable={!busy}
                  onDragStart={(event) => handleDragStart(event, banner.id)}
                  onDragEnter={(event) => handleDragEnter(event, banner.id)}
                  onDragOver={handleDragOver}
                  onDrop={(event) => {
                    event.preventDefault();
                    setDraggedId(null);
                  }}
                  onDragEnd={handleDragEnd}
                  className={`snap-start shrink-0 rounded-xl border-2 bg-background p-2 transition-colors ${
                    selected
                      ? "border-brand-blue ring-2 ring-brand-blue/20"
                      : "border-transparent hover:border-line"
                  } ${draggedId === banner.id ? "opacity-60" : ""}`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(banner.id);
                      setConfirmDelete(false);
                    }}
                    aria-pressed={selected}
                    aria-label={`Seleccionar banner ${index + 1}`}
                    className="block w-56 cursor-pointer text-left"
                  >
                    <span className="relative block aspect-[16/9] w-full overflow-hidden rounded-lg bg-tint">
                      <Image
                        src={banner.imageUrl}
                        alt={`Banner ${index + 1}`}
                        fill
                        sizes="224px"
                        className="object-cover"
                      />
                      <span className="absolute left-2 top-2 rounded-full bg-black/65 px-2 py-0.5 text-xs font-semibold text-white">
                        {index + 1}
                      </span>
                    </span>
                  </button>

                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted">
                      Posición {index + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveBy(banner.id, -1)}
                        disabled={index === 0 || busy}
                        aria-label={`Mover banner ${index + 1} a la izquierda`}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-foreground transition-colors hover:border-brand-blue hover:text-brand-blue cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <ArrowLeftIcon className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveBy(banner.id, 1)}
                        disabled={index === banners.length - 1 || busy}
                        aria-label={`Mover banner ${index + 1} a la derecha`}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-foreground transition-colors hover:border-brand-blue hover:text-brand-blue cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <ArrowRightIcon className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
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
