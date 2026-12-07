import { api } from "./api";

export type CreateMercadoPagoPreferenceInput = {
  amount: number;
};

export type MercadoPagoPreference = {
  init_point: string;
  preference_id: string;
};

export function createMercadoPagoPreference(
  input: CreateMercadoPagoPreferenceInput,
): Promise<MercadoPagoPreference> {
  return api<MercadoPagoPreference>("/api/donations/mercadopago/preference", {
    method: "POST",
    body: JSON.stringify(input),
  });
}
