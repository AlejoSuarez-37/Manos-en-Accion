import type { Page, Route } from "@playwright/test";

export type ContactRequest = {
  email: string;
  title: string;
  message: string;
};

export type MockApiOptions = {
  contactMessage?: string;
  contactStatus?: number;
  focusAreaStatus?: number;
};

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: "editor" | "admin";
};

export type MockAuthOptions = {
  authenticated?: boolean;
  loginStatus?: number;
  user?: AuthUser;
};

const corsHeaders = {
  "access-control-allow-origin": "http://localhost:3000",
  "access-control-allow-credentials": "true",
  "access-control-allow-methods": "GET,POST,OPTIONS",
  "access-control-allow-headers": "content-type",
};

const banner = {
  id: "banner-1",
  position: 0,
  imageUrl: "/logo.jpg",
};

const newsItem = {
  id: "news-1",
  title: "Nueva jornada solidaria",
  subtitle: "Un encuentro para compartir.",
  bodyHtml: "<p>Una jornada para compartir.</p>",
  publishedAt: "2026-01-15T12:00:00.000Z",
  category: "Institucional",
  authorId: null,
  imageUrl: "/logo.jpg",
};

const teamMember = {
  id: "team-1",
  name: "Ana Pérez",
  role: "Coordinadora",
  bio: "Coordina los talleres de la organización.",
  imageUrl: "/logo.jpg",
};

const authUser: AuthUser = {
  id: "user-1",
  email: "admin@example.com",
  name: "Admin",
  role: "admin",
};

export const focusAreaDetail = {
  id: "area-1",
  name: "Educación",
  description: "Acompañamos trayectorias educativas.",
  imageUrl: "/logo.jpg",
  workshops: [
    {
      id: "huerta",
      title: "Taller de huerta",
      description: "Un espacio para aprender cultivo urbano.",
      imageUrl: "/logo.jpg",
      pdfUrl: "https://example.com/huerta.pdf",
      pdfName: "huerta.pdf",
      focusAreaId: "area-1",
    },
    {
      id: "arte",
      title: "Taller de arte",
      description: "Exploramos distintas técnicas expresivas.",
      imageUrl: "/logo.jpg",
      pdfUrl: null,
      pdfName: null,
      focusAreaId: "area-1",
    },
  ],
};

export const focusAreaSummary = {
  ...focusAreaDetail,
  workshops: [focusAreaDetail.workshops[0]],
};

async function fulfillJson(route: Route, body: unknown, status = 200) {
  await route.fulfill({
    status,
    headers: {
      ...corsHeaders,
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

export async function mockAuthApi(
  page: Page,
  options: MockAuthOptions = {},
) {
  let authenticated = options.authenticated ?? false;
  const user = options.user ?? authUser;

  await page.route("**/auth/login", async (route) => {
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: corsHeaders });
      return;
    }

    if (options.loginStatus && options.loginStatus >= 400) {
      await fulfillJson(
        route,
        { message: "Credenciales inválidas" },
        options.loginStatus,
      );
      return;
    }

    authenticated = true;
    await fulfillJson(route, user);
  });

  await page.route("**/auth/logout", async (route) => {
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: corsHeaders });
      return;
    }

    authenticated = false;
    await route.fulfill({ status: 204, headers: corsHeaders });
  });

  await page.route("**/auth/me", (route) => {
    if (!authenticated) {
      return fulfillJson(route, { message: "No autenticado" }, 401);
    }

    return fulfillJson(route, user);
  });

  return {
    isAuthenticated: () => authenticated,
  };
}

export async function mockApi(page: Page, options: MockApiOptions = {}) {
  const contactRequests: ContactRequest[] = [];

  await page.route("**/banners", (route) => fulfillJson(route, [banner]));
  await page.route("**/news", (route) => fulfillJson(route, [newsItem]));
  await page.route("**/team-members", (route) => fulfillJson(route, [teamMember]));

  await page.route(/\/focus-areas$/, (route) =>
    fulfillJson(route, [focusAreaSummary]),
  );

  await page.route(/\/focus-areas\/[^/]+$/, (route) => {
    if (options.focusAreaStatus === 404) {
      return fulfillJson(route, { message: "No encontrado" }, 404);
    }

    return fulfillJson(route, focusAreaDetail);
  });

  await page.route("**/api/contact/corporate", async (route) => {
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: corsHeaders });
      return;
    }

    contactRequests.push(
      route.request().postDataJSON() as ContactRequest,
    );

    if (options.contactStatus && options.contactStatus >= 400) {
      await fulfillJson(route, { message: "Error" }, options.contactStatus);
      return;
    }

    await fulfillJson(route, {
      message: options.contactMessage ?? "Consulta enviada correctamente.",
    });
  });

  return { contactRequests };
}
