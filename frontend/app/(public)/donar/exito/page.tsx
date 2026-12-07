import type { Metadata } from "next";
import DonationResult from "@/components/DonationResult";

export const metadata: Metadata = {
  title: "Donación recibida | Manos en Acción",
  robots: { index: false, follow: false },
};

export default function DonacionExitoPage() {
  return (
    <DonationResult
      tone="success"
      eyebrow="Donación confirmada"
      title="¡Gracias por tu aporte!"
      description="Tu donación fue procesada correctamente. Gracias a tu colaboración podemos seguir impulsando proyectos y acciones solidarias junto a la comunidad."
    />
  );
}
