"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { ApiError } from "@/lib/api";
import { getCurrentUser, type AuthUser } from "@/lib/auth";
import AdminSidebar from "./AdminSidebar";

const AdminUserContext = createContext<AuthUser | null>(null);

export function useAdminUser(): AuthUser | null {
  return useContext(AdminUserContext);
}

type Status = "loading" | "ready" | "error";

export default function AdminShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("loading");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    getCurrentUser()
      .then((currentUser) => {
        if (active) {
          setUser(currentUser);
          setStatus("ready");
        }
      })
      .catch((error) => {
        if (!active) return;

        if (error instanceof ApiError && error.status === 401) {
          router.replace("/login");
          return;
        }

        setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [router, attempt]);

  function retry() {
    setStatus("loading");
    setAttempt((current) => current + 1);
  }

  if (status === "loading") {
    return <div className="min-h-screen" />;
  }

  if (status === "error") {
    return (
      <main className="flex min-h-screen flex-1 items-center justify-center bg-background px-5 py-12">
        <div className="w-full max-w-md rounded-2xl border border-line bg-white p-8 text-center">
          <p role="alert" className="text-sm text-red-600">
            No pudimos verificar tu sesión.
          </p>
          <button
            type="button"
            onClick={retry}
            className="mt-5 inline-flex items-center justify-center rounded-full bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark"
          >
            Reintentar
          </button>
        </div>
      </main>
    );
  }

  return (
    <AdminUserContext.Provider value={user}>
      <div className="flex min-h-screen w-full flex-col lg:flex-row">
        {user ? <AdminSidebar role={user.role} /> : null}
        <main className="min-w-0 flex-1 bg-background">{children}</main>
      </div>
    </AdminUserContext.Provider>
  );
}
