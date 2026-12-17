import { expect, test } from "@playwright/test";
import { mockApi, mockAuthApi } from "../fixtures/api";

test("muestra las redes sociales configuradas en el pie de página", async ({
  page,
}) => {
  await mockApi(page);
  await page.goto("/");

  const footer = page.getByRole("contentinfo");
  const youtube = footer.getByRole("link", { name: "YouTube" });

  await expect(youtube).toBeVisible();
  await expect(youtube).toHaveAttribute(
    "href",
    "https://www.youtube.com/user/MANOSENACCIONARG",
  );
  await expect(youtube).toHaveAttribute("target", "_blank");
  await expect(youtube).toHaveAttribute("rel", "noopener noreferrer");
  await expect(footer.locator('[data-icon="youtube"]')).toBeVisible();
  await expect(footer.getByRole("link", { name: "Instagram" })).toBeVisible();
  await expect(footer.getByRole("link", { name: "X" })).toBeVisible();
  await expect(footer.getByRole("link", { name: "Facebook" })).toBeVisible();
});

test("crea, edita, reordena y elimina redes sociales y se refleja en el sitio", async ({
  page,
}) => {
  await mockApi(page);
  await mockAuthApi(page, { authenticated: true });
  await page.goto("/admin/redes");

  await expect(
    page.getByRole("heading", { level: 1, name: "Redes sociales" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Editar YouTube" }),
  ).toBeVisible();

  await page.getByLabel("Nombre").fill("TikTok");
  await page
    .getByLabel("Enlace")
    .fill("https://www.tiktok.com/@manosenaccion");
  await page.getByLabel("Ícono").selectOption("tiktok");
  await page.getByRole("button", { name: "Agregar red" }).click();

  await expect(page.getByRole("status")).toContainText(
    "Red social agregada correctamente.",
  );
  await expect(
    page.getByRole("button", { name: "Editar TikTok" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Editar TikTok" }).click();
  await page.getByLabel("Nombre").fill("TikTok Oficial");
  await page.getByRole("button", { name: "Guardar cambios" }).click();

  await expect(page.getByRole("status")).toContainText(
    "Red social actualizada correctamente.",
  );
  await expect(
    page.getByRole("button", { name: "Editar TikTok Oficial" }),
  ).toBeVisible();

  await page.goto("/");
  const footer = page.getByRole("contentinfo");
  await expect(
    footer.getByRole("link", { name: "TikTok Oficial" }),
  ).toHaveAttribute("href", "https://www.tiktok.com/@manosenaccion");
  await expect(footer.locator('[data-icon="tiktok"]')).toBeVisible();

  await page.goto("/admin/redes");
  await page
    .getByRole("button", { name: "Mover TikTok Oficial a la izquierda" })
    .click();
  await page.getByRole("button", { name: "Guardar orden" }).click();

  await expect(page.getByRole("status")).toContainText(
    "Orden guardado correctamente.",
  );

  await page.goto("/");
  await expect
    .poll(async () =>
      page
        .getByRole("contentinfo")
        .locator("ul li a")
        .evaluateAll((links) =>
          links.map((link) => link.getAttribute("aria-label")),
        ),
    )
    .toEqual(["YouTube", "Instagram", "X", "TikTok Oficial", "Facebook"]);

  await page.goto("/admin/redes");
  await page
    .getByRole("button", { name: "Eliminar TikTok Oficial" })
    .click();
  await expect(
    page.getByText("¿Eliminar la red social “TikTok Oficial”?"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Sí, eliminar" }).click();

  await expect(page.getByRole("status")).toContainText(
    "Red social eliminada correctamente.",
  );
  await expect(
    page.getByRole("button", { name: "Editar TikTok Oficial" }),
  ).toHaveCount(0);

  await page.goto("/");
  await expect(
    page.getByRole("contentinfo").getByRole("link", { name: "TikTok Oficial" }),
  ).toHaveCount(0);
});

test("impide duplicar el ícono de una red social y permite varias de tipo other", async ({
  page,
}) => {
  await mockApi(page);
  await mockAuthApi(page, { authenticated: true });
  await page.goto("/admin/redes");

  await expect(
    page.getByRole("button", { name: "Editar YouTube" }),
  ).toBeVisible();

  await page.getByLabel("Nombre").fill("Instagram oficial");
  await page.getByLabel("Enlace").fill("https://www.instagram.com/otra/");
  await page.getByLabel("Ícono").selectOption("instagram");
  await page.getByRole("button", { name: "Agregar red" }).click();

  await expect(page.locator('p[role="alert"]')).toContainText(
    "Ya existe una red social con el ícono Instagram. Editá la existente o elegí otro ícono.",
  );
  await expect(
    page.getByRole("button", { name: "Editar Instagram oficial" }),
  ).toHaveCount(0);

  await page.getByRole("button", { name: "Editar YouTube" }).click();
  await page.getByLabel("Ícono").selectOption("instagram");
  await page.getByRole("button", { name: "Guardar cambios" }).click();

  await expect(page.locator('p[role="alert"]')).toContainText(
    "Ya existe una red social con el ícono Instagram. Editá la existente o elegí otro ícono.",
  );
  await expect(
    page.getByRole("button", { name: "Editar YouTube" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Cancelar edición" }).click();

  await page.getByLabel("Nombre").fill("Blog");
  await page.getByLabel("Enlace").fill("https://example.org/blog");
  await page.getByLabel("Ícono").selectOption("other");
  await page.getByRole("button", { name: "Agregar red" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Red social agregada correctamente.",
  );
  await expect(
    page.getByRole("button", { name: "Editar Blog" }),
  ).toBeVisible();

  await page.getByLabel("Nombre").fill("Newsletter");
  await page.getByLabel("Enlace").fill("https://example.org/newsletter");
  await page.getByLabel("Ícono").selectOption("other");
  await page.getByRole("button", { name: "Agregar red" }).click();
  await expect(
    page.getByRole("button", { name: "Editar Newsletter" }),
  ).toBeVisible();
});

test("permite a un editor acceder a la gestión de redes sociales", async ({
  page,
}) => {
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
  await page.goto("/admin/redes");

  await expect(
    page.getByRole("heading", { level: 1, name: "Redes sociales" }),
  ).toBeVisible();
  await expect(
    page
      .getByLabel("Navegación de administración")
      .getByRole("link", { name: "Redes sociales" }),
  ).toHaveAttribute("href", "/admin/redes");
  await expect(
    page.getByRole("link", { name: "Configuración" }),
  ).toHaveCount(0);
});
