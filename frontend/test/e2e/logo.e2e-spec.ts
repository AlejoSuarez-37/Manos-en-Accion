import { expect, test, type Locator, type Page } from "@playwright/test";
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

interface PngMark {
  x: number;
  y: number;
  width: number;
  height: number;
}

function makePng(width: number, height: number, mark?: PngMark): Buffer {
  const signature = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  ]);
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 6;
  const raw = Buffer.alloc((width * 4 + 1) * height);

  if (mark) {
    const maxX = Math.min(width, mark.x + mark.width);
    const maxY = Math.min(height, mark.y + mark.height);

    for (let y = Math.max(0, mark.y); y < maxY; y += 1) {
      for (let x = Math.max(0, mark.x); x < maxX; x += 1) {
        const offset = y * (width * 4 + 1) + 1 + x * 4;
        raw[offset] = 29;
        raw[offset + 1] = 78;
        raw[offset + 2] = 137;
        raw[offset + 3] = 255;
      }
    }
  }

  return Buffer.concat([
    signature,
    pngChunk("IHDR", header),
    pngChunk("IDAT", deflateSync(raw)),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

const logoBuffer = makePng(1000, 1000, {
  x: 270,
  y: 250,
  width: 460,
  height: 500,
});

const logoFile = {
  name: "logo.png",
  mimeType: "image/png",
  buffer: logoBuffer,
};

function headerLogo(page: Page): Locator {
  return page.getByRole("banner").getByAltText("Manos en Acción");
}

function footerLogo(page: Page): Locator {
  return page.getByRole("contentinfo").getByAltText("Manos en Acción");
}

async function expectDefaultLogo(page: Page) {
  for (const logo of [headerLogo(page), footerLogo(page)]) {
    await expect(logo).toHaveAttribute("src", /logo\.jpg/);
  }
}

async function expectCustomLogo(page: Page, filename: string) {
  const pattern = new RegExp(filename.replace(".", "\\."));

  for (const logo of [headerLogo(page), footerLogo(page)]) {
    await expect(logo).toHaveAttribute("src", pattern);
  }
}

test("muestra el logo predeterminado en el encabezado y el pie", async ({
  page,
}) => {
  await mockApi(page);
  await page.goto("/");

  await expectDefaultLogo(page);
});

test("muestra el logo personalizado configurado en el sitio público", async ({
  page,
}) => {
  await mockApi(page, { siteLogo: "/globe.svg" });
  await page.goto("/");

  await expectCustomLogo(page, "globe.svg");
});

test("crea, reemplaza y elimina el logo y se refleja en el sitio", async ({
  page,
}) => {
  await mockApi(page);
  await mockAuthApi(page, { authenticated: true });
  await page.goto("/admin/logo");

  await expect(
    page.getByRole("heading", { level: 1, name: "Logo del sitio" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Logo predeterminado" }),
  ).toBeVisible();
  await expect(
    page.getByText("Dimensiones recomendadas: 1000×1000 px"),
  ).toBeVisible();
  await expect(
    page.getByText(
      "Se recomienda PNG o WebP con fondo transparente: se muestra sobre fondo blanco",
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Eliminar logo" }),
  ).toHaveCount(0);

  await page.getByRole("button", { name: "Cargar logo" }).click();
  await expect(
    page.getByText("Seleccioná una imagen para el logo."),
  ).toBeVisible();

  await page.getByLabel("Archivo de imagen").setInputFiles({
    name: "logo.gif",
    mimeType: "image/gif",
    buffer: logoBuffer,
  });
  await expect(
    page.getByText("El logo debe ser JPG, PNG o WebP."),
  ).toBeVisible();

  await page.getByLabel("Archivo de imagen").setInputFiles({
    name: "logo-ancho.png",
    mimeType: "image/png",
    buffer: makePng(1000, 800),
  });
  await expect(
    page.getByText("El logo debe ser cuadrado (1:1)."),
  ).toBeVisible();

  await page.getByLabel("Archivo de imagen").setInputFiles({
    name: "logo-chico.png",
    mimeType: "image/png",
    buffer: makePng(400, 400),
  });
  await expect(
    page.getByText("El logo debe medir al menos 512×512 px."),
  ).toBeVisible();

  await page.getByLabel("Archivo de imagen").setInputFiles({
    name: "logo-vacio.png",
    mimeType: "image/png",
    buffer: makePng(1000, 1000),
  });
  await expect(
    page.getByText(
      "No pudimos procesar la imagen del logo. Probá con otra imagen.",
    ),
  ).toBeVisible();

  await page.getByLabel("Archivo de imagen").setInputFiles(logoFile);
  await expect(
    page.getByRole("img", { name: "Vista previa del nuevo logo" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Cargar logo" }).click();

  await expect(page.getByRole("status")).toContainText(
    "Logo cargado correctamente.",
  );
  await expect(
    page.getByRole("heading", { name: "Logo actual" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Guardar nuevo logo" }),
  ).toBeVisible();

  await page.getByRole("link", { name: /Volver a la página/ }).click();
  await expect(page).toHaveURL(/\/$/);
  await expectCustomLogo(page, "file.svg");

  await page.goto("/admin/logo");
  await expect(
    page.getByRole("heading", { name: "Logo actual" }),
  ).toBeVisible();
  await page.getByLabel("Archivo de imagen").setInputFiles({
    ...logoFile,
    name: "logo-nuevo.png",
  });
  await page.getByRole("button", { name: "Guardar nuevo logo" }).click();

  await expect(page.getByRole("status")).toContainText(
    "Logo actualizado correctamente.",
  );

  await page.goto("/");
  await expectCustomLogo(page, "next.svg");

  await page.goto("/admin/logo");
  await page.getByRole("button", { name: "Eliminar logo" }).click();
  await expect(
    page.getByText(
      "¿Eliminar el logo personalizado? Se restaurará el logo predeterminado.",
    ),
  ).toBeVisible();
  await page.getByRole("button", { name: "Sí, eliminar" }).click();

  await expect(page.getByRole("status")).toContainText(
    "Logo eliminado correctamente. Se restauró el logo predeterminado.",
  );
  await expect(
    page.getByRole("heading", { name: "Logo predeterminado" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Eliminar logo" }),
  ).toHaveCount(0);

  await page.goto("/");
  await expectDefaultLogo(page);
});

test("permite a un editor acceder a la gestión del logo", async ({ page }) => {
  await mockApi(page);
  await mockAuthApi(page, {
    authenticated: true,
    user: {
      id: "editor-1",
      email: "editor@example.com",
      name: "Editor",
      role: "editor",
    },
  });
  await page.goto("/admin/logo");

  await expect(
    page.getByRole("heading", { level: 1, name: "Logo del sitio" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Logo del sitio" }),
  ).toHaveAttribute("href", "/admin/logo");
  await expect(
    page.getByRole("link", { name: "Configuración" }),
  ).toHaveCount(0);
});
