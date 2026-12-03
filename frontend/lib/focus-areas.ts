import { api } from "./api";

export interface PublicWorkshop {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  pdfUrl: string | null;
  pdfName: string | null;
  focusAreaId: string;
}

export interface PublicFocusArea {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string;
  workshops: PublicWorkshop[];
}

export function getFocusAreas(): Promise<PublicFocusArea[]> {
  return api<PublicFocusArea[]>("/focus-areas");
}

export function getFocusArea(id: string): Promise<PublicFocusArea> {
  return api<PublicFocusArea>(`/focus-areas/${encodeURIComponent(id)}`);
}
