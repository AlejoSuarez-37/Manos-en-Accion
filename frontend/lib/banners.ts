import { api } from "./api";

export interface PublicBanner {
  id: string;
  position: number;
  imageUrl: string;
}

export function getBanners(): Promise<PublicBanner[]> {
  return api<PublicBanner[]>("/banners");
}

export function createBanner(file: File): Promise<PublicBanner> {
  const body = new FormData();
  body.append("image", file);

  return api<PublicBanner>("/banners", { method: "POST", body });
}

export function updateBannerPosition(
  id: string,
  position: number,
): Promise<PublicBanner> {
  const body = new FormData();
  body.append("position", String(position));

  return api<PublicBanner>(`/banners/${id}`, { method: "PATCH", body });
}

export function deleteBanner(id: string): Promise<void> {
  return api<void>(`/banners/${id}`, { method: "DELETE" });
}
