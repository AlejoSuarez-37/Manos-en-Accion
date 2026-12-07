import { api } from "./api";

export interface PublicWorkshop {
  id: string;
  position: number;
  title: string;
  description: string;
  imageUrl: string;
  pdfUrl: string | null;
  pdfName: string | null;
  focusAreaId: string;
}

export interface PublicFocusArea {
  id: string;
  position: number;
  name: string;
  description: string | null;
  imageUrl: string;
  workshops: PublicWorkshop[];
}

export interface FocusAreaInput {
  name: string;
  description: string | null;
}

export type UpdateFocusAreaInput = Partial<FocusAreaInput> & {
  position?: number;
};

export interface WorkshopInput {
  title: string;
  description: string;
  focusAreaId: string;
  pdfName: string | null;
}

export type UpdateWorkshopInput = Partial<WorkshopInput> & {
  position?: number;
};

export function getFocusAreas(): Promise<PublicFocusArea[]> {
  return api<PublicFocusArea[]>("/focus-areas");
}

export function getFocusArea(id: string): Promise<PublicFocusArea> {
  return api<PublicFocusArea>(`/focus-areas/${encodeURIComponent(id)}`);
}

export function createFocusArea(
  input: FocusAreaInput,
  image: File,
): Promise<PublicFocusArea> {
  const body = new FormData();
  body.append("name", input.name);
  if (input.description) body.append("description", input.description);
  body.append("image", image);

  return api<PublicFocusArea>("/focus-areas", { method: "POST", body });
}

export function updateFocusArea(
  id: string,
  input: UpdateFocusAreaInput,
  image?: File | null,
): Promise<PublicFocusArea> {
  const body = new FormData();
  if (input.name !== undefined) body.append("name", input.name);
  if (input.description !== undefined) {
    body.append("description", input.description ?? "");
  }
  if (input.position !== undefined) {
    body.append("position", String(input.position));
  }
  if (image) body.append("image", image);

  return api<PublicFocusArea>(`/focus-areas/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body,
  });
}

export function deleteFocusArea(id: string): Promise<void> {
  return api<void>(`/focus-areas/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export function createWorkshop(
  input: WorkshopInput,
  image: File,
  pdf?: File | null,
): Promise<PublicWorkshop> {
  const body = new FormData();
  body.append("title", input.title);
  body.append("description", input.description);
  body.append("focusAreaId", input.focusAreaId);
  if (input.pdfName) body.append("pdfName", input.pdfName);
  body.append("image", image);
  if (pdf) body.append("pdf", pdf);

  return api<PublicWorkshop>("/workshops", { method: "POST", body });
}

export function updateWorkshop(
  id: string,
  input: UpdateWorkshopInput,
  image?: File | null,
  pdf?: File | null,
): Promise<PublicWorkshop> {
  const body = new FormData();
  if (input.title !== undefined) body.append("title", input.title);
  if (input.description !== undefined) {
    body.append("description", input.description);
  }
  if (input.focusAreaId !== undefined) {
    body.append("focusAreaId", input.focusAreaId);
  }
  if (input.pdfName) body.append("pdfName", input.pdfName);
  if (input.position !== undefined) {
    body.append("position", String(input.position));
  }
  if (image) body.append("image", image);
  if (pdf) body.append("pdf", pdf);

  return api<PublicWorkshop>(`/workshops/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body,
  });
}

export function deleteWorkshop(id: string): Promise<void> {
  return api<void>(`/workshops/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export function deleteWorkshopPdf(id: string): Promise<void> {
  return api<void>(`/workshops/${encodeURIComponent(id)}/pdf`, {
    method: "DELETE",
  });
}
