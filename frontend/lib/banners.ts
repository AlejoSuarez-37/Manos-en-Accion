import { api } from "./api";

export interface PublicBanner {
  id: string;
  position: number;
  imageUrl: string;
}

export function getBanners(): Promise<PublicBanner[]> {
  return api<PublicBanner[]>("/banners");
}
