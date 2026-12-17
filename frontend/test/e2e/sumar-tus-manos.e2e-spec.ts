import { expect, test } from "@playwright/test";
import { mockApi } from "../fixtures/api";

test("navega a la sección desde la navbar", async ({ page }) => {
  await mockApi(page);
  await page.goto("/");

  await page
    .getByRole("navigation", { name: "Navegación principal" })
    .getByRole("link", { name: "¿Cómo Sumar tus Manos?" })
    .click();

  await expect(page).toHaveURL(/\/sumar_tus_manos$/);
  await expect(
    page.getByRole("heading", { name: "Tu tiempo también transforma" }),
  ).toBeVisible();
});

test("envía la consulta de voluntariado y muestra la confirmación", async ({
  page,
}) => {
  const api = await mockApi(page);
  await page.goto("/sumar_tus_manos");

  const volunteer = page.getByRole("region", {
    name: "Quiero ser voluntario",
  });

  await volunteer.getByLabel("Correo electrónico").fill("voluntario@example.com");
  await volunteer.getByLabel("Mensaje").fill("Quiero sumarme al equipo.");
  await volunteer.getByRole("button", { name: "Enviar consulta" }).click();

  await expect(volunteer.getByRole("status")).toHaveText(
    "Tu consulta de voluntariado fue enviada correctamente.",
  );
  expect(api.volunteerRequests).toEqual([
    { email: "voluntario@example.com", message: "Quiero sumarme al equipo." },
  ]);
});

test("envía la consulta de donaciones y muestra la confirmación", async ({
  page,
}) => {
  const api = await mockApi(page);
  await page.goto("/sumar_tus_manos");

  const donation = page.getByRole("region", {
    name: "Consultas sobre donaciones",
  });

  await donation.getByLabel("Correo electrónico").fill("donante@example.com");
  await donation.getByLabel("Mensaje").fill("¿Cómo puedo donar?");
  await donation.getByRole("button", { name: "Enviar consulta" }).click();

  await expect(donation.getByRole("status")).toHaveText(
    "Tu consulta sobre donaciones fue enviada correctamente.",
  );
  expect(api.donationRequests).toEqual([
    { email: "donante@example.com", message: "¿Cómo puedo donar?" },
  ]);
});

test("muestra las tres sedes con su dirección y teléfono", async ({ page }) => {
  await mockApi(page);
  await page.goto("/sumar_tus_manos");

  const sedes = page.getByRole("region", { name: "Nuestras sedes" });

  await expect(
    sedes.getByRole("heading", { name: "Casa Manos en Acción Río Luján" }),
  ).toBeVisible();
  await expect(
    sedes.getByRole("heading", { name: "Casa Manos en Acción Luchetti" }),
  ).toBeVisible();
  await expect(
    sedes.getByRole("heading", { name: "Centro Comunitario Manzanares" }),
  ).toBeVisible();

  await expect(sedes.getByText("0230 4440753")).toBeVisible();
  await expect(sedes.getByText("0230 4443083")).toBeVisible();
  await expect(sedes.getByText("0230 4491090")).toBeVisible();
});
