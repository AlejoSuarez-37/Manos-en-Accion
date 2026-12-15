"use client";

import { useRouter } from "next/navigation";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { ApiError } from "@/lib/api";
import {
  updateMercadoPagoSettings,
  updateTransferSettings,
  type AdminSettings,
  type DonationTransferSettings,
  type TransferSettingsInput,
} from "@/lib/settings";

type Status = "idle" | "saving" | "success" | "error";

type Feedback = { kind: "success" | "error"; message: string } | null;

type TransferField = keyof TransferSettingsInput;

const TRANSFER_FIELDS: {
  name: TransferField;
  label: string;
  type?: string;
  maxLength: number;
  placeholder?: string;
  wide?: boolean;
}[] = [
  { name: "bankName", label: "Banco", maxLength: 120 },
  { name: "accountType", label: "Tipo de cuenta", maxLength: 80 },
  {
    name: "accountNumber",
    label: "Número de cuenta",
    maxLength: 60,
    placeholder: "0000604 6689-8",
  },
  {
    name: "cbu",
    label: "CBU / CVU",
    maxLength: 40,
    placeholder: "0070689220000000604688",
  },
  {
    name: "alias",
    label: "Alias",
    maxLength: 120,
    placeholder: "MANOS.EN.ACCION.GAL",
  },
  { name: "holder", label: "Titular", maxLength: 200, wide: true },
  {
    name: "legalName",
    label: "Razón social",
    maxLength: 200,
    wide: true,
  },
  { name: "cuit", label: "CUIT", maxLength: 20, placeholder: "30-71154835-8" },
  {
    name: "donarOnlineUrl",
    label: "URL de Donar Online",
    type: "url",
    maxLength: 2048,
    wide: true,
  },
  {
    name: "helpUrl",
    label: "URL de Help",
    type: "url",
    maxLength: 2048,
    wide: true,
  },
];

const fieldClassName =
  "mt-2 w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted/70 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/15 disabled:cursor-not-allowed disabled:opacity-60";

const buttonClassName =
  "inline-flex cursor-pointer items-center justify-center rounded-full bg-brand-blue px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark disabled:cursor-not-allowed disabled:opacity-60";

function toTransferInput(
  settings: DonationTransferSettings,
): TransferSettingsInput {
  return {
    bankName: settings.bankName ?? "",
    accountType: settings.accountType ?? "",
    accountNumber: settings.accountNumber ?? "",
    cbu: settings.cbu ?? "",
    alias: settings.alias ?? "",
    legalName: settings.legalName ?? "",
    cuit: settings.cuit ?? "",
    holder: settings.holder ?? "",
    donarOnlineUrl: settings.donarOnlineUrl ?? "",
    helpUrl: settings.helpUrl ?? "",
  };
}

function isValidUrl(value: string): boolean {
  if (!value.trim()) return true;

  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

export default function DonationSettingsForm({
  initial,
}: {
  initial: AdminSettings["donations"];
}) {
  const router = useRouter();
  const [accessToken, setAccessToken] = useState("");
  const [mercadoPago, setMercadoPago] = useState(initial.mercadoPago);
  const [mercadoPagoStatus, setMercadoPagoStatus] =
    useState<Status>("idle");
  const [mercadoPagoFeedback, setMercadoPagoFeedback] =
    useState<Feedback>(null);
  const [transfer, setTransfer] = useState<TransferSettingsInput>(
    toTransferInput(initial.transfer),
  );
  const [transferStatus, setTransferStatus] = useState<Status>("idle");
  const [transferFeedback, setTransferFeedback] = useState<Feedback>(null);

  const isSavingMercadoPago = mercadoPagoStatus === "saving";
  const isSavingTransfer = transferStatus === "saving";

  function handleTokenChange(event: ChangeEvent<HTMLInputElement>) {
    setAccessToken(event.target.value);
    if (mercadoPagoStatus !== "idle") {
      setMercadoPagoStatus("idle");
      setMercadoPagoFeedback(null);
    }
  }

  function handleTransferChange(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const { name, value } = event.target;
    setTransfer((current) => ({ ...current, [name]: value }));
    if (transferStatus !== "idle") {
      setTransferStatus("idle");
      setTransferFeedback(null);
    }
  }

  async function handleMercadoPagoSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    if (isSavingMercadoPago) return;

    const token = accessToken.trim();
    if (token.length < 20) {
      setMercadoPagoStatus("error");
      setMercadoPagoFeedback({
        kind: "error",
        message: "El access token debe tener al menos 20 caracteres.",
      });
      return;
    }

    setMercadoPagoStatus("saving");
    setMercadoPagoFeedback(null);

    try {
      await updateMercadoPagoSettings({ accessToken: token });
      setAccessToken("");
      setMercadoPago({
        configured: true,
        updatedAt: new Date().toISOString(),
        source: "database",
      });
      setMercadoPagoStatus("success");
      setMercadoPagoFeedback({
        kind: "success",
        message: "Credenciales de Mercado Pago actualizadas correctamente.",
      });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        router.replace("/login");
        return;
      }

      setMercadoPagoStatus("error");
      setMercadoPagoFeedback({
        kind: "error",
        message:
          error instanceof ApiError && error.status === 400
            ? "Revisá el access token ingresado."
            : "No pudimos guardar las credenciales. Intentá de nuevo en unos minutos.",
      });
    }
  }

  async function handleTransferSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSavingTransfer) return;

    if (
      !isValidUrl(transfer.donarOnlineUrl) ||
      !isValidUrl(transfer.helpUrl)
    ) {
      setTransferStatus("error");
      setTransferFeedback({
        kind: "error",
        message: "Las URLs deben comenzar con http:// o https://.",
      });
      return;
    }

    setTransferStatus("saving");
    setTransferFeedback(null);

    try {
      const saved = await updateTransferSettings(transfer);
      setTransfer(toTransferInput(saved));
      setTransferStatus("success");
      setTransferFeedback({
        kind: "success",
        message: "Datos de transferencia y enlaces actualizados correctamente.",
      });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        router.replace("/login");
        return;
      }

      setTransferStatus("error");
      setTransferFeedback({
        kind: "error",
        message:
          error instanceof ApiError && error.status === 400
            ? "Revisá los datos ingresados e intentá de nuevo."
            : "No pudimos guardar los datos. Intentá de nuevo en unos minutos.",
      });
    }
  }

  const mercadoPagoLabel = mercadoPago.configured
    ? "Configurada en el panel"
    : mercadoPago.source === "environment"
      ? "Usando variable de entorno"
      : "Sin configurar";

  return (
    <section className="rounded-2xl border border-line bg-white p-6">
      <h2 className="font-serif text-xl text-foreground">Donaciones</h2>
      <p className="mt-2 max-w-2xl text-sm text-muted">
        Configurá las credenciales de Mercado Pago, los datos para
        transferencia bancaria y los enlaces a medios alternativos.
      </p>

      <div className="mt-6 rounded-2xl border border-line bg-tint/30 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Mercado Pago
            </h3>
            <p className="mt-1 text-sm text-muted">
              El access token se guarda cifrado y nunca se vuelve a mostrar.
            </p>
          </div>
          <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
              mercadoPago.configured || mercadoPago.source === "environment"
                ? "border border-accent/30 bg-accent/10 text-accent"
                : "border border-line bg-white text-muted"
            }`}
          >
            {mercadoPagoLabel}
          </span>
        </div>

        {mercadoPago.updatedAt ? (
          <p className="mt-3 text-xs text-muted">
            Última actualización:{" "}
            {new Date(mercadoPago.updatedAt).toLocaleString("es-AR")}
          </p>
        ) : null}

        <form onSubmit={handleMercadoPagoSubmit} className="mt-5">
          <label
            htmlFor="settings-mercadopago-token"
            className="text-sm font-medium text-foreground"
          >
            Nuevo access token
          </label>
          <input
            id="settings-mercadopago-token"
            name="accessToken"
            type="password"
            maxLength={512}
            autoComplete="off"
            placeholder="APP_USR-..."
            value={accessToken}
            onChange={handleTokenChange}
            disabled={isSavingMercadoPago}
            className={fieldClassName}
          />
          <p className="mt-2 text-xs text-muted">
            Dejalo vacío para conservar el token actual.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-4">
            <button
              type="submit"
              disabled={isSavingMercadoPago}
              className={buttonClassName}
            >
              {isSavingMercadoPago ? "Guardando..." : "Guardar token"}
            </button>

            <p
              role={mercadoPagoStatus === "error" ? "alert" : "status"}
              aria-live="polite"
              className={`min-h-5 text-sm ${
                mercadoPagoStatus === "error"
                  ? "text-red-600"
                  : mercadoPagoStatus === "success"
                    ? "text-accent"
                    : "text-muted"
              }`}
            >
              {mercadoPagoFeedback?.message ?? ""}
            </p>
          </div>
        </form>
      </div>

      <form
        onSubmit={handleTransferSubmit}
        className="mt-6 rounded-2xl border border-line bg-tint/30 p-5"
      >
        <h3 className="text-sm font-semibold text-foreground">
          Transferencia y medios alternativos
        </h3>
        <p className="mt-1 text-sm text-muted">
          Los campos vacíos no se muestran en la sección pública de donaciones.
        </p>

        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          {TRANSFER_FIELDS.map((field) => (
            <div key={field.name} className={field.wide ? "lg:col-span-2" : ""}>
              <label
                htmlFor={`settings-${field.name}`}
                className="text-sm font-medium text-foreground"
              >
                {field.label}
              </label>
              <input
                id={`settings-${field.name}`}
                name={field.name}
                type={field.type ?? "text"}
                maxLength={field.maxLength}
                placeholder={field.placeholder}
                value={transfer[field.name]}
                onChange={handleTransferChange}
                disabled={isSavingTransfer}
                className={fieldClassName}
              />
            </div>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={isSavingTransfer}
            className={buttonClassName}
          >
            {isSavingTransfer ? "Guardando..." : "Guardar datos de donación"}
          </button>

          <p
            role={transferStatus === "error" ? "alert" : "status"}
            aria-live="polite"
            className={`min-h-5 text-sm ${
              transferStatus === "error"
                ? "text-red-600"
                : transferStatus === "success"
                  ? "text-accent"
                  : "text-muted"
            }`}
          >
            {transferFeedback?.message ?? ""}
          </p>
        </div>
      </form>
    </section>
  );
}
