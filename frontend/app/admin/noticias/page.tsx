import type { Metadata } from "next";
import NewsManager from "@/components/admin/NewsManager";

export const metadata: Metadata = {
  title: "Noticias | Administración | Manos en Acción",
};

export default function AdminNewsPage() {
  return <NewsManager />;
}
