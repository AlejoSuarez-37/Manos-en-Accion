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
  createFocusArea,
  createWorkshop,
  deleteWorkshopPdf,
  updateFocusArea,
  updateWorkshop,
  type PublicFocusArea,
  type PublicWorkshop,
} from "@/lib/focus-areas";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_PDF_BYTES = 10 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_AREA_NAME = 120;
const MAX_AREA_DESCRIPTION = 1000;
const MAX_TITLE = 200;
const MAX_DESCRIPTION = 2000;
const MAX_PDF_NAME = 120;

type Mode = "eje" | "taller";
type Feedback = { kind: "success" | "error"; message: string } | null;

interface EjesEditorProps {
  areas: PublicFocusArea[];
  focusArea?: PublicFocusArea | null;
  workshop?: PublicWorkshop | null;
  onSaved: () => void;
  onCancelEdit: () => void;
}

export default function EjesEditor({
  areas,
  focusArea,
  workshop,
  onSaved,
  onCancelEdit,
}: EjesEditorProps) {
  const router = useRouter();
  const imageInputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef("");
  const editing = Boolean(focusArea || workshop);
  const initialImageUrl = focusArea?.imageUrl ?? workshop?.imageUrl ?? "";

  const [mode, setMode] = useState<Mode>(workshop ? "taller" : "eje");
  const [name, setName] = useState(focusArea?.name ?? "");
  const [areaDescription, setAreaDescription] = useState(
    focusArea?.description ?? "",
  );
  const [title, setTitle] = useState(workshop?.title ?? "");
  const [workshopDescription, setWorkshopDescription] = useState(
    workshop?.description ?? "",
  );
  const [focusAreaId, setFocusAreaId] = useState(
    workshop?.focusAreaId ?? areas[0]?.id ?? "",
  );
  const [pdfName, setPdfName] = useState(workshop?.pdfName ?? "");
  const [hasExistingPdf, setHasExistingPdf] = useState(
    Boolean(workshop?.pdfUrl),
  );
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState(initialImageUrl);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [removingPdf, setRemovingPdf] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  const selectedFocusAreaId = focusAreaId || areas[0]?.id || "";

  function updatePreview(selected: File | null) {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = "";
    }

    if (!selected) {
      setImagePreview(initialImageUrl);
      return;
    }

    const url = URL.createObjectURL(selected);
    previewUrlRef.current = url;
    setImagePreview(url);
  }

  function clearImage() {
    setImageFile(null);
    updatePreview(null);
    if (imageInputRef.current) {
      imageInputRef.current.value = "";
    }
  }

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null;
    setFeedback(null);

    if (!selected) {
      clearImage();
      return;
    }

    if (!ALLOWED_IMAGE_TYPES.includes(selected.type)) {
      setFeedback({
        kind: "error",
        message: "La imagen debe ser JPG, PNG o WebP.",
      });
      event.target.value = "";
      clearImage();
      return;
    }

    if (selected.size > MAX_IMAGE_BYTES) {
      setFeedback({
        kind: "error",
        message: "La imagen no puede superar los 5 MiB.",
      });
      event.target.value = "";
      clearImage();
      return;
    }

    setImageFile(selected);
    updatePreview(selected);
  }

  function handlePdfChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null;
    setFeedback(null);

    if (!selected) {
      setPdfFile(null);
      return;
    }

    if (selected.type !== "application/pdf") {
      setFeedback({
        kind: "error",
        message: "El archivo debe ser un PDF.",
      });
      event.target.value = "";
      setPdfFile(null);
      return;
    }

    if (selected.size > MAX_PDF_BYTES) {
      setFeedback({
        kind: "error",
        message: "El PDF no puede superar los 10 MiB.",
      });
      event.target.value = "";
      setPdfFile(null);
      return;
    }

    setPdfFile(selected);
    if (!pdfName.trim()) {
      setPdfName(selected.name);
    }
  }

  function handleAuthError(error: unknown): boolean {
    if (error instanceof ApiError && error.status === 401) {
      router.replace("/login");
      return true;
    }
    return false;
  }

  function switchMode(next: Mode) {
    if (next === mode) return;
    setMode(next);
    setFeedback(null);
    clearImage();
    setPdfFile(null);
  }

  function resetForm() {
    setName("");
    setAreaDescription("");
    setTitle("");
    setWorkshopDescription("");
    setFocusAreaId(areas[0]?.id ?? "");
    setPdfName("");
    setPdfFile(null);
    clearImage();
  }

  function validate(): string | null {
    if (mode === "eje") {
      const trimmed = name.trim();
      if (!trimmed) return "El nombre del eje es obligatorio.";
      if (trimmed.length > MAX_AREA_NAME) {
        return "El nombre no puede superar los 120 caracteres.";
      }
      if (areaDescription.trim().length > MAX_AREA_DESCRIPTION) {
        return "La descripción no puede superar los 1000 caracteres.";
      }
      if (!focusArea && !imageFile) {
        return "La imagen del eje es obligatoria.";
      }
      return null;
    }

    const trimmedTitle = title.trim();
    if (!trimmedTitle) return "El título del programa es obligatorio.";
    if (trimmedTitle.length > MAX_TITLE) {
      return "El título no puede superar los 200 caracteres.";
    }
    const trimmedDescription = workshopDescription.trim();
    if (!trimmedDescription) return "La descripción del programa es obligatoria.";
    if (trimmedDescription.length > MAX_DESCRIPTION) {
      return "La descripción no puede superar los 2000 caracteres.";
    }
    if (!selectedFocusAreaId) return "Elegí un eje de acción para el programa.";
    if (pdfName.trim().length > MAX_PDF_NAME) {
      return "El nombre del PDF no puede superar los 120 caracteres.";
    }
    if (!workshop && !imageFile) {
      return "La imagen del programa es obligatoria.";
    }
    return null;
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

    setSaving(true);

    try {
      if (mode === "eje") {
        if (focusArea) {
          const updated = await updateFocusArea(
            focusArea.id,
            { name: name.trim(), description: areaDescription.trim() || null },
            imageFile,
          );
          setName(updated.name);
          setAreaDescription(updated.description ?? "");
          clearImage();
          setFeedback({
            kind: "success",
            message: "Eje de acción actualizado correctamente.",
          });
        } else {
          await createFocusArea(
            { name: name.trim(), description: areaDescription.trim() || null },
            imageFile as File,
          );
          resetForm();
          setFeedback({
            kind: "success",
            message: "Eje de acción creado correctamente.",
          });
        }
      } else {
        const input = {
          title: title.trim(),
          description: workshopDescription.trim(),
          focusAreaId: selectedFocusAreaId,
          pdfName: pdfName.trim() || null,
        };

        if (workshop) {
          const updated = await updateWorkshop(
            workshop.id,
            input,
            imageFile,
            pdfFile,
          );
          setTitle(updated.title);
          setWorkshopDescription(updated.description);
          setFocusAreaId(updated.focusAreaId);
          setPdfName(updated.pdfName ?? "");
          setHasExistingPdf(Boolean(updated.pdfUrl));
          clearImage();
          setPdfFile(null);
          setFeedback({
            kind: "success",
            message: "Programa actualizado correctamente.",
          });
        } else {
          await createWorkshop(input, imageFile as File, pdfFile);
          resetForm();
          setFeedback({
            kind: "success",
            message: "Programa creado correctamente.",
          });
        }
      }

      onSaved();
    } catch (error) {
      if (!handleAuthError(error)) {
        setFeedback({ kind: "error", message: messageForError(error) });
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleRemovePdf() {
    if (!workshop || removingPdf) return;

    setRemovingPdf(true);
    setFeedback(null);

    try {
      await deleteWorkshopPdf(workshop.id);
      setHasExistingPdf(false);
      setPdfName("");
      setFeedback({
        kind: "success",
        message: "PDF quitado correctamente.",
      });
      onSaved();
    } catch (error) {
      if (!handleAuthError(error)) {
        setFeedback({
          kind: "error",
          message: "No pudimos quitar el PDF. Intentá de nuevo.",
        });
      }
    } finally {
      setRemovingPdf(false);
    }
  }

  const heading = editing
    ? mode === "eje"
      ? "Editar eje de acción"
      : "Editar programa"
    : mode === "eje"
      ? "Nuevo eje de acción"
      : "Nuevo programa";

  return (
    <section
      aria-labelledby="ejes-editor-heading"
      className="rounded-2xl border border-line bg-white p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="ejes-editor-heading"
            className="font-serif text-xl text-foreground"
          >
            {heading}
          </h2>
          <p className="mt-1 text-sm text-muted">
            Cargá un eje o un programa y revisá la información antes de guardar.
          </p>
        </div>

        {editing ? (
          <button
            type="button"
            onClick={onCancelEdit}
            disabled={saving}
            className="inline-flex items-center justify-center rounded-full border border-line px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-tint cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancelar edición
          </button>
        ) : (
          <div
            role="group"
            aria-label="Tipo de contenido"
            className="flex items-center gap-2"
          >
            <button
              type="button"
              onClick={() => switchMode("eje")}
              aria-pressed={mode === "eje"}
              className={`inline-flex items-center justify-center rounded-full px-5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                mode === "eje"
                  ? "bg-brand-blue text-white"
                  : "border border-line text-foreground hover:bg-tint"
              }`}
            >
              Eje de acción
            </button>
            <button
              type="button"
              onClick={() => switchMode("taller")}
              aria-pressed={mode === "taller"}
              className={`inline-flex items-center justify-center rounded-full px-5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                mode === "taller"
                  ? "bg-brand-blue text-white"
                  : "border border-line text-foreground hover:bg-tint"
              }`}
            >
              Programa
            </button>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mt-6">
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-line bg-background p-5">
            <h3 className="font-serif text-lg text-foreground">Imagen</h3>
            <p className="mt-1 text-sm text-muted">
              Recomendado 1000×1000 (1:1). Formatos JPG, PNG o WebP hasta 5 MiB.
            </p>

            <label
              htmlFor="eje-image"
              className="mt-4 block text-sm font-medium text-foreground"
            >
              {mode === "eje" ? "Imagen del eje de acción" : "Imagen del programa"}
            </label>
            <input
              ref={imageInputRef}
              id="eje-image"
              name="image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageChange}
              disabled={saving}
              className="mt-2 block w-full cursor-pointer rounded-xl border border-line bg-white px-4 py-3 text-sm text-foreground file:mr-4 file:rounded-full file:border-0 file:bg-brand-blue file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white file:cursor-pointer hover:file:bg-brand-blue-dark disabled:cursor-not-allowed disabled:opacity-60"
            />

            <div
              role="img"
              aria-label="Vista previa de la imagen"
              className="mt-4 aspect-square w-full max-w-56 rounded-xl border border-line bg-tint bg-cover bg-center"
              style={
                imagePreview ? { backgroundImage: `url(${imagePreview})` } : undefined
              }
            />

            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="min-w-0 truncate text-sm text-muted">
                {imageFile
                  ? imageFile.name
                  : editing
                    ? "Imagen actual"
                    : "Sin imagen seleccionada"}
              </p>
              {imageFile ? (
                <button
                  type="button"
                  onClick={clearImage}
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

            {mode === "eje" ? (
              <>
                <div className="mt-4">
                  <label
                    htmlFor="eje-name"
                    className="text-sm font-medium text-foreground"
                  >
                    Nombre
                  </label>
                  <input
                    id="eje-name"
                    type="text"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    maxLength={MAX_AREA_NAME}
                    disabled={saving}
                    className="mt-2 block w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-foreground outline-none focus:border-brand-blue disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </div>

                <div className="mt-4">
                  <label
                    htmlFor="eje-description"
                    className="text-sm font-medium text-foreground"
                  >
                    Descripción (opcional)
                  </label>
                  <textarea
                    id="eje-description"
                    value={areaDescription}
                    onChange={(event) => setAreaDescription(event.target.value)}
                    maxLength={MAX_AREA_DESCRIPTION}
                    rows={4}
                    disabled={saving}
                    className="mt-2 block w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-foreground outline-none focus:border-brand-blue disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </div>
              </>
            ) : (
              <>
                <div className="mt-4">
                  <label
                    htmlFor="taller-title"
                    className="text-sm font-medium text-foreground"
                  >
                    Título
                  </label>
                  <input
                    id="taller-title"
                    type="text"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    maxLength={MAX_TITLE}
                    disabled={saving}
                    className="mt-2 block w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-foreground outline-none focus:border-brand-blue disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </div>

                <div className="mt-4">
                  <label
                    htmlFor="taller-description"
                    className="text-sm font-medium text-foreground"
                  >
                    Descripción
                  </label>
                  <textarea
                    id="taller-description"
                    value={workshopDescription}
                    onChange={(event) =>
                      setWorkshopDescription(event.target.value)
                    }
                    maxLength={MAX_DESCRIPTION}
                    rows={4}
                    disabled={saving}
                    className="mt-2 block w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-foreground outline-none focus:border-brand-blue disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </div>

                <div className="mt-4">
                  <label
                    htmlFor="taller-focus-area"
                    className="text-sm font-medium text-foreground"
                  >
                    Eje de acción
                  </label>
                  <select
                    id="taller-focus-area"
                    value={selectedFocusAreaId}
                    onChange={(event) => setFocusAreaId(event.target.value)}
                    disabled={saving || areas.length === 0}
                    className="mt-2 block w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-foreground outline-none focus:border-brand-blue disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {areas.length === 0 ? (
                      <option value="">No hay ejes de acción</option>
                    ) : (
                      areas.map((area) => (
                        <option key={area.id} value={area.id}>
                          {area.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="mt-4">
                  <label
                    htmlFor="taller-pdf-name"
                    className="text-sm font-medium text-foreground"
                  >
                    Nombre del PDF (opcional)
                  </label>
                  <input
                    id="taller-pdf-name"
                    type="text"
                    value={pdfName}
                    onChange={(event) => setPdfName(event.target.value)}
                    maxLength={MAX_PDF_NAME}
                    disabled={saving}
                    className="mt-2 block w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-foreground outline-none focus:border-brand-blue disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </div>

                <div className="mt-4">
                  <label
                    htmlFor="taller-pdf"
                    className="text-sm font-medium text-foreground"
                  >
                    Archivo PDF (opcional)
                  </label>
                  <input
                    id="taller-pdf"
                    name="pdf"
                    type="file"
                    accept="application/pdf"
                    onChange={handlePdfChange}
                    disabled={saving}
                    className="mt-2 block w-full cursor-pointer rounded-xl border border-line bg-white px-4 py-3 text-sm text-foreground file:mr-4 file:rounded-full file:border-0 file:bg-brand-blue file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white file:cursor-pointer hover:file:bg-brand-blue-dark disabled:cursor-not-allowed disabled:opacity-60"
                  />
                  <p className="mt-2 text-xs text-muted">
                    PDF hasta 10 MiB.
                    {pdfFile ? ` ${pdfFile.name}` : ""}
                  </p>

                  {hasExistingPdf && !pdfFile ? (
                    <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-line bg-white px-4 py-3">
                      <p className="min-w-0 flex-1 truncate text-sm text-muted">
                        PDF actual: {workshop?.pdfName ?? "adjunto"}
                      </p>
                      <button
                        type="button"
                        onClick={handleRemovePdf}
                        disabled={saving || removingPdf}
                        className="inline-flex items-center justify-center rounded-full border border-red-600 px-4 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-600 hover:text-white cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {removingPdf ? "Quitando..." : "Quitar PDF"}
                      </button>
                    </div>
                  ) : null}
                </div>
              </>
            )}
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
              : editing
                ? "Guardar cambios"
                : mode === "eje"
                  ? "Crear eje de acción"
                  : "Crear programa"}
          </button>
        </div>
      </form>
    </section>
  );
}

function messageForError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) {
      return "No tenés permisos para administrar ejes de acción.";
    }
    if (error.status === 409) {
      return "No se puede eliminar el eje porque tiene programas asociados.";
    }
    if (error.status === 400) {
      return "Revisá los datos ingresados e intentá de nuevo.";
    }
    if (error.status === 415) {
      return "El formato del archivo no es válido.";
    }
  }

  return "No pudimos guardar. Intentá de nuevo.";
}
