import type { Metadata } from "next";
import AccountManager from "@/components/admin/AccountManager";

export const metadata: Metadata = {
  title: "Cuenta | Administración | Manos en Acción",
};

export default function AdminAccountPage() {
  return <AccountManager />;
}
