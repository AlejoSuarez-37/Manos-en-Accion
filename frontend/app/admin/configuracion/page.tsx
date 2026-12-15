import type { Metadata } from "next";
import ConfiguracionManager from "@/components/admin/ConfiguracionManager";

export const metadata: Metadata = {
  title: "Configuración | Administración | Manos en Acción",
};

export default function AdminSettingsPage() {
  return <ConfiguracionManager />;
}
