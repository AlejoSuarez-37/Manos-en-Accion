import type { Metadata } from "next";
import SumarTusManosSection from "@/components/SumarTusManosSection";

export const metadata: Metadata = {
  title: "Cómo sumar tus manos | Manos en Acción",
  description:
    "Sumate como voluntario o consultá sobre donaciones. Conocé las sedes de Manos en Acción.",
};

export default function SumarTusManosPage() {
  return <SumarTusManosSection />;
}
