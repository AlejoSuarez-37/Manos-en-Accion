import type { Metadata } from "next";
import EquipoManager from "@/components/admin/EquipoManager";

export const metadata: Metadata = {
  title: "Miembros del Equipo | Administración | Manos en Acción",
};

export default function AdminTeamPage() {
  return <EquipoManager />;
}
