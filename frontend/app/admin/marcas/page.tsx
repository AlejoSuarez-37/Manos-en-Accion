import type { Metadata } from "next";
import SponsorsManager from "@/components/admin/SponsorsManager";

export const metadata: Metadata = {
  title: "Marcas y Patrocinadores | Administración | Manos en Acción",
};

export default function AdminMarcasPage() {
  return <SponsorsManager />;
}
