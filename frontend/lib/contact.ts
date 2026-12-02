import { api } from "./api";

export type CorporateContactInput = {
  email: string;
  title: string;
  message: string;
};

export type ContactResult = {
  message: string;
};

export function sendCorporateContact(input: CorporateContactInput) {
  return api<ContactResult>("/api/contact/corporate", {
    method: "POST",
    body: JSON.stringify(input),
  });
}
