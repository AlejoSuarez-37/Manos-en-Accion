import type { Metadata } from "next";
import BannersManager from "@/components/admin/BannersManager";

export const metadata: Metadata = {
  title: "Banners | Administración | Manos en Acción",
};

export default function AdminBannersPage() {
  return <BannersManager />;
}
