import { api } from "./api";

export interface PublicSponsor {
  id: string;
  name: string;
  websiteUrl: string | null;
  imageUrl: string;
}

export interface SponsorInput {
  name: string;
  websiteUrl: string | null;
}

export type UpdateSponsorInput = Partial<SponsorInput>;

export function getSponsors(): Promise<PublicSponsor[]> {
  return api<PublicSponsor[]>("/sponsors");
}

export function createSponsor(
  input: SponsorInput,
  image: File,
): Promise<PublicSponsor> {
  const body = new FormData();
  body.append("name", input.name);
  if (input.websiteUrl) body.append("websiteUrl", input.websiteUrl);
  body.append("image", image);

  return api<PublicSponsor>("/sponsors", { method: "POST", body });
}

export function updateSponsor(
  id: string,
  input: UpdateSponsorInput,
  image?: File | null,
): Promise<PublicSponsor> {
  const body = new FormData();
  if (input.name !== undefined) body.append("name", input.name);
  if (input.websiteUrl !== undefined) {
    body.append("websiteUrl", input.websiteUrl ?? "");
  }
  if (image) body.append("image", image);

  return api<PublicSponsor>(`/sponsors/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body,
  });
}

export function deleteSponsor(id: string): Promise<void> {
  return api<void>(`/sponsors/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
