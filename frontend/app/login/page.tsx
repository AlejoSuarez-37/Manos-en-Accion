import type { Metadata } from "next";
import Link from "next/link";
import LoginForm from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Ingresar | Manos en Acción",
};

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-background px-5 py-12">
      <div className="w-full max-w-md rounded-3xl border border-line bg-white p-8 shadow-sm lg:p-10">
        <Link
          href="/"
          className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-blue"
        >
          Manos en Acción
        </Link>
        <h1 className="mt-4 font-serif text-3xl text-foreground">
          Administración
        </h1>
        <p className="mt-3 text-sm text-muted">
          Ingresá con tu cuenta para acceder al panel.
        </p>

        <LoginForm />
      </div>
    </main>
  );
}
