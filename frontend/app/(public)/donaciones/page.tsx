import type { Metadata } from "next";
import DonationsSection from "@/components/DonationsSection";

export const metadata: Metadata = {
  title: "Donaciones | Manos en Acción",
  description:
    "Colaborá con Manos en Acción. Podés donar de forma segura con Mercado Pago o elegir medios alternativos.",
};

export default function DonacionesPage() {
  return <DonationsSection />;
}
