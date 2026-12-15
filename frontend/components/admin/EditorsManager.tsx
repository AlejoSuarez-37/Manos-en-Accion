"use client";

import { useRouter } from "next/navigation";
import {
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { ApiError } from "@/lib/api";
import {
  createEditor,
  deleteEditor,
  getUsers,
  resetEditorPassword,
  updateEditor,
  type AdminUser,
} from "@/lib/users";

type LoadStatus = "loading" | "ready" | "error";
type Feedback = { kind: "success" | "error"; message: string } | null;

const fieldClassName =
  "mt-2 w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted/70 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/15 disabled:cursor-not-allowed disabled:opacity-60";

const buttonClassName =
  "inline-flex cursor-pointer items-center justify-center rounded-full bg-brand-blue px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButtonClassName =
  "inline-flex cursor-pointer items-center justify-center rounded-full border border-line px-4 py-2 text-xs font-semibold text-brand-blue transition-colors hover:border-brand-blue/30 hover:bg-tint disabled:cursor-not-allowed disabled:opacity-60";

function validatePassword(password: string): string | null {
  if (password.length < 12) {
    return "La contraseña debe tener al menos 12 caracteres.";
  }
  if (password.length > 128) {
    return "La contraseña no puede superar los 128 caracteres.";
  }
  return null;
}

export default function EditorsManager() {
  const router = useRouter();
  const [editors, setEditors] = useState<AdminUser[]>([]);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [attempt, setAttempt] = useState(0);
  const [createName, setCreateName] = useState("");
  const [createEmail, setCreateEmail] = useState("");
  const [createPassword, setCreatePassword] = useState("");
  const [creating, setCreating] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [resettingId, setResettingId] = useState<string | null>(null);
  const [resetResult, setResetResult] = useState<{
    id: string;
    password: string;
  } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;

    getUsers()
      .then((users) => {
        if (cancelled) return;
        setEditors(users.filter((user) => user.role === "editor"));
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

  function handleAuthError(error: unknown): boolean {
    if (error instanceof ApiError && error.status === 401) {
      router.replace("/login");
      return true;
    }
    return false;
  }

  function retry() {
    setStatus("loading");
    setAttempt((current) => current + 1);
  }

  function clearFeedback() {
    setFeedback(null);
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (creating) return;

    const name = createName.trim();
    const email = createEmail.trim();
    const password = createPassword;

    if (!name || !email) {
      setFeedback({
        kind: "error",
        message: "Completá el nombre y el correo del editor.",
      });
      return;
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      setFeedback({ kind: "error", message: passwordError });
      return;
    }

    setCreating(true);
    clearFeedback();

    try {
      const created = await createEditor({ name, email, password });
      setEditors((current) => [...current, created]);
      setCreateName("");
      setCreateEmail("");
      setCreatePassword("");
      setFeedback({
        kind: "success",
        message: `Editor ${created.name} creado correctamente.`,
      });
    } catch (error) {
      if (handleAuthError(error)) return;

      setFeedback({
        kind: "error",
        message:
          error instanceof ApiError && error.status === 409
            ? "Ya existe un usuario con ese correo."
            : error instanceof ApiError && error.status === 400
              ? "Revisá los datos ingresados e intentá de nuevo."
              : "No pudimos crear el editor. Intentá de nuevo en unos minutos.",
      });
    } finally {
      setCreating(false);
    }
  }

  function startEditing(editor: AdminUser) {
    setEditingId(editor.id);
    setEditName(editor.name);
    setEditEmail(editor.email);
    setEditPassword("");
    setResetResult(null);
    setConfirmDeleteId(null);
    clearFeedback();
  }

  function cancelEditing() {
    setEditingId(null);
    setEditName("");
    setEditEmail("");
    setEditPassword("");
  }

  async function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingId || saving) return;

    const name = editName.trim();
    const email = editEmail.trim();

    if (!name || !email) {
      setFeedback({
        kind: "error",
        message: "Completá el nombre y el correo del editor.",
      });
      return;
    }

    if (editPassword) {
      const passwordError = validatePassword(editPassword);
      if (passwordError) {
        setFeedback({ kind: "error", message: passwordError });
        return;
      }
    }

    setSaving(true);
    clearFeedback();

    try {
      const updated = await updateEditor(editingId, {
        name,
        email,
        ...(editPassword ? { password: editPassword } : {}),
      });
      setEditors((current) =>
        current.map((editor) =>
          editor.id === updated.id ? updated : editor,
        ),
      );
      cancelEditing();
      setFeedback({
        kind: "success",
        message: editPassword
          ? "Editor actualizado y sesiones cerradas por el cambio de contraseña."
          : "Editor actualizado correctamente.",
      });
    } catch (error) {
      if (handleAuthError(error)) return;

      setFeedback({
        kind: "error",
        message:
          error instanceof ApiError && error.status === 409
            ? "Ya existe otro usuario con ese correo."
            : error instanceof ApiError && error.status === 400
              ? "Revisá los datos ingresados e intentá de nuevo."
              : "No pudimos actualizar el editor. Intentá de nuevo en unos minutos.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleResetPassword(editor: AdminUser) {
    if (resettingId) return;

    setResettingId(editor.id);
    setResetResult(null);
    setCopied(false);
    clearFeedback();

    try {
      const result = await resetEditorPassword(editor.id);
      setResetResult({ id: editor.id, password: result.temporaryPassword });
      setFeedback({
        kind: "success",
        message:
          "Contraseña temporal generada. Se cerraron todas sus sesiones activas.",
      });
    } catch (error) {
      if (handleAuthError(error)) return;

      setFeedback({
        kind: "error",
        message:
          "No pudimos restablecer la contraseña. Intentá de nuevo en unos minutos.",
      });
    } finally {
      setResettingId(null);
    }
  }

  async function handleDelete(editor: AdminUser) {
    if (deletingId) return;

    setDeletingId(editor.id);
    clearFeedback();

    try {
      await deleteEditor(editor.id);
      setEditors((current) => current.filter((item) => item.id !== editor.id));
      if (editingId === editor.id) cancelEditing();
      if (resetResult?.id === editor.id) setResetResult(null);
      setConfirmDeleteId(null);
      setFeedback({
        kind: "success",
        message: `Editor ${editor.name} eliminado correctamente.`,
      });
    } catch (error) {
      if (handleAuthError(error)) return;

      setFeedback({
        kind: "error",
        message:
          "No pudimos eliminar el editor. Intentá de nuevo en unos minutos.",
      });
    } finally {
      setDeletingId(null);
    }
  }

  async function copyTemporaryPassword() {
    if (!resetResult) return;

    try {
      await navigator.clipboard.writeText(resetResult.password);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="rounded-2xl border border-line bg-white p-6">
      <h2 className="font-serif text-xl text-foreground">Editores</h2>
      <p className="mt-2 max-w-2xl text-sm text-muted">
        Creá y administrá las cuentas con rol editor. Solo vos, como
        administrador, podés gestionar esta sección.
      </p>

      <form
        onSubmit={handleCreate}
        className="mt-6 rounded-2xl border border-line bg-tint/30 p-5"
      >
        <h3 className="text-sm font-semibold text-foreground">Nuevo editor</h3>

        <div className="mt-4 grid gap-5 lg:grid-cols-3">
          <div>
            <label
              htmlFor="editor-create-name"
              className="text-sm font-medium text-foreground"
            >
              Nombre
            </label>
            <input
              id="editor-create-name"
              name="name"
              type="text"
              required
              maxLength={120}
              value={createName}
              onChange={(event: ChangeEvent<HTMLInputElement>) => {
                setCreateName(event.target.value);
                clearFeedback();
              }}
              disabled={creating}
              className={fieldClassName}
            />
          </div>

          <div>
            <label
              htmlFor="editor-create-email"
              className="text-sm font-medium text-foreground"
            >
              Correo electrónico
            </label>
            <input
              id="editor-create-email"
              name="email"
              type="email"
              required
              maxLength={254}
              value={createEmail}
              onChange={(event: ChangeEvent<HTMLInputElement>) => {
                setCreateEmail(event.target.value);
                clearFeedback();
              }}
              disabled={creating}
              className={fieldClassName}
            />
          </div>

          <div>
            <label
              htmlFor="editor-create-password"
              className="text-sm font-medium text-foreground"
            >
              Contraseña
            </label>
            <input
              id="editor-create-password"
              name="password"
              type="password"
              required
              minLength={12}
              maxLength={128}
              autoComplete="new-password"
              value={createPassword}
              onChange={(event: ChangeEvent<HTMLInputElement>) => {
                setCreatePassword(event.target.value);
                clearFeedback();
              }}
              disabled={creating}
              className={fieldClassName}
            />
            <p className="mt-2 text-xs text-muted">Entre 12 y 128 caracteres.</p>
          </div>
        </div>

        <div className="mt-4">
          <button
            type="submit"
            disabled={creating}
            className={buttonClassName}
          >
            {creating ? "Creando..." : "Crear editor"}
          </button>
        </div>
      </form>

      {feedback ? (
        <p
          role={feedback.kind === "error" ? "alert" : "status"}
          aria-live="polite"
          className={`mt-5 text-sm ${
            feedback.kind === "error" ? "text-red-600" : "text-accent"
          }`}
        >
          {feedback.message}
        </p>
      ) : null}

      {resetResult ? (
        <div className="mt-5 rounded-2xl border border-accent/30 bg-accent/10 p-5">
          <p className="text-sm font-semibold text-foreground">
            Contraseña temporal
          </p>
          <p className="mt-1 text-sm text-muted">
            Se muestra una sola vez. Copiala y compartila con el editor.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <code className="break-all rounded-xl border border-line bg-white px-4 py-2 text-sm text-foreground">
              {resetResult.password}
            </code>
            <button
              type="button"
              onClick={copyTemporaryPassword}
              className={secondaryButtonClassName}
            >
              {copied ? "Copiada" : "Copiar contraseña"}
            </button>
          </div>
        </div>
      ) : null}

      <div className="mt-6">
        {status === "loading" ? (
          <p className="text-sm text-muted">Cargando editores...</p>
        ) : null}

        {status === "error" ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4">
            <p role="alert" className="text-sm text-red-700">
              No pudimos cargar los editores.
            </p>
            <button
              type="button"
              onClick={retry}
              className={`${secondaryButtonClassName} mt-3`}
            >
              Reintentar
            </button>
          </div>
        ) : null}

        {status === "ready" && editors.length === 0 ? (
          <p className="text-sm text-muted">
            Todavía no hay editores creados.
          </p>
        ) : null}

        {status === "ready" && editors.length > 0 ? (
          <ul className="flex flex-col gap-3">
            {editors.map((editor) => (
              <li
                key={editor.id}
                className="rounded-2xl border border-line p-4"
              >
                {editingId === editor.id ? (
                  <form onSubmit={handleUpdate} className="flex flex-col gap-4">
                    <div className="grid gap-4 lg:grid-cols-3">
                      <div>
                        <label
                          htmlFor={`editor-edit-name-${editor.id}`}
                          className="text-sm font-medium text-foreground"
                        >
                          Nombre
                        </label>
                        <input
                          id={`editor-edit-name-${editor.id}`}
                          name="name"
                          type="text"
                          required
                          maxLength={120}
                          value={editName}
                          onChange={(event) =>
                            setEditName(event.target.value)
                          }
                          disabled={saving}
                          className={fieldClassName}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`editor-edit-email-${editor.id}`}
                          className="text-sm font-medium text-foreground"
                        >
                          Correo electrónico
                        </label>
                        <input
                          id={`editor-edit-email-${editor.id}`}
                          name="email"
                          type="email"
                          required
                          maxLength={254}
                          value={editEmail}
                          onChange={(event) =>
                            setEditEmail(event.target.value)
                          }
                          disabled={saving}
                          className={fieldClassName}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`editor-edit-password-${editor.id}`}
                          className="text-sm font-medium text-foreground"
                        >
                          Nueva contraseña (opcional)
                        </label>
                        <input
                          id={`editor-edit-password-${editor.id}`}
                          name="password"
                          type="password"
                          minLength={12}
                          maxLength={128}
                          autoComplete="new-password"
                          value={editPassword}
                          onChange={(event) =>
                            setEditPassword(event.target.value)
                          }
                          disabled={saving}
                          className={fieldClassName}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <button
                        type="submit"
                        disabled={saving}
                        className={secondaryButtonClassName}
                      >
                        {saving ? "Guardando..." : "Guardar cambios"}
                      </button>
                      <button
                        type="button"
                        onClick={cancelEditing}
                        disabled={saving}
                        className={secondaryButtonClassName}
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="font-semibold text-foreground">
                        {editor.name}
                      </p>
                      <p className="mt-1 break-all text-sm text-muted">
                        {editor.email}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => startEditing(editor)}
                        className={secondaryButtonClassName}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleResetPassword(editor)}
                        disabled={resettingId === editor.id}
                        className={secondaryButtonClassName}
                      >
                        {resettingId === editor.id
                          ? "Generando..."
                          : "Restablecer contraseña"}
                      </button>
                      {confirmDeleteId === editor.id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleDelete(editor)}
                            disabled={deletingId === editor.id}
                            className="inline-flex cursor-pointer items-center justify-center rounded-full bg-red-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {deletingId === editor.id
                              ? "Eliminando..."
                              : "Confirmar baja"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            disabled={deletingId === editor.id}
                            className={secondaryButtonClassName}
                          >
                            Cancelar
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDeleteId(editor.id);
                            clearFeedback();
                          }}
                          className={secondaryButtonClassName}
                        >
                          Eliminar
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
