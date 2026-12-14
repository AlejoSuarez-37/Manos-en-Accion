import { describe, expect, it, vi } from "vitest";
import {
  createFocusArea,
  createWorkshop,
  deleteFocusArea,
  deleteWorkshop,
  deleteWorkshopPdf,
  getFocusArea,
  getFocusAreas,
  getWorkshop,
  resolveWorkshopId,
  updateFocusArea,
  updateWorkshop,
  workshopSlug,
} from "@/lib/focus-areas";

const area = {
  id: "area-1",
  position: 1,
  name: "Educación",
  description: "Acompañamos trayectorias educativas.",
  imageUrl: "/logo.jpg",
  workshops: [],
};

const workshop = {
  id: "workshop-1",
  position: 1,
  title: "Taller de huerta",
  description: "Un espacio para aprender cultivo urbano.",
  imageUrl: "/logo.jpg",
  pdfUrl: null,
  pdfName: null,
  focusAreaId: "area-1",
};

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(body),
  } as unknown as Response;
}

describe("focus areas", () => {
  it("consulta el listado y el detalle del eje", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse([area]))
      .mockResolvedValueOnce(jsonResponse(area));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getFocusAreas()).resolves.toEqual([area]);
    await expect(getFocusArea("area-1")).resolves.toEqual(area);

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      expect.stringMatching(/\/focus-areas$/),
      expect.anything(),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      expect.stringMatching(/\/focus-areas\/area-1$/),
      expect.anything(),
    );
  });

  it("codifica el id del eje en la URL", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(area));
    vi.stubGlobal("fetch", fetchMock);

    await getFocusArea("área 1");

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/focus-areas\/%C3%A1rea%201$/),
      expect.anything(),
    );
  });

  it("consulta el detalle de un taller y codifica el id", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(workshop));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getWorkshop("taller 1")).resolves.toEqual(workshop);

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/workshops\/taller%201$/),
      expect.anything(),
    );
  });

  it("genera un slug a partir del título del taller", () => {
    expect(workshopSlug("Gastronomía con Propósito")).toBe(
      "gastronomia-con-proposito",
    );
    expect(workshopSlug("  Taller de arte  ")).toBe("taller-de-arte");
    expect(workshopSlug("Ñandú y educación")).toBe("nandu-y-educacion");
  });

  it("resuelve un taller por slug consultando el listado de ejes", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse([
        {
          ...area,
          workshops: [
            { ...workshop, title: "Gastronomía con Propósito" },
          ],
        },
      ]),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      resolveWorkshopId("gastronomia-con-proposito"),
    ).resolves.toBe(workshop.id);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/focus-areas$/),
      expect.anything(),
    );
  });

  it("resuelve un taller por id no UUID consultando el listado de ejes", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse([{ ...area, workshops: [workshop] }]));
    vi.stubGlobal("fetch", fetchMock);

    await expect(resolveWorkshopId(workshop.id)).resolves.toBe(workshop.id);
  });

  it("devuelve un UUID sin consultar la API", async () => {
    const uuid = "123e4567-e89b-42d3-a456-426614174000";
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(resolveWorkshopId(uuid)).resolves.toBe(uuid);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rechaza con 404 cuando el taller no existe", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse([area]));
    vi.stubGlobal("fetch", fetchMock);

    await expect(resolveWorkshopId("inexistente")).rejects.toMatchObject({
      name: "ApiError",
      status: 404,
    });
  });

  it("crea un eje con imagen y descripción", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(area, 201));
    vi.stubGlobal("fetch", fetchMock);
    const file = new File(["imagen"], "eje.png", { type: "image/png" });

    await expect(
      createFocusArea({ name: "Educación", description: "Descripción" }, file),
    ).resolves.toEqual(area);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/focus-areas$/);
    expect(init.method).toBe("POST");
    expect(init.body).toBeInstanceOf(FormData);
    expect((init.body as FormData).get("name")).toBe("Educación");
    expect((init.body as FormData).get("description")).toBe("Descripción");
    expect((init.body as FormData).get("image")).toBe(file);
  });

  it("omite la descripción del eje cuando es null", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(area, 201));
    vi.stubGlobal("fetch", fetchMock);
    const file = new File(["imagen"], "eje.png", { type: "image/png" });

    await createFocusArea({ name: "Sin descripción", description: null }, file);

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect((init.body as FormData).get("description")).toBeNull();
  });

  it("actualiza un eje incluyendo la posición", async () => {
    const updated = { ...area, position: 2 };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(updated));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      updateFocusArea("area-1", { position: 2 }),
    ).resolves.toEqual(updated);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/focus-areas\/area-1$/);
    expect(init.method).toBe("PATCH");
    expect((init.body as FormData).get("position")).toBe("2");
    expect((init.body as FormData).get("image")).toBeNull();
  });

  it("elimina un eje por id", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 204,
    } as Response);
    vi.stubGlobal("fetch", fetchMock);

    await expect(deleteFocusArea("area-1")).resolves.toBeUndefined();

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/focus-areas\/area-1$/);
    expect(init.method).toBe("DELETE");
  });

  it("crea un taller con imagen, PDF y nombre de PDF", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(workshop, 201));
    vi.stubGlobal("fetch", fetchMock);
    const image = new File(["imagen"], "taller.png", { type: "image/png" });
    const pdf = new File(["pdf"], "guia.pdf", { type: "application/pdf" });

    await expect(
      createWorkshop(
        {
          title: workshop.title,
          description: workshop.description,
          focusAreaId: "area-1",
          pdfName: "guia.pdf",
        },
        image,
        pdf,
      ),
    ).resolves.toEqual(workshop);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/workshops$/);
    expect(init.method).toBe("POST");
    expect(init.body).toBeInstanceOf(FormData);
    expect((init.body as FormData).get("title")).toBe(workshop.title);
    expect((init.body as FormData).get("description")).toBe(
      workshop.description,
    );
    expect((init.body as FormData).get("focusAreaId")).toBe("area-1");
    expect((init.body as FormData).get("pdfName")).toBe("guia.pdf");
    expect((init.body as FormData).get("image")).toBe(image);
    expect((init.body as FormData).get("pdf")).toBe(pdf);
  });

  it("crea un taller sin PDF", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(workshop, 201));
    vi.stubGlobal("fetch", fetchMock);
    const image = new File(["imagen"], "taller.png", { type: "image/png" });

    await createWorkshop(
      {
        title: workshop.title,
        description: workshop.description,
        focusAreaId: "area-1",
        pdfName: null,
      },
      image,
    );

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect((init.body as FormData).get("pdfName")).toBeNull();
    expect((init.body as FormData).get("pdf")).toBeNull();
  });

  it("actualiza un taller y permite cambiar de eje", async () => {
    const updated = { ...workshop, focusAreaId: "area-2" };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(updated));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      updateWorkshop("workshop-1", {
        title: workshop.title,
        focusAreaId: "area-2",
      }),
    ).resolves.toEqual(updated);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/workshops\/workshop-1$/);
    expect(init.method).toBe("PATCH");
    expect((init.body as FormData).get("title")).toBe(workshop.title);
    expect((init.body as FormData).get("focusAreaId")).toBe("area-2");
    expect((init.body as FormData).get("pdfName")).toBeNull();
  });

  it("actualiza la posición de un taller", async () => {
    const updated = { ...workshop, position: 3 };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(updated));
    vi.stubGlobal("fetch", fetchMock);

    await updateWorkshop("workshop-1", { position: 3 });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect((init.body as FormData).get("position")).toBe("3");
  });

  it("elimina un taller por id", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 204,
    } as Response);
    vi.stubGlobal("fetch", fetchMock);

    await expect(deleteWorkshop("workshop-1")).resolves.toBeUndefined();

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/workshops\/workshop-1$/);
    expect(init.method).toBe("DELETE");
  });

  it("desvincula el PDF de un taller", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 204,
    } as Response);
    vi.stubGlobal("fetch", fetchMock);

    await expect(deleteWorkshopPdf("workshop-1")).resolves.toBeUndefined();

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/workshops\/workshop-1\/pdf$/);
    expect(init.method).toBe("DELETE");
  });
});
