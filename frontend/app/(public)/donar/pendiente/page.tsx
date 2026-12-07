import type { Metadata } from "next";
import DonationResult from "@/components/DonationResult";

export const metadata: Metadata = {
  title: "Donación pendiente | Manos en Acción",
  robots: { index: false, follow: false },
};

export default function DonacionPendientePage() {
  return (
    <DonationResult
      tone="warning"
      eyebrow="Donación pendiente"
      title="Tu donación está en proceso"
      description="Recibimos la operación, pero el pago todavía está pendiente de confirmación. Cuando se acredite, la donación quedará completada."
    />
  );
}
