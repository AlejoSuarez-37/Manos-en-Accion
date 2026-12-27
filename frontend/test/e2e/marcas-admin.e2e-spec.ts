import { expect, test } from "@playwright/test";
import { deflateSync } from "node:zlib";
import { mockApi, mockAuthApi } from "../fixtures/api";

function crc32(data: Buffer): number {
  let crc = 0xffffffff;

  for (const byte of data) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }

  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const typeBytes = Buffer.from(type, "ascii");
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(Buffer.concat([typeBytes, data])), 0);
  return Buffer.concat([length, typeBytes, data, checksum]);
}

function makeSponsorPng(): Buffer {
  const width = 1024;
  const height = 1024;
  const signature = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  ]);
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 6;
  const raw = Buffer.alloc((width * 4 + 1) * height);

  for (let y = 392; y < 632; y += 1) {
    for (let x = 97; x < 927; x += 1) {
      const offset = y * (width * 4 + 1) + 1 + x * 4;
      raw[offset] = 29;
      raw[offset + 1] = 78;
      raw[offset + 2] = 137;
      raw[offset + 3] = 255;
    }
  }

  return Buffer.concat([
    signature,
    pngChunk("IHDR", header),
    pngChunk("IDAT", deflateSync(raw)),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

const logoBuffer = makeSponsorPng();

test("crea, edita y elimina marcas desde el panel dedicado", async ({
  page,
}) => {
  await mockApi(page);
  await mockAuthApi(page, { authenticated: true });
  await page.goto("/admin/banners");

  await page.getByRole("link", { name: "Nuestros Padrinos" }).click();

  await expect(page).toHaveURL(/\/admin\/marcas$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Marcas y patrocinadores" }),
  ).toBeVisible();
  await expect(
    page.getByText("Dimensiones recomendadas: 1000×500 px (2:1)"),
  ).toBeVisible();

  await page.getByLabel("Nombre", { exact: true }).fill("Marca Nueva");
  await page
    .getByLabel("Sitio web (opcional)")
    .fill("https://example.com/marca");
  await page.getByLabel("Logo de la marca").setInputFiles({
    name: "marca.png",
    mimeType: "image/png",
    buffer: logoBuffer,
  });
  await expect(
    page.getByRole("img", { name: "Vista previa del logo" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Agregar marca" }).click();

  await expect(page.getByRole("status")).toContainText(
    "Marca agregada correctamente.",
  );
  await expect(
    page.getByRole("button", { name: "Seleccionar marca Marca Nueva" }),
  ).toBeVisible();

  await page
    .getByRole("button", { name: "Seleccionar marca Marca Nueva" })
    .click();
  await page
    .getByRole("button", { name: "Editar seleccionado" })
    .click();

  await page.getByLabel("Nombre", { exact: true }).fill("Marca Editada");
  await page.getByRole("button", { name: "Guardar cambios" }).click();

  await expect(page.getByRole("status")).toContainText(
    "Marca actualizada correctamente.",
  );
  await expect(
    page.getByRole("button", { name: "Seleccionar marca Marca Editada" }),
  ).toBeVisible();

  await page
    .getByRole("button", { name: "Seleccionar marca Marca Editada" })
    .click();
  await page
    .getByRole("button", { name: "Eliminar seleccionado" })
    .click();
  await page.getByRole("button", { name: "Sí, eliminar" }).click();

  await expect(page.getByRole("status")).toContainText(
    "Marca eliminada correctamente.",
  );
  await expect(
    page.getByRole("button", { name: "Seleccionar marca Marca Editada" }),
  ).toHaveCount(0);
});

test("el panel de banners ya no muestra el selector de marcas", async ({
  page,
}) => {
  await mockApi(page);
  await mockAuthApi(page, { authenticated: true });
  await page.goto("/admin/banners");

  await expect(
    page.getByRole("heading", { level: 1, name: "Banners" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Seleccionar banner 1" }),
  ).toBeVisible();
  await expect(page.getByRole("tab")).toHaveCount(0);
  await expect(
    page.getByRole("heading", { level: 1, name: "Marcas y patrocinadores" }),
  ).toHaveCount(0);
});
