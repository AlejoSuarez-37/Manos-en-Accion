import { expect, test, type Page } from "@playwright/test";
import { mockApi } from "../fixtures/api";

async function fillContactForm(page: Page) {
  await page.getByLabel("Correo electrónico").fill("empresa@example.com");
  await page.getByLabel("Asunto").fill("Propuesta de alianza");
  await page
    .getByLabel("Mensaje")
    .fill("Nos gustaría colaborar con la organización.");
}

test("envía el formulario de contacto y muestra la confirmación", async ({
  page,
}) => {
  const api = await mockApi(page);
  await page.goto("/");

  const contact = page.locator("#contacto");

  await fillContactForm(page);
  await page.getByRole("button", { name: "Enviar consulta" }).click();

  await expect(contact.getByRole("status")).toHaveText(
    "Consulta enviada correctamente.",
  );
  await expect(page.getByLabel("Correo electrónico")).toHaveValue("");
  await expect(page.getByLabel("Asunto")).toHaveValue("");
  await expect(page.getByLabel("Mensaje")).toHaveValue("");

  expect(api.contactRequests).toEqual([
    {
      email: "empresa@example.com",
      title: "Propuesta de alianza",
      message: "Nos gustaría colaborar con la organización.",
    },
  ]);
});

test("muestra un error cuando falla el envío", async ({ page }) => {
  await mockApi(page, { contactStatus: 500 });
  await page.goto("/");

  const contact = page.locator("#contacto");

  await fillContactForm(page);
  await page.getByRole("button", { name: "Enviar consulta" }).click();

  await expect(contact.getByRole("alert")).toHaveText(
    "No pudimos enviar tu consulta. Intentá de nuevo en unos minutos.",
  );
});
