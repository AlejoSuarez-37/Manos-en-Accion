import { api } from "./api";

export const DEFAULT_SITE_LOGO = "/logo.jpg";

export interface PublicSiteLogo {
  imageUrl: string | null;
  updatedAt: string | null;
}

export function getSiteLogo(): Promise<PublicSiteLogo> {
  return api<PublicSiteLogo>("/site-logo", { cache: "no-store" });
}

export function createSiteLogo(image: File): Promise<PublicSiteLogo> {
  const body = new FormData();
  body.append("image", image);

  return api<PublicSiteLogo>("/site-logo", { method: "POST", body });
}

export function updateSiteLogo(image: File): Promise<PublicSiteLogo> {
  const body = new FormData();
  body.append("image", image);

  return api<PublicSiteLogo>("/site-logo", { method: "PATCH", body });
}

export function deleteSiteLogo(): Promise<void> {
  return api<void>("/site-logo", { method: "DELETE" });
}
