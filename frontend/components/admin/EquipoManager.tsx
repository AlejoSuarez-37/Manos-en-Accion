"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from "react";
import { ApiError } from "@/lib/api";
import {
  createTeamMember,
  deleteTeamMember,
  getTeamMembers,
  updateTeamMember,
  type PublicTeamMember,
} from "@/lib/team";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_NAME = 120;
const MAX_ROLE = 120;

type LoadStatus = "loading" | "ready" | "error";
type Feedback = { kind: "success" | "error"; message: string } | null;

export default function EquipoManager() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef("");
  const [members, setMembers] = useState<PublicTeamMember[]>([]);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [attempt, setAttempt] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [existingImageUrl, setExistingImageUrl] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);

  useEffect(() => {
    let cancelled = false;

    getTeamMembers()
      .then((data) => {
        if (cancelled) return;
        setMembers(data);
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
        message: "La imagen debe ser JPG, PNG o WebP.",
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
    setRole("");
    setEditingId(null);
    setExistingImageUrl("");
    clearImage();
  }

  function startEdit(member: PublicTeamMember) {
    setEditingId(member.id);
    setName(member.name);
    setRole(member.role);
    setExistingImageUrl(member.imageUrl);
    clearImage();
    setFeedback(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    setFeedback(null);
    const trimmedName = name.trim();
    const trimmedRole = role.trim();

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
    if (!trimmedRole) {
      setFeedback({
        kind: "error",
        message: "El rol o cargo es obligatorio.",
      });
      return;
    }
    if (trimmedRole.length > MAX_ROLE) {
      setFeedback({
        kind: "error",
        message: "El rol no puede superar los 120 caracteres.",
      });
      return;
    }
    if (!editingId && !file) {
      setFeedback({
        kind: "error",
        message: "La imagen del miembro es obligatoria.",
      });
      return;
    }

    setSaving(true);

    try {
      if (editingId) {
        await updateTeamMember(
          editingId,
          { name: trimmedName, role: trimmedRole },
          file,
        );
        resetForm();
        setFeedback({
          kind: "success",
          message: "Miembro actualizado correctamente.",
        });
      } else {
        await createTeamMember(
          { name: trimmedName, role: trimmedRole },
          file as File,
        );
        resetForm();
        setFeedback({
          kind: "success",
          message: "Miembro agregado correctamente.",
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
              : "No pudimos guardar el miembro. Intentá de nuevo.",
        });
      }
    } finally {
      setSaving(false);
    }
  }

  function handleEditSelected() {
    const member = members.find((item) => item.id === selectedId);
    if (member) startEdit(member);
  }

  function reorder(fromId: string, toId: string) {
    if (fromId === toId) return;

    setMembers((current) => {
      const from = current.findIndex((member) => member.id === fromId);
      const to = current.findIndex((member) => member.id === toId);

      if (from < 0 || to < 0 || from === to) return current;

      const next = [...current];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
    setDirty(true);
  }

  function moveBy(id: string, direction: -1 | 1) {
    setMembers((current) => {
      const index = current.findIndex((member) => member.id === id);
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
    const snapshot = members;

    try {
      for (let index = 0; index < snapshot.length; index += 1) {
        const member = snapshot[index];
        const position = index + 1;

        if (member.position !== position) {
          await updateTeamMember(member.id, { position });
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
    if (!selectedId || deleting) return;

    setDeleting(true);
    setFeedback(null);

    try {
      await deleteTeamMember(selectedId);
      if (editingId === selectedId) {
        resetForm();
      }
      setSelectedId(null);
      setConfirmDelete(false);
      setFeedback({
        kind: "success",
        message: "Miembro eliminado correctamente.",
      });
      reload();
    } catch (error) {
      if (!handleAuthError(error)) {
        setFeedback({
          kind: "error",
          message: "No pudimos eliminar el miembro. Intentá de nuevo.",
        });
      }
    } finally {
      setDeleting(false);
    }
  }

  const busy = saving || savingOrder || deleting;
  const selectedMember = members.find((member) => member.id === selectedId);
  const imagePreview = previewUrl || existingImageUrl;

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-10 lg:px-8">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-blue">
          Panel
        </p>
        <h1 className="mt-1 font-serif text-3xl text-foreground">
          Miembros del Equipo
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Cargá y editá los integrantes del equipo, y definí el orden en que se
          muestran en la landing.
        </p>
      </header>

      <section className="mt-8 rounded-2xl border border-line bg-white p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-serif text-xl text-foreground">
              {editingId ? "Editar miembro" : "Cargar miembro"}
            </h2>
            <p className="mt-1 text-sm text-muted">
              Imagen recomendada 1000×1000 (1:1). Formatos JPG, PNG o WebP hasta
              5 MiB.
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

        <form
          onSubmit={handleSubmit}
          className="mt-5 grid gap-4 md:grid-cols-2"
        >
          <div>
            <label
              htmlFor="equipo-name"
              className="text-sm font-medium text-foreground"
            >
              Nombre
            </label>
            <input
              id="equipo-name"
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
              htmlFor="equipo-role"
              className="text-sm font-medium text-foreground"
            >
              Rol o cargo
            </label>
            <input
              id="equipo-role"
              type="text"
              value={role}
              onChange={(event) => setRole(event.target.value)}
              maxLength={MAX_ROLE}
              disabled={saving}
              className="mt-2 block w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-foreground outline-none focus:border-brand-blue disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="equipo-image"
              className="text-sm font-medium text-foreground"
            >
              Imagen del miembro
            </label>
            <input
              ref={inputRef}
              id="equipo-image"
              name="image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              disabled={saving}
              className="mt-2 block w-full cursor-pointer rounded-xl border border-line bg-white px-4 py-3 text-sm text-foreground file:mr-4 file:rounded-full file:border-0 file:bg-brand-blue file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white file:cursor-pointer hover:file:bg-brand-blue-dark disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>

          {imagePreview ? (
            <div className="flex items-center gap-3 md:col-span-2">
              <div
                role="img"
                aria-label="Vista previa de la imagen del miembro"
                className="h-20 w-20 shrink-0 rounded-full border border-line bg-tint bg-cover bg-center"
                style={{ backgroundImage: `url(${imagePreview})` }}
              />
              <div className="flex flex-col gap-2">
                <p className="text-xs text-muted">
                  {file
                    ? file.name
                    : editingId
                      ? "Imagen actual (se conserva si no elegís otra)"
                      : ""}
                </p>
                {file ? (
                  <button
                    type="button"
                    onClick={clearImage}
                    disabled={saving}
                    className="inline-flex w-fit items-center justify-center rounded-full border border-line px-4 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-tint cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Quitar imagen nueva
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center rounded-full bg-brand-blue px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving
                ? "Guardando..."
                : editingId
                  ? "Guardar cambios"
                  : "Agregar miembro"}
            </button>
          </div>
        </form>
      </section>

      <section className="mt-8 rounded-2xl border border-line bg-white p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-serif text-xl text-foreground">
              Miembros cargados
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
              onClick={handleEditSelected}
              disabled={!selectedId || busy}
              className="inline-flex items-center justify-center rounded-full border border-line px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-tint cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
            >
              Editar seleccionado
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

        {confirmDelete && selectedMember ? (
          <div
            role="alert"
            className="mt-4 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <p className="text-sm text-red-700">
              ¿Eliminar a {selectedMember.name}? La imagen también se borrará.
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
                className="aspect-square w-56 shrink-0 animate-pulse rounded-xl bg-tint"
              />
            ))}
          </div>
        ) : null}

        {status === "error" ? (
          <div className="mt-6 rounded-xl border border-line bg-background p-6 text-center">
            <p role="alert" className="text-sm text-red-600">
              No pudimos cargar los miembros del equipo.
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

        {status === "ready" && members.length === 0 ? (
          <p className="mt-6 rounded-xl border border-dashed border-line bg-background p-6 text-center text-sm text-muted">
            Todavía no hay miembros cargados.
          </p>
        ) : null}

        {status === "ready" && members.length > 0 ? (
          <ul className="mt-6 flex snap-x gap-4 overflow-x-auto pb-3">
            {members.map((member, index) => {
              const selected = member.id === selectedId;

              return (
                <li
                  key={member.id}
                  draggable={!busy}
                  onDragStart={(event) => handleDragStart(event, member.id)}
                  onDragEnter={(event) => handleDragEnter(event, member.id)}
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
                  } ${draggedId === member.id ? "opacity-60" : ""}`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(member.id);
                      setConfirmDelete(false);
                    }}
                    aria-pressed={selected}
                    aria-label={`Seleccionar miembro ${index + 1}`}
                    className="block w-56 cursor-pointer text-left"
                  >
                    <span className="relative block aspect-square w-full overflow-hidden rounded-lg bg-tint">
                      <Image
                        src={member.imageUrl}
                        alt={member.name}
                        fill
                        sizes="224px"
                        className="object-cover"
                      />
                      <span className="absolute left-2 top-2 rounded-full bg-black/65 px-2 py-0.5 text-xs font-semibold text-white">
                        {index + 1}
                      </span>
                    </span>
                    <span className="mt-2 block truncate text-sm font-semibold text-foreground">
                      {member.name}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-muted">
                      {member.role}
                    </span>
                  </button>

                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted">
                      Posición {index + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveBy(member.id, -1)}
                        disabled={index === 0 || busy}
                        aria-label={`Mover miembro ${index + 1} a la izquierda`}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-foreground transition-colors hover:border-brand-blue hover:text-brand-blue cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <ArrowLeftIcon className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveBy(member.id, 1)}
                        disabled={index === members.length - 1 || busy}
                        aria-label={`Mover miembro ${index + 1} a la derecha`}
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
