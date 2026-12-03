import { api } from "@/lib/api";

export type AuthRole = "editor" | "admin";

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: AuthRole;
};

export type LoginInput = {
  email: string;
  password: string;
};

export function login(input: LoginInput): Promise<AuthUser> {
  return api<AuthUser>("/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function getCurrentUser(): Promise<AuthUser> {
  return api<AuthUser>("/auth/me");
}

export function logout(): Promise<void> {
  return api<void>("/auth/logout", { method: "POST" });
}
