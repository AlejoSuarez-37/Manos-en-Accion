import type { Metadata } from "next";
import RedesManager from "@/components/admin/RedesManager";

export const metadata: Metadata = {
  title: "Redes sociales | Administración | Manos en Acción",
};

export default function AdminRedesPage() {
  return <RedesManager />;
}
