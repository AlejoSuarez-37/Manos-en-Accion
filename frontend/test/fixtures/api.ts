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
  newsStatus?: number;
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
  "access-control-allow-methods": "GET,POST,PATCH,DELETE,OPTIONS",
  "access-control-allow-headers": "content-type",
};

type MockBanner = {
  id: string;
  position: number;
  imageUrl: string;
};

const banner: MockBanner = {
  id: "banner-1",
  position: 1,
  imageUrl: "/logo.jpg",
};

const newsItem = {
  id: "news-1",
  title: "Nueva jornada solidaria",
  subtitle: "Un encuentro para compartir.",
  bodyHtml:
    "<p>Una jornada para compartir.</p><h2>Aprender haciendo</h2><p>Cada persona pudo aportar algo de su experiencia.</p>",
  excerpt: "Una jornada para compartir.",
  publishedAt: "2026-01-15T12:00:00.000Z",
  category: "Institucional",
  authorId: null,
  imageUrl: "/logo.jpg",
};

export const newsDetail = newsItem;

const relatedNewsItems = [
  {
    ...newsItem,
    id: "news-2",
    title: "Oficios como punto de partida",
    subtitle: "Construir nuevas oportunidades.",
    bodyHtml: "<p>Un espacio para aprender oficios.</p>",
    excerpt: "Construir nuevas oportunidades.",
    publishedAt: "2026-01-10T12:00:00.000Z",
    category: "Institucional",
  },
  {
    ...newsItem,
    id: "news-3",
    title: "Pequeñas acciones que nos acercan",
    subtitle: "El valor de poner el tiempo al servicio de otros.",
    bodyHtml: "<p>Pequeñas acciones que transforman.</p>",
    excerpt: "El valor de poner el tiempo al servicio de otros.",
    publishedAt: "2026-01-05T12:00:00.000Z",
    category: "Proyectos",
  },
];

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

function readPosition(route: Route): number | null {
  const body = route.request().postDataBuffer()?.toString("utf8") ?? "";
  const match = body.match(/name="position"\r\n\r\n(\d+)/);

  return match ? Number(match[1]) : null;
}

function sortedBanners(banners: MockBanner[]): MockBanner[] {
  return [...banners].sort(
    (a, b) => a.position - b.position || a.id.localeCompare(b.id),
  );
}

async function mockBannersApi(page: Page) {
  const banners: MockBanner[] = [{ ...banner }];
  let sequence = banners.length;

  await page.route(
    (url) => url.pathname === "/banners",
    async (route) => {
      const method = route.request().method();

      if (method === "OPTIONS") {
        await route.fulfill({ status: 204, headers: corsHeaders });
        return;
      }

      if (method === "POST") {
        sequence += 1;
        const created: MockBanner = {
          id: `banner-${sequence}`,
          position: Math.max(...banners.map((item) => item.position), 0) + 1,
          imageUrl: "/logo.jpg",
        };
        banners.push(created);
        await fulfillJson(route, created, 201);
        return;
      }

      await fulfillJson(route, sortedBanners(banners));
    },
  );

  await page.route(
    (url) => /^\/banners\/[^/]+$/.test(url.pathname),
    async (route) => {
      const method = route.request().method();

      if (method === "OPTIONS") {
        await route.fulfill({ status: 204, headers: corsHeaders });
        return;
      }

      const id = route.request().url().split("/").pop() ?? "";
      const current = banners.find((item) => item.id === id);

      if (!current) {
        await fulfillJson(route, { message: "No encontrado" }, 404);
        return;
      }

      if (method === "PATCH") {
        const position = readPosition(route);

        if (position === null) {
          await fulfillJson(route, { message: "Posición inválida" }, 400);
          return;
        }

        current.position = position;
        await fulfillJson(route, current);
        return;
      }

      if (method === "DELETE") {
        const index = banners.indexOf(current);
        banners.splice(index, 1);
        banners.forEach((item) => {
          if (item.position > current.position) item.position -= 1;
        });
        await route.fulfill({ status: 204, headers: corsHeaders });
        return;
      }

      await fulfillJson(route, current);
    },
  );

  return { banners };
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
  const banners = await mockBannersApi(page);

  await page.route(/\/news\/[^/]+$/, (route) => {
    if (options.newsStatus === 404) {
      return fulfillJson(route, { message: "No encontrado" }, 404);
    }

    return fulfillJson(route, newsDetail);
  });

  await page.route(/\/news(?:\?.*)?$/, (route) => {
    const items = [newsItem, ...relatedNewsItems];

    return fulfillJson(route, {
      items,
      total: items.length,
      page: 1,
      limit: items.length,
      totalPages: 1,
    });
  });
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

  return { contactRequests, banners: banners.banners };
}
