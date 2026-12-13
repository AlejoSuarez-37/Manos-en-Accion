import type { Metadata } from "next";
import BannersTabs from "@/components/admin/BannersTabs";

export const metadata: Metadata = {
  title: "Banners y Marcas | Administración | Manos en Acción",
};

export default function AdminBannersPage() {
  return <BannersTabs />;
}
