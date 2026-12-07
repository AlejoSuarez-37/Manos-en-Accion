import type { Metadata } from "next";
import DonationResult from "@/components/DonationResult";

export const metadata: Metadata = {
  title: "Donación no completada | Manos en Acción",
  robots: { index: false, follow: false },
};

export default function DonacionErrorPage() {
  return (
    <DonationResult
      tone="error"
      eyebrow="Donación no completada"
      title="No pudimos completar la donación"
      description="El pago no se completó o fue cancelado. Si querés, podés intentarlo nuevamente o elegir otro medio de colaboración."
    />
  );
}
