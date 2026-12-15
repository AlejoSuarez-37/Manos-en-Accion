import { api } from "./api";

export type AdminUser = {
  id: string;
  email: string;
  name: string;
  role: "editor" | "admin";
};

export type CreateEditorInput = {
  name: string;
  email: string;
  password: string;
};

export type UpdateEditorInput = {
  name?: string;
  email?: string;
  password?: string;
};

export function getUsers(): Promise<AdminUser[]> {
  return api<AdminUser[]>("/users");
}

export function createEditor(input: CreateEditorInput): Promise<AdminUser> {
  return api<AdminUser>("/users", {
    method: "POST",
    body: JSON.stringify({ ...input, role: "editor" }),
  });
}

export function updateEditor(
  id: string,
  input: UpdateEditorInput,
): Promise<AdminUser> {
  return api<AdminUser>(`/users/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function deleteEditor(id: string): Promise<void> {
  return api<void>(`/users/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export function resetEditorPassword(id: string): Promise<{
  temporaryPassword: string;
}> {
  return api<{ temporaryPassword: string }>(
    `/users/${encodeURIComponent(id)}/password/reset`,
    { method: "POST" },
  );
}
