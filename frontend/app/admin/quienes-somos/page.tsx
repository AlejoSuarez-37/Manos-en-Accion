import type { Metadata } from "next";
import QuienesSomosManager from "@/components/admin/QuienesSomosManager";

export const metadata: Metadata = {
  title: "Quiénes somos | Administración | Manos en Acción",
};

export default function AdminAboutPage() {
  return <QuienesSomosManager />;
}
