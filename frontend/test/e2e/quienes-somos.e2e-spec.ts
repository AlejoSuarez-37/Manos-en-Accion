import { expect, test } from "@playwright/test";
import { mockApi, mockAuthApi } from "../fixtures/api";

const whoWeAreSeed =
  "Somos una asociación civil que acompaña a las comunidades.";
const missionSeed =
  "Acompañamos trayectorias con programas educativos y productivos.";
const visionSeed =
  "Construimos oportunidades para que cada persona despliegue su potencial.";

test("muestra la información institucional arriba del equipo en la home", async ({
  page,
}) => {
  await mockApi(page);
  await page.goto("/");

  const nav = page.getByRole("navigation", {
    name: "Navegación principal",
  });
  await nav.getByRole("link", { name: "¿Quiénes somos?" }).click();

  await expect(page).toHaveURL(/\/#quienes-somos$/);
  const section = page.locator("#quienes-somos");
  await expect(section).toBeVisible();
  await expect(section.getByText(whoWeAreSeed)).toBeVisible();
  await expect(section.getByText(missionSeed)).toBeVisible();
  await expect(section.getByText(visionSeed)).toBeVisible();
  await expect(section.getByText("Ana Pérez")).toBeVisible();

  const order = await section.evaluate((element, seeds) => {
    const text = element.textContent ?? "";
    return {
      whoWeAre: text.indexOf(seeds.whoWeAre),
      mission: text.indexOf(seeds.mission),
      vision: text.indexOf(seeds.vision),
      team: text.indexOf("Nuestro equipo"),
      member: text.indexOf("Ana Pérez"),
    };
  }, {
    whoWeAre: whoWeAreSeed,
    mission: missionSeed,
    vision: visionSeed,
  });

  expect(order.whoWeAre).toBeGreaterThanOrEqual(0);
  expect(order.whoWeAre).toBeLessThan(order.mission);
  expect(order.mission).toBeLessThan(order.vision);
  expect(order.vision).toBeLessThan(order.team);
  expect(order.team).toBeLessThan(order.member);
});

test("permite editar la información institucional y se refleja en la home", async ({
  page,
}) => {
  await mockApi(page);
  await mockAuthApi(page, { authenticated: true });
  await page.goto("/admin/quienes-somos");

  await expect(
    page.getByRole("heading", { level: 1, name: "Quiénes somos" }),
  ).toBeVisible();
  await expect(page.getByLabel("Quiénes somos")).toHaveValue(whoWeAreSeed);
  await expect(page.getByLabel("Nuestra misión")).toHaveValue(missionSeed);
  await expect(page.getByLabel("Nuestra visión")).toHaveValue(visionSeed);

  const updatedWhoWeAre =
    "Somos una red comunitaria que trabaja junto a los barrios.";
  const updatedMission =
    "Impulsamos proyectos que generan oportunidades reales.";
  const updatedVision =
    "Soñamos con comunidades con acceso a educación y trabajo digno.";

  await page.getByLabel("Quiénes somos").fill(updatedWhoWeAre);
  await page.getByLabel("Nuestra misión").fill(updatedMission);
  await page.getByLabel("Nuestra visión").fill(updatedVision);
  await page.getByRole("button", { name: "Guardar cambios" }).click();

  await expect(
    page.getByText("Información institucional actualizada correctamente."),
  ).toBeVisible();

  await page.getByRole("link", { name: /Volver a la página/ }).click();
  await expect(page).toHaveURL(/\/$/);
  const section = page.locator("#quienes-somos");
  await expect(section.getByText(updatedWhoWeAre)).toBeVisible();
  await expect(section.getByText(updatedMission)).toBeVisible();
  await expect(section.getByText(updatedVision)).toBeVisible();
  await expect(section.getByText("Ana Pérez")).toBeVisible();
});

test("permite crear y eliminar la información institucional", async ({
  page,
}) => {
  await mockApi(page, { emptyMissionVision: true });
  await mockAuthApi(page, { authenticated: true });
  await page.goto("/admin/quienes-somos");

  await expect(
    page.getByRole("heading", {
      name: "Crear información institucional",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Eliminar información" }),
  ).toHaveCount(0);

  await page.getByRole("button", { name: "Crear información" }).click();
  await expect(
    page.getByText("Completá los tres textos institucionales."),
  ).toBeVisible();

  await page
    .getByLabel("Quiénes somos")
    .fill("Información inicial sobre la organización.");
  await page
    .getByLabel("Nuestra misión")
    .fill("Misión inicial de la organización.");
  await page
    .getByLabel("Nuestra visión")
    .fill("Visión inicial de la organización.");
  await page.getByRole("button", { name: "Crear información" }).click();

  await expect(
    page.getByText("Información institucional creada correctamente."),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "Editar información institucional",
    }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Eliminar información" }).click();
  await expect(
    page.getByText(/¿Eliminar la información institucional\?/),
  ).toBeVisible();
  await page.getByRole("button", { name: "Sí, eliminar" }).click();

  await expect(
    page.getByText("Información institucional eliminada correctamente."),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "Crear información institucional",
    }),
  ).toBeVisible();
  await expect(page.getByLabel("Quiénes somos")).toHaveValue("");
  await expect(page.getByLabel("Nuestra misión")).toHaveValue("");
  await expect(page.getByLabel("Nuestra visión")).toHaveValue("");
});
