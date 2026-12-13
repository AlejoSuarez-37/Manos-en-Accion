"use client";

import Image from "next/image";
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
  createSponsor,
  deleteSponsor,
  getSponsors,
  updateSponsor,
  type PublicSponsor,
  type SponsorCategory,
} from "@/lib/sponsors";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_NAME = 120;
const MAX_URL = 2048;

const categoryOptions: { value: SponsorCategory; label: string }[] = [
  { value: "corporate_support", label: "Apoyo Corporativo" },
  { value: "friend_organizations", label: "ONGs y Organismos Amigos" },
];

type LoadStatus = "loading" | "ready" | "error";
type Feedback = { kind: "success" | "error"; message: string } | null;

function isValidWebsiteUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export default function SponsorsManager() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef("");
  const [sponsors, setSponsors] = useState<PublicSponsor[]>([]);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [attempt, setAttempt] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<SponsorCategory>("corporate_support");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [existingImageUrl, setExistingImageUrl] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);

  useEffect(() => {
    let cancelled = false;

    getSponsors()
      .then((data) => {
        if (cancelled) return;
        setSponsors(data);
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

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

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

  function clearImage() {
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
      clearImage();
      return;
    }

    if (!ALLOWED_TYPES.includes(selected.type)) {
      setFeedback({
        kind: "error",
        message: "El logo debe ser JPG, PNG o WebP.",
      });
      event.target.value = "";
      clearImage();
      return;
    }

    if (selected.size > MAX_BYTES) {
      setFeedback({
        kind: "error",
        message: "La imagen no puede superar los 5 MiB.",
      });
      event.target.value = "";
      clearImage();
      return;
    }

    setFile(selected);
    updatePreview(selected);
  }

  function resetForm() {
    setName("");
    setCategory("corporate_support");
    setWebsiteUrl("");
    setEditingId(null);
    setExistingImageUrl("");
    clearImage();
  }

  function startEdit(sponsor: PublicSponsor) {
    setEditingId(sponsor.id);
    setName(sponsor.name);
    setCategory(sponsor.category);
    setWebsiteUrl(sponsor.websiteUrl ?? "");
    setExistingImageUrl(sponsor.imageUrl);
    clearImage();
    setFeedback(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    setFeedback(null);
    const trimmedName = name.trim();
    const trimmedUrl = websiteUrl.trim();

    if (!trimmedName) {
      setFeedback({ kind: "error", message: "El nombre es obligatorio." });
      return;
    }
    if (trimmedName.length > MAX_NAME) {
      setFeedback({
        kind: "error",
        message: "El nombre no puede superar los 120 caracteres.",
      });
      return;
    }
    if (trimmedUrl && trimmedUrl.length > MAX_URL) {
      setFeedback({
        kind: "error",
        message: "La URL no puede superar los 2048 caracteres.",
      });
      return;
    }
    if (trimmedUrl && !isValidWebsiteUrl(trimmedUrl)) {
      setFeedback({
        kind: "error",
        message: "Ingresá una URL válida que empiece con http o https.",
      });
      return;
    }
    if (!editingId && !file) {
      setFeedback({
        kind: "error",
        message: "El logo de la marca es obligatorio.",
      });
      return;
    }

    setSaving(true);

    try {
      const input = {
        name: trimmedName,
        category,
        websiteUrl: trimmedUrl || null,
      };

      if (editingId) {
        await updateSponsor(editingId, input, file);
        resetForm();
        setFeedback({
          kind: "success",
          message: "Marca actualizada correctamente.",
        });
      } else {
        await createSponsor(input, file as File);
        resetForm();
        setFeedback({
          kind: "success",
          message: "Marca agregada correctamente.",
        });
      }

      reload();
    } catch (error) {
      if (!handleAuthError(error)) {
        setFeedback({
          kind: "error",
          message:
            error instanceof ApiError && error.status === 415
              ? "El formato de la imagen no es válido."
              : "No pudimos guardar la marca. Intentá de nuevo.",
        });
      }
    } finally {
      setSaving(false);
    }
  }

  function handleEditSelected() {
    const sponsor = sponsors.find((item) => item.id === selectedId);
    if (sponsor) startEdit(sponsor);
  }

  async function handleDelete() {
    if (!selectedId || deleting) return;

    setDeleting(true);
    setFeedback(null);

    try {
      await deleteSponsor(selectedId);
      if (editingId === selectedId) {
        resetForm();
      }
      setSelectedId(null);
      setConfirmDelete(false);
      setFeedback({
        kind: "success",
        message: "Marca eliminada correctamente.",
      });
      reload();
    } catch (error) {
      if (!handleAuthError(error)) {
        setFeedback({
          kind: "error",
          message: "No pudimos eliminar la marca. Intentá de nuevo.",
        });
      }
    } finally {
      setDeleting(false);
    }
  }

  const busy = saving || deleting;
  const selectedSponsor = sponsors.find((item) => item.id === selectedId);
  const imagePreview = previewUrl || existingImageUrl;

  const groups = categoryOptions.map((option) => ({
    ...option,
    items: sponsors.filter((sponsor) => sponsor.category === option.value),
  }));

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-10 lg:px-8">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-blue">
          Panel
        </p>
        <h1 className="mt-1 font-serif text-3xl text-foreground">
          Marcas y patrocinadores
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Cargá y editá los logos de las marcas aliadas y organizaciones
          amigas, y definí la categoría en la que se muestran en la landing.
        </p>
      </header>

      <section className="mt-8 rounded-2xl border border-line bg-white p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-serif text-xl text-foreground">
              {editingId ? "Editar marca" : "Cargar marca"}
            </h2>
            <p className="mt-1 text-sm text-muted">
              Logo recomendado en PNG o WebP con fondo transparente. Formatos
              JPG, PNG o WebP hasta 5 MiB.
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
              className="inline-flex cursor-pointer items-center justify-center rounded-full border border-line px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-tint disabled:cursor-not-allowed disabled:opacity-60"
            >
              Cancelar edición
            </button>
          ) : null}
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-5 grid gap-4 md:grid-cols-2"
        >
          <div>
            <label
              htmlFor="marca-name"
              className="text-sm font-medium text-foreground"
            >
              Nombre
            </label>
            <input
              id="marca-name"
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
              htmlFor="marca-category"
              className="text-sm font-medium text-foreground"
            >
              Categoría
            </label>
            <select
              id="marca-category"
              value={category}
              onChange={(event) =>
                setCategory(event.target.value as SponsorCategory)
              }
              disabled={saving}
              className="mt-2 block w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-foreground outline-none focus:border-brand-blue disabled:cursor-not-allowed disabled:opacity-60"
            >
              {categoryOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="marca-website"
              className="text-sm font-medium text-foreground"
            >
              Sitio web (opcional)
            </label>
            <input
              id="marca-website"
              type="url"
              value={websiteUrl}
              onChange={(event) => setWebsiteUrl(event.target.value)}
              maxLength={MAX_URL}
              placeholder="https://www.marca.org"
              disabled={saving}
              className="mt-2 block w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-foreground outline-none focus:border-brand-blue disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="marca-image"
              className="text-sm font-medium text-foreground"
            >
              Logo de la marca
            </label>
            <input
              ref={inputRef}
              id="marca-image"
              name="image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              disabled={saving}
              className="mt-2 block w-full cursor-pointer rounded-xl border border-line bg-white px-4 py-3 text-sm text-foreground file:mr-4 file:cursor-pointer file:rounded-full file:border-0 file:bg-brand-blue file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-brand-blue-dark disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>

          {imagePreview ? (
            <div className="flex items-center gap-3 md:col-span-2">
              <div
                role="img"
                aria-label="Vista previa del logo"
                className="h-20 w-32 shrink-0 rounded-xl border border-line bg-white bg-contain bg-center bg-no-repeat"
                style={{ backgroundImage: `url(${imagePreview})` }}
              />
              <div className="flex flex-col gap-2">
                <p className="text-xs text-muted">
                  {file
                    ? file.name
                    : editingId
                      ? "Logo actual (se conserva si no elegís otro)"
                      : ""}
                </p>
                {file ? (
                  <button
                    type="button"
                    onClick={clearImage}
                    disabled={saving}
                    className="inline-flex w-fit cursor-pointer items-center justify-center rounded-full border border-line px-4 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-tint disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Quitar logo nuevo
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex cursor-pointer items-center justify-center rounded-full bg-brand-blue px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving
                ? "Guardando..."
                : editingId
                  ? "Guardar cambios"
                  : "Agregar marca"}
            </button>
          </div>
        </form>
      </section>

      <section className="mt-8 rounded-2xl border border-line bg-white p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-serif text-xl text-foreground">
              Marcas cargadas
            </h2>
            <p className="mt-1 text-sm text-muted">
              Seleccioná una marca para editarla o eliminarla. El orden lo
              define la fecha de carga.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleEditSelected}
              disabled={!selectedId || busy}
              className="inline-flex cursor-pointer items-center justify-center rounded-full border border-line px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-tint disabled:cursor-not-allowed disabled:opacity-60"
            >
              Editar seleccionado
            </button>

            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              disabled={!selectedId || busy}
              className="inline-flex cursor-pointer items-center justify-center rounded-full border border-red-600 px-5 py-2.5 text-sm font-semibold text-red-600 transition-colors hover:bg-red-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              Eliminar seleccionado
            </button>
          </div>
        </div>

        {confirmDelete && selectedSponsor ? (
          <div
            role="alert"
            className="mt-4 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <p className="text-sm text-red-700">
              ¿Eliminar {selectedSponsor.name}? El logo también se borrará.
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

        {status === "loading" ? (
          <div className="mt-6 flex gap-4 overflow-hidden">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="h-24 w-56 shrink-0 animate-pulse rounded-xl bg-tint"
              />
            ))}
          </div>
        ) : null}

        {status === "error" ? (
          <div className="mt-6 rounded-xl border border-line bg-background p-6 text-center">
            <p role="alert" className="text-sm text-red-600">
              No pudimos cargar las marcas.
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
          </div>
        ) : null}

        {status === "ready" && sponsors.length === 0 ? (
          <p className="mt-6 rounded-xl border border-dashed border-line bg-background p-6 text-center text-sm text-muted">
            Todavía no hay marcas cargadas.
          </p>
        ) : null}

        {status === "ready" && sponsors.length > 0 ? (
          <div className="mt-6 flex flex-col gap-8">
            {groups.map((group) => (
              <div key={group.value}>
                <h3 className="font-serif text-lg text-foreground">
                  {group.label}
                </h3>

                {group.items.length === 0 ? (
                  <p className="mt-3 text-sm text-muted">
                    Sin marcas en esta categoría.
                  </p>
                ) : (
                  <ul className="mt-3 flex snap-x gap-4 overflow-x-auto pb-3">
                    {group.items.map((sponsor) => {
                      const selected = sponsor.id === selectedId;

                      return (
                        <li
                          key={sponsor.id}
                          className={`snap-start shrink-0 rounded-xl border-2 bg-background p-2 transition-colors ${
                            selected
                              ? "border-brand-blue ring-2 ring-brand-blue/20"
                              : "border-transparent hover:border-line"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedId(sponsor.id);
                              setConfirmDelete(false);
                            }}
                            aria-pressed={selected}
                            aria-label={`Seleccionar marca ${sponsor.name}`}
                            className="block w-56 cursor-pointer text-left"
                          >
                            <span className="relative block h-24 w-full overflow-hidden rounded-lg border border-line bg-white">
                              <Image
                                src={sponsor.imageUrl}
                                alt={sponsor.name}
                                fill
                                sizes="224px"
                                className="object-contain p-3"
                              />
                            </span>
                            <span className="mt-2 block truncate text-sm font-semibold text-foreground">
                              {sponsor.name}
                            </span>
                            <span className="mt-0.5 block truncate text-xs text-muted">
                              {sponsor.websiteUrl ?? "Sin enlace web"}
                            </span>
                          </button>

                          {sponsor.websiteUrl ? (
                            <a
                              href={sponsor.websiteUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-2 inline-flex text-xs font-semibold text-brand-blue hover:text-brand-blue-dark"
                            >
                              Ver sitio
                            </a>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            ))}
          </div>
        ) : null}
      </section>
    </div>
  );
}
