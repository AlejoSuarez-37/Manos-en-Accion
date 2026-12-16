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

export type VolunteerContactInput = {
  email: string;
  message: string;
};

export function sendVolunteerContact(input: VolunteerContactInput) {
  return api<ContactResult>("/api/contact/volunteer", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function sendDonationContact(input: VolunteerContactInput) {
  return api<ContactResult>("/api/contact/donation", {
    method: "POST",
    body: JSON.stringify(input),
  });
}
