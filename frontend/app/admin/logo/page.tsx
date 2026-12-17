import type { Metadata } from "next";
import SiteLogoManager from "@/components/admin/SiteLogoManager";

export const metadata: Metadata = {
  title: "Logo del sitio | Administración | Manos en Acción",
};

export default function AdminLogoPage() {
  return <SiteLogoManager />;
}
