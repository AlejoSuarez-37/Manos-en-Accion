import type { Metadata } from "next";
import EjesManager from "@/components/admin/EjesManager";

export const metadata: Metadata = {
  title: "Ejes de Acción | Administración | Manos en Acción",
};

export default function AdminFocusAreasPage() {
  return <EjesManager />;
}
