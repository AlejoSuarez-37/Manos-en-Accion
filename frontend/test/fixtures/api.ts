import type { Page, Route } from "@playwright/test";

export type ContactRequest = {
  email: string;
  title: string;
  message: string;
};

export type MessageRequest = {
  email: string;
  message: string;
};

export type MockApiOptions = {
  contactMessage?: string;
  contactStatus?: number;
  emptyMissionVision?: boolean;
  focusAreaStatus?: number;
  newsStatus?: number;
  siteLogo?: string | null;
  socialLinks?: MockSocialLink[] | null;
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
  passwordStatus?: number;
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

type MockNews = {
  id: string;
  title: string;
  subtitle: string | null;
  bodyHtml: string;
  publishedAt: string;
  category: string;
  authorId: string | null;
  imageUrl: string;
};

const newsSeed: MockNews = {
  id: "news-1",
  title: "Nueva jornada solidaria",
  subtitle: "Un encuentro para compartir.",
  bodyHtml:
    "<p>Una jornada para compartir.</p><h2>Aprender haciendo</h2><p>Cada persona pudo aportar algo de su experiencia.</p>",
  publishedAt: "2026-01-15T12:00:00.000Z",
  category: "Eventos",
  authorId: null,
  imageUrl: "/logo.jpg",
};

const relatedNewsSeeds: MockNews[] = [
  {
    id: "news-2",
    title: "Oficios como punto de partida",
    subtitle: "Construir nuevas oportunidades.",
    bodyHtml: "<p>Un espacio para aprender oficios.</p>",
    publishedAt: "2026-01-10T12:00:00.000Z",
    category: "Eventos",
    authorId: null,
    imageUrl: "/logo.jpg",
  },
  {
    id: "news-3",
    title: "Pequeñas acciones que nos acercan",
    subtitle: "El valor de poner el tiempo al servicio de otros.",
    bodyHtml: "<p>Pequeñas acciones que transforman.</p>",
    publishedAt: "2026-01-05T12:00:00.000Z",
    category: "Gastronomía con Propósito",
    authorId: null,
    imageUrl: "/logo.jpg",
  },
];

type MockTeamMember = {
  id: string;
  position: number;
  name: string;
  role: string;
  bio: string | null;
  imageUrl: string;
};

const teamMemberSeed: MockTeamMember = {
  id: "team-1",
  position: 1,
  name: "Ana Pérez",
  role: "Coordinadora",
  bio: "Coordina los talleres de la organización.",
  imageUrl: "/logo.jpg",
};

type MockMissionVision = {
  whoWeAre: string | null;
  mission: string | null;
  vision: string | null;
  updatedAt: string | null;
};

const missionVisionSeed: MockMissionVision = {
  whoWeAre: "Somos una asociación civil que acompaña a las comunidades.",
  mission:
    "Acompañamos trayectorias con programas educativos y productivos.",
  vision:
    "Construimos oportunidades para que cada persona despliegue su potencial.",
  updatedAt: "2026-01-15T12:00:00.000Z",
};

type MockSponsor = {
  id: string;
  name: string;
  category: "corporate_support" | "friend_organizations";
  websiteUrl: string | null;
  imageUrl: string;
};

const sponsorsSeed: MockSponsor[] = [
  {
    id: "sponsor-1",
    name: "NORTE",
    category: "corporate_support",
    websiteUrl: "https://example.com/norte",
    imageUrl: "/logo.jpg",
  },
  {
    id: "sponsor-2",
    name: "Ladera",
    category: "corporate_support",
    websiteUrl: null,
    imageUrl: "/logo.jpg",
  },
  {
    id: "sponsor-3",
    name: "TRAMA",
    category: "corporate_support",
    websiteUrl: "https://example.com/trama",
    imageUrl: "/logo.jpg",
  },
  {
    id: "sponsor-4",
    name: "modo sur",
    category: "corporate_support",
    websiteUrl: null,
    imageUrl: "/logo.jpg",
  },
  {
    id: "sponsor-5",
    name: "Altamar",
    category: "corporate_support",
    websiteUrl: "https://example.com/altamar",
    imageUrl: "/logo.jpg",
  },
  {
    id: "sponsor-6",
    name: "Cauce",
    category: "corporate_support",
    websiteUrl: null,
    imageUrl: "/logo.jpg",
  },
  {
    id: "sponsor-7",
    name: "Red Puentes",
    category: "friend_organizations",
    websiteUrl: "https://example.com/red-puentes",
    imageUrl: "/logo.jpg",
  },
  {
    id: "sponsor-8",
    name: "RAÍZ",
    category: "friend_organizations",
    websiteUrl: null,
    imageUrl: "/logo.jpg",
  },
  {
    id: "sponsor-9",
    name: "Horizonte",
    category: "friend_organizations",
    websiteUrl: "https://example.com/horizonte",
    imageUrl: "/logo.jpg",
  },
  {
    id: "sponsor-10",
    name: "Red Abierta",
    category: "friend_organizations",
    websiteUrl: null,
    imageUrl: "/logo.jpg",
  },
  {
    id: "sponsor-11",
    name: "Territorio",
    category: "friend_organizations",
    websiteUrl: "https://example.com/territorio",
    imageUrl: "/logo.jpg",
  },
  {
    id: "sponsor-12",
    name: "Encuentro",
    category: "friend_organizations",
    websiteUrl: null,
    imageUrl: "/logo.jpg",
  },
];

const authUser: AuthUser = {
  id: "user-1",
  email: "admin@example.com",
  name: "Admin",
  role: "admin",
};

type MockWorkshop = {
  id: string;
  position: number;
  title: string;
  description: string;
  imageUrl: string;
  pdfUrl: string | null;
  pdfName: string | null;
  focusAreaId: string;
};

type MockFocusArea = {
  id: string;
  position: number;
  name: string;
  description: string | null;
  imageUrl: string;
  workshops: MockWorkshop[];
};

const focusAreasSeed: MockFocusArea[] = [
  {
    id: "area-1",
    position: 1,
    name: "Educación",
    description: "Acompañamos trayectorias educativas.",
    imageUrl: "/logo.jpg",
    workshops: [
      {
        id: "huerta",
        position: 1,
        title: "Taller de huerta",
        description: "Un espacio para aprender cultivo urbano.",
        imageUrl: "/logo.jpg",
        pdfUrl: "https://example.com/huerta.pdf",
        pdfName: "huerta.pdf",
        focusAreaId: "area-1",
      },
      {
        id: "arte",
        position: 2,
        title: "Taller de arte",
        description: "Exploramos distintas técnicas expresivas.",
        imageUrl: "/logo.jpg",
        pdfUrl: null,
        pdfName: null,
        focusAreaId: "area-1",
      },
    ],
  },
  {
    id: "area-2",
    position: 2,
    name: "Voluntariado",
    description: "Acciones solidarias en la comunidad.",
    imageUrl: "/logo.jpg",
    workshops: [],
  },
  {
    id: "area-3",
    position: 3,
    name: "Proyectos Productivos",
    description: "Emprendimientos que generan oportunidades.",
    imageUrl: "/logo.jpg",
    workshops: [
      {
        id: "gastronomia",
        position: 1,
        title: "Gastronomía con Propósito",
        description: "Un taller de cocina que forma en oficios gastronómicos.",
        imageUrl: "/logo.jpg",
        pdfUrl: null,
        pdfName: null,
        focusAreaId: "area-3",
      },
    ],
  },
];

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

function readFormValue(route: Route, name: string): string | null {
  const body = route.request().postDataBuffer()?.toString("utf8") ?? "";
  const match = body.match(
    new RegExp(`name="${name}"\\r\\n\\r\\n([\\s\\S]*?)\\r\\n--`),
  );

  return match ? match[1] : null;
}

function newsExcerpt(html: string, max = 200): string {
  const text = html
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!text) return "";
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

function toNewsListItem(item: MockNews) {
  return {
    id: item.id,
    title: item.title,
    subtitle: item.subtitle,
    excerpt: newsExcerpt(item.bodyHtml),
    publishedAt: item.publishedAt,
    category: item.category,
    authorId: item.authorId,
    imageUrl: item.imageUrl,
  };
}

function sortedBanners(banners: MockBanner[]): MockBanner[] {
  return [...banners].sort(
    (a, b) => a.position - b.position || a.id.localeCompare(b.id),
  );
}

async function mockNewsApi(
  page: Page,
  options: MockApiOptions = {},
) {
  const news: MockNews[] = [
    { ...newsSeed },
    ...relatedNewsSeeds.map((item) => ({ ...item })),
  ];
  let sequence = news.length;

  await page.route(
    (url) => url.pathname === "/news",
    async (route) => {
      const method = route.request().method();

      if (method === "OPTIONS") {
        await route.fulfill({ status: 204, headers: corsHeaders });
        return;
      }

      if (method === "POST") {
        sequence += 1;
        const created: MockNews = {
          id: `news-${sequence}`,
          title: readFormValue(route, "title") ?? "Noticia sin título",
          subtitle: readFormValue(route, "subtitle") || null,
          bodyHtml: readFormValue(route, "bodyHtml") ?? "",
          publishedAt: new Date().toISOString(),
          category: readFormValue(route, "category") ?? "Eventos",
          authorId: null,
          imageUrl: "/logo.jpg",
        };
        news.push(created);
        await fulfillJson(route, created, 201);
        return;
      }

      const url = new URL(route.request().url());
      const requestedPage = Number(url.searchParams.get("page") ?? 1);
      const requestedLimit = Number(url.searchParams.get("limit") ?? 10);
      const page = Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1;
      const limit = Number.isFinite(requestedLimit) && requestedLimit > 0 ? requestedLimit : 10;
      const ordered = [...news].sort((a, b) =>
        b.publishedAt.localeCompare(a.publishedAt),
      );
      const total = ordered.length;
      const items = ordered
        .slice((page - 1) * limit, page * limit)
        .map(toNewsListItem);

      await fulfillJson(route, {
        items,
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      });
    },
  );

  await page.route(
    (url) => /^\/news\/[^/]+$/.test(url.pathname),
    async (route) => {
      const method = route.request().method();

      if (method === "OPTIONS") {
        await route.fulfill({ status: 204, headers: corsHeaders });
        return;
      }

      if (options.newsStatus === 404) {
        await fulfillJson(route, { message: "No encontrado" }, 404);
        return;
      }

      const id = route.request().url().split("/").pop() ?? "";
      const current = news.find((item) => item.id === id);

      if (!current) {
        await fulfillJson(route, { message: "No encontrado" }, 404);
        return;
      }

      if (method === "PATCH" || method === "PUT") {
        const title = readFormValue(route, "title");
        const subtitle = readFormValue(route, "subtitle");
        const bodyHtml = readFormValue(route, "bodyHtml");
        const category = readFormValue(route, "category");

        if (title !== null) current.title = title;
        if (subtitle !== null) current.subtitle = subtitle.trim() || null;
        if (bodyHtml !== null) current.bodyHtml = bodyHtml;
        if (category !== null) current.category = category;

        await fulfillJson(route, current);
        return;
      }

      if (method === "DELETE") {
        const index = news.indexOf(current);
        news.splice(index, 1);
        await route.fulfill({ status: 204, headers: corsHeaders });
        return;
      }

      await fulfillJson(route, current);
    },
  );

  return { news };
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

function hasFilePart(route: Route, name: string): boolean {
  const body = route.request().postDataBuffer()?.toString("utf8") ?? "";
  return new RegExp(`name="${name}"; filename="`, "i").test(body);
}

function sortedAreas(areas: MockFocusArea[]): MockFocusArea[] {
  return [...areas]
    .sort((a, b) => a.position - b.position || a.id.localeCompare(b.id))
    .map((area) => ({
      ...area,
      workshops: [...area.workshops].sort(
        (a, b) => a.position - b.position || a.id.localeCompare(b.id),
      ),
    }));
}

function allWorkshops(areas: MockFocusArea[]): MockWorkshop[] {
  return areas
    .flatMap((area) => area.workshops)
    .sort((a, b) => a.position - b.position || a.id.localeCompare(b.id));
}

async function mockFocusAreasApi(
  page: Page,
  options: MockApiOptions = {},
) {
  const areas: MockFocusArea[] = focusAreasSeed.map((area) => ({
    ...area,
    workshops: area.workshops.map((workshop) => ({ ...workshop })),
  }));
  let areaSequence = areas.length;

  await page.route(
    (url) => url.pathname === "/focus-areas",
    async (route) => {
      const method = route.request().method();

      if (method === "OPTIONS") {
        await route.fulfill({ status: 204, headers: corsHeaders });
        return;
      }

      if (method === "POST") {
        areaSequence += 1;
        const created: MockFocusArea = {
          id: `area-${areaSequence}`,
          position: Math.max(...areas.map((item) => item.position), 0) + 1,
          name: readFormValue(route, "name") ?? "Eje sin nombre",
          description: readFormValue(route, "description") || null,
          imageUrl: "/logo.jpg",
          workshops: [],
        };
        areas.push(created);
        await fulfillJson(route, created, 201);
        return;
      }

      await fulfillJson(route, sortedAreas(areas));
    },
  );

  await page.route(
    (url) => /^\/focus-areas\/[^/]+$/.test(url.pathname),
    async (route) => {
      const method = route.request().method();

      if (method === "OPTIONS") {
        await route.fulfill({ status: 204, headers: corsHeaders });
        return;
      }

      const id = decodeURIComponent(route.request().url().split("/").pop() ?? "");
      const current = areas.find((area) => area.id === id);

      if (!current) {
        await fulfillJson(route, { message: "No encontrado" }, 404);
        return;
      }

      if (method === "PATCH") {
        const name = readFormValue(route, "name");
        const description = readFormValue(route, "description");
        const position = readPosition(route);

        if (name !== null) current.name = name;
        if (description !== null) current.description = description || null;
        if (position !== null) current.position = position;

        await fulfillJson(route, current);
        return;
      }

      if (method === "DELETE") {
        if (current.workshops.length > 0) {
          await fulfillJson(
            route,
            { message: "El eje tiene talleres asociados" },
            409,
          );
          return;
        }

        const index = areas.indexOf(current);
        areas.splice(index, 1);
        areas.forEach((area) => {
          if (area.position > current.position) area.position -= 1;
        });
        await route.fulfill({ status: 204, headers: corsHeaders });
        return;
      }

      if (options.focusAreaStatus === 404) {
        await fulfillJson(route, { message: "No encontrado" }, 404);
        return;
      }

      await fulfillJson(route, current);
    },
  );

  await page.route(
    (url) => url.pathname === "/workshops",
    async (route) => {
      const method = route.request().method();

      if (method === "OPTIONS") {
        await route.fulfill({ status: 204, headers: corsHeaders });
        return;
      }

      if (method === "POST") {
        const focusAreaId = readFormValue(route, "focusAreaId") ?? "";
        const area = areas.find((item) => item.id === focusAreaId);

        if (!area) {
          await fulfillJson(
            route,
            { message: "El eje de acción indicado no existe" },
            400,
          );
          return;
        }

        const hasPdf = hasFilePart(route, "pdf");
        const created: MockWorkshop = {
          id: `workshop-${Date.now()}`,
          position:
            Math.max(...area.workshops.map((item) => item.position), 0) + 1,
          title: readFormValue(route, "title") ?? "Taller sin título",
          description: readFormValue(route, "description") ?? "",
          imageUrl: "/logo.jpg",
          pdfUrl: hasPdf ? "https://example.com/subido.pdf" : null,
          pdfName: hasPdf
            ? readFormValue(route, "pdfName") || "subido.pdf"
            : null,
          focusAreaId: area.id,
        };
        area.workshops.push(created);
        await fulfillJson(route, created, 201);
        return;
      }

      const url = new URL(route.request().url());
      const focusAreaId = url.searchParams.get("focusAreaId");
      const workshops = focusAreaId
        ? allWorkshops(areas).filter(
            (workshop) => workshop.focusAreaId === focusAreaId,
          )
        : allWorkshops(areas);

      await fulfillJson(route, workshops);
    },
  );

  await page.route(
    (url) => /^\/workshops\/[^/]+\/pdf$/.test(url.pathname),
    async (route) => {
      const method = route.request().method();

      if (method === "OPTIONS") {
        await route.fulfill({ status: 204, headers: corsHeaders });
        return;
      }

      const id = route.request().url().split("/").slice(-2)[0];
      const workshop = allWorkshops(areas).find((item) => item.id === id);

      if (!workshop) {
        await fulfillJson(route, { message: "No encontrado" }, 404);
        return;
      }

      if (!workshop.pdfUrl) {
        await fulfillJson(route, { message: "Sin PDF" }, 404);
        return;
      }

      if (method === "DELETE") {
        workshop.pdfUrl = null;
        workshop.pdfName = null;
        await route.fulfill({ status: 204, headers: corsHeaders });
        return;
      }

      await fulfillJson(route, workshop);
    },
  );

  await page.route(
    (url) => /^\/workshops\/[^/]+$/.test(url.pathname),
    async (route) => {
      const method = route.request().method();

      if (method === "OPTIONS") {
        await route.fulfill({ status: 204, headers: corsHeaders });
        return;
      }

      const id = route.request().url().split("/").pop() ?? "";
      const workshop = allWorkshops(areas).find((item) => item.id === id);

      if (!workshop) {
        await fulfillJson(route, { message: "No encontrado" }, 404);
        return;
      }

      if (method === "PATCH") {
        const title = readFormValue(route, "title");
        const description = readFormValue(route, "description");
        const focusAreaId = readFormValue(route, "focusAreaId");
        const position = readPosition(route);
        const hasPdf = hasFilePart(route, "pdf");
        const pdfName = readFormValue(route, "pdfName");

        if (title !== null) workshop.title = title;
        if (description !== null) workshop.description = description;
        if (position !== null) workshop.position = position;

        if (focusAreaId !== null && focusAreaId !== workshop.focusAreaId) {
          const source = areas.find(
            (area) => area.id === workshop.focusAreaId,
          );
          const target = areas.find((area) => area.id === focusAreaId);

          if (!target) {
            await fulfillJson(
              route,
              { message: "El eje de acción indicado no existe" },
              400,
            );
            return;
          }

          if (source) {
            source.workshops = source.workshops.filter(
              (item) => item.id !== workshop.id,
            );
          }
          workshop.focusAreaId = target.id;
          workshop.position =
            Math.max(...target.workshops.map((item) => item.position), 0) + 1;
          target.workshops.push(workshop);
        }

        if (hasPdf) {
          workshop.pdfUrl = "https://example.com/subido.pdf";
          workshop.pdfName = pdfName || "subido.pdf";
        }

        await fulfillJson(route, workshop);
        return;
      }

      if (method === "DELETE") {
        const area = areas.find((item) => item.id === workshop.focusAreaId);
        if (area) {
          area.workshops = area.workshops.filter(
            (item) => item.id !== workshop.id,
          );
          area.workshops.forEach((item) => {
            if (item.position > workshop.position) item.position -= 1;
          });
        }
        await route.fulfill({ status: 204, headers: corsHeaders });
        return;
      }

      await fulfillJson(route, workshop);
    },
  );

  return { areas };
}

function sortedTeamMembers(members: MockTeamMember[]): MockTeamMember[] {
  return [...members].sort(
    (a, b) => a.position - b.position || a.id.localeCompare(b.id),
  );
}

async function mockTeamMembersApi(page: Page) {
  const members: MockTeamMember[] = [{ ...teamMemberSeed }];
  let sequence = members.length;

  await page.route(
    (url) => url.pathname === "/team-members",
    async (route) => {
      const method = route.request().method();

      if (method === "OPTIONS") {
        await route.fulfill({ status: 204, headers: corsHeaders });
        return;
      }

      if (method === "POST") {
        sequence += 1;
        const created: MockTeamMember = {
          id: `team-${sequence}`,
          position: Math.max(...members.map((item) => item.position), 0) + 1,
          name: readFormValue(route, "name") ?? "Integrante sin nombre",
          role: readFormValue(route, "role") ?? "",
          bio: null,
          imageUrl: "/logo.jpg",
        };
        members.push(created);
        await fulfillJson(route, created, 201);
        return;
      }

      await fulfillJson(route, sortedTeamMembers(members));
    },
  );

  await page.route(
    (url) => /^\/team-members\/[^/]+$/.test(url.pathname),
    async (route) => {
      const method = route.request().method();

      if (method === "OPTIONS") {
        await route.fulfill({ status: 204, headers: corsHeaders });
        return;
      }

      const id = decodeURIComponent(route.request().url().split("/").pop() ?? "");
      const current = members.find((member) => member.id === id);

      if (!current) {
        await fulfillJson(route, { message: "No encontrado" }, 404);
        return;
      }

      if (method === "PATCH") {
        const name = readFormValue(route, "name");
        const role = readFormValue(route, "role");
        const position = readPosition(route);

        if (name !== null) current.name = name;
        if (role !== null) current.role = role;
        if (position !== null) current.position = position;

        await fulfillJson(route, current);
        return;
      }

      if (method === "DELETE") {
        const index = members.indexOf(current);
        members.splice(index, 1);
        members.forEach((member) => {
          if (member.position > current.position) member.position -= 1;
        });
        await route.fulfill({ status: 204, headers: corsHeaders });
        return;
      }

      await fulfillJson(route, current);
    },
  );

  return { members };
}

async function mockSponsorsApi(page: Page) {
  const sponsors: MockSponsor[] = sponsorsSeed.map((item) => ({ ...item }));
  let sequence = sponsors.length;

  await page.route(
    (url) => url.pathname === "/sponsors",
    async (route) => {
      const method = route.request().method();

      if (method === "OPTIONS") {
        await route.fulfill({ status: 204, headers: corsHeaders });
        return;
      }

      const category = new URL(route.request().url()).searchParams.get(
        "category",
      );

      if (method === "POST") {
        const categoryValue = readFormValue(route, "category");

        sequence += 1;
        const created: MockSponsor = {
          id: `sponsor-${sequence}`,
          name: readFormValue(route, "name") ?? "Marca sin nombre",
          category:
            categoryValue === "friend_organizations"
              ? "friend_organizations"
              : "corporate_support",
          websiteUrl: readFormValue(route, "websiteUrl") || null,
          imageUrl: "/logo.jpg",
        };

        sponsors.unshift(created);
        await fulfillJson(route, created, 201);
        return;
      }

      await fulfillJson(
        route,
        category
          ? sponsors.filter((item) => item.category === category)
          : sponsors,
      );
    },
  );

  await page.route(
    (url) => /^\/sponsors\/[^/]+$/.test(url.pathname),
    async (route) => {
      const method = route.request().method();

      if (method === "OPTIONS") {
        await route.fulfill({ status: 204, headers: corsHeaders });
        return;
      }

      const id = decodeURIComponent(
        new URL(route.request().url()).pathname.split("/").pop() ?? "",
      );
      const current = sponsors.find((item) => item.id === id);

      if (!current) {
        await fulfillJson(route, { message: "sponsor not found" }, 404);
        return;
      }

      if (method === "PATCH") {
        const name = readFormValue(route, "name");
        const category = readFormValue(route, "category");
        const websiteUrl = readFormValue(route, "websiteUrl");

        if (name !== null) current.name = name;
        if (
          category === "corporate_support" ||
          category === "friend_organizations"
        ) {
          current.category = category;
        }
        if (websiteUrl !== null) {
          current.websiteUrl = websiteUrl === "" ? null : websiteUrl;
        }
        if (hasFilePart(route, "image")) current.imageUrl = "/logo.jpg";

        await fulfillJson(route, current);
        return;
      }

      if (method === "DELETE") {
        sponsors.splice(sponsors.indexOf(current), 1);
        await route.fulfill({ status: 204, headers: corsHeaders });
        return;
      }

      await fulfillJson(route, current);
    },
  );

  return { sponsors };
}

type MockSocialLink = {
  id: string;
  position: number;
  name: string;
  url: string;
  icon:
    | "youtube"
    | "instagram"
    | "facebook"
    | "x"
    | "linkedin"
    | "tiktok"
    | "whatsapp"
    | "web"
    | "other";
};

const socialLinksSeed: MockSocialLink[] = [
  {
    id: "social-1",
    position: 1,
    name: "YouTube",
    url: "https://www.youtube.com/user/MANOSENACCIONARG",
    icon: "youtube",
  },
  {
    id: "social-2",
    position: 2,
    name: "Instagram",
    url: "https://www.instagram.com/manosenaccion/",
    icon: "instagram",
  },
  {
    id: "social-3",
    position: 3,
    name: "X",
    url: "https://x.com/manosenaccion",
    icon: "x",
  },
  {
    id: "social-4",
    position: 4,
    name: "Facebook",
    url: "https://www.facebook.com/manosenaccion/",
    icon: "facebook",
  },
];

function sortedSocialLinks(links: MockSocialLink[]): MockSocialLink[] {
  return [...links].sort(
    (a, b) => a.position - b.position || a.id.localeCompare(b.id),
  );
}

async function mockSocialLinksApi(
  page: Page,
  options: MockApiOptions = {},
) {
  const links: MockSocialLink[] =
    options.socialLinks === null
      ? []
      : (options.socialLinks ?? socialLinksSeed).map((link) => ({ ...link }));
  let sequence = links.length;

  await page.route(
    (url) => url.pathname === "/social-links",
    async (route) => {
      const method = route.request().method();

      if (method === "OPTIONS") {
        await route.fulfill({ status: 204, headers: corsHeaders });
        return;
      }

      if (method === "POST") {
        const body = route.request().postDataJSON() as {
          name?: string;
          url?: string;
          icon?: MockSocialLink["icon"];
        };
        const icon = body.icon ?? "other";

        if (icon !== "other" && links.some((link) => link.icon === icon)) {
          await fulfillJson(
            route,
            { message: "Ya existe una red social con ese ícono" },
            409,
          );
          return;
        }

        sequence += 1;
        const created: MockSocialLink = {
          id: `social-${sequence}`,
          position: Math.max(...links.map((item) => item.position), 0) + 1,
          name: String(body.name ?? "Red social").trim(),
          url: String(body.url ?? "").trim(),
          icon,
        };
        links.push(created);
        await fulfillJson(route, created, 201);
        return;
      }

      await fulfillJson(route, sortedSocialLinks(links));
    },
  );

  await page.route(
    (url) => /^\/social-links\/[^/]+$/.test(url.pathname),
    async (route) => {
      const method = route.request().method();

      if (method === "OPTIONS") {
        await route.fulfill({ status: 204, headers: corsHeaders });
        return;
      }

      const id = decodeURIComponent(
        new URL(route.request().url()).pathname.split("/").pop() ?? "",
      );
      const current = links.find((link) => link.id === id);

      if (!current) {
        await fulfillJson(route, { message: "No encontrado" }, 404);
        return;
      }

      if (method === "PATCH") {
        const body = route.request().postDataJSON() as {
          name?: string;
          url?: string;
          icon?: MockSocialLink["icon"];
          position?: number;
        };

        if (
          body.icon !== undefined &&
          body.icon !== "other" &&
          links.some(
            (link) => link.id !== current.id && link.icon === body.icon,
          )
        ) {
          await fulfillJson(
            route,
            { message: "Ya existe una red social con ese ícono" },
            409,
          );
          return;
        }

        if (body.name !== undefined) current.name = String(body.name).trim();
        if (body.url !== undefined) current.url = String(body.url).trim();
        if (body.icon !== undefined) current.icon = body.icon;
        if (body.position !== undefined) current.position = body.position;

        await fulfillJson(route, current);
        return;
      }

      if (method === "DELETE") {
        links.splice(links.indexOf(current), 1);
        links.forEach((link) => {
          if (link.position > current.position) link.position -= 1;
        });
        await route.fulfill({ status: 204, headers: corsHeaders });
        return;
      }

      await fulfillJson(route, current);
    },
  );

  return { links };
}

type MockSiteLogo = {
  imageUrl: string | null;
  updatedAt: string | null;
};

async function mockSiteLogoApi(
  page: Page,
  options: MockApiOptions = {},
) {
  const customLogoVariants = [
    "/file.svg",
    "/next.svg",
    "/vercel.svg",
    "/window.svg",
  ];
  let currentImageUrl: string | null = options.siteLogo ?? null;
  let sequence = 0;

  const currentLogo = (): MockSiteLogo => ({
    imageUrl: currentImageUrl,
    updatedAt: currentImageUrl ? new Date().toISOString() : null,
  });

  await page.route(
    (url) => url.pathname === "/site-logo",
    async (route) => {
      const method = route.request().method();

      if (method === "OPTIONS") {
        await route.fulfill({ status: 204, headers: corsHeaders });
        return;
      }

      if (method === "POST") {
        if (currentImageUrl) {
          await fulfillJson(
            route,
            { message: "El logo del sitio ya fue cargado" },
            409,
          );
          return;
        }

        currentImageUrl =
          customLogoVariants[sequence % customLogoVariants.length];
        sequence += 1;
        await fulfillJson(route, currentLogo(), 201);
        return;
      }

      if (method === "PATCH") {
        if (!currentImageUrl) {
          await fulfillJson(route, { message: "No encontrado" }, 404);
          return;
        }

        currentImageUrl =
          customLogoVariants[sequence % customLogoVariants.length];
        sequence += 1;
        await fulfillJson(route, currentLogo());
        return;
      }

      if (method === "DELETE") {
        if (!currentImageUrl) {
          await fulfillJson(route, { message: "No encontrado" }, 404);
          return;
        }

        currentImageUrl = null;
        await route.fulfill({ status: 204, headers: corsHeaders });
        return;
      }

      await fulfillJson(route, currentLogo());
    },
  );

  return { getSiteLogo: () => currentLogo() };
}

async function mockMissionVisionApi(
  page: Page,
  options: MockApiOptions = {},
) {
  let current: MockMissionVision | null = options.emptyMissionVision
    ? null
    : { ...missionVisionSeed };

  await page.route(
    (url) => url.pathname === "/mission-vision",
    async (route) => {
      const method = route.request().method();

      if (method === "OPTIONS") {
        await route.fulfill({ status: 204, headers: corsHeaders });
        return;
      }

      if (method === "POST") {
        if (current) {
          await fulfillJson(
            route,
            { message: "La información institucional ya existe" },
            409,
          );
          return;
        }

        const body = route.request().postDataJSON() as {
          whoWeAre?: string;
          mission?: string;
          vision?: string;
        };
        current = {
          whoWeAre: String(body.whoWeAre ?? "").trim() || null,
          mission: String(body.mission ?? "").trim() || null,
          vision: String(body.vision ?? "").trim() || null,
          updatedAt: new Date().toISOString(),
        };
        await fulfillJson(route, current, 201);
        return;
      }

      if (method === "PATCH") {
        if (!current) {
          await fulfillJson(route, { message: "No encontrado" }, 404);
          return;
        }

        const body = route.request().postDataJSON() as {
          whoWeAre?: string;
          mission?: string;
          vision?: string;
        };
        if (body.whoWeAre !== undefined) {
          current.whoWeAre = String(body.whoWeAre).trim() || null;
        }
        if (body.mission !== undefined) {
          current.mission = String(body.mission).trim() || null;
        }
        if (body.vision !== undefined) {
          current.vision = String(body.vision).trim() || null;
        }
        current.updatedAt = new Date().toISOString();
        await fulfillJson(route, current);
        return;
      }

      if (method === "DELETE") {
        if (!current) {
          await fulfillJson(route, { message: "No encontrado" }, 404);
          return;
        }

        current = null;
        await route.fulfill({ status: 204, headers: corsHeaders });
        return;
      }

      await fulfillJson(
        route,
        current ?? {
          whoWeAre: null,
          mission: null,
          vision: null,
          updatedAt: null,
        },
      );
    },
  );

  return { getMissionVision: () => current };
}

type MockTransferSettings = {
  bankName: string | null;
  accountType: string | null;
  accountNumber: string | null;
  cbu: string | null;
  alias: string | null;
  legalName: string | null;
  cuit: string | null;
  holder: string | null;
  donarOnlineUrl: string | null;
  helpUrl: string | null;
};

async function mockSettingsApi(page: Page) {
  const contact = {
    corporateEmail: "info@example.com",
    volunteerEmail: "voluntarios@example.com",
    donationEmail: "donaciones@example.com",
  };
  let whatsappPhone: string | null = "5491112345678";
  let mercadoPago = {
    configured: false,
    updatedAt: null as string | null,
    source: null as "database" | "environment" | null,
  };
  let transfer: MockTransferSettings = {
    bankName: "Banco Galicia",
    accountType: null,
    accountNumber: "0000604 6689-8",
    cbu: "0070689220000000604688",
    alias: "MANOS.EN.ACCION.GAL",
    legalName: "Asociación Civil Manos en Acción para el Desarrollo Social",
    cuit: "30-71154835-8",
    holder: null,
    donarOnlineUrl: "https://donaronline.org/manos-en-accion",
    helpUrl: null,
  };

  await page.route("**/api/settings/admin", async (route) => {
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: corsHeaders });
      return;
    }

    await fulfillJson(route, {
      contact,
      whatsappPhone,
      donations: { mercadoPago, transfer },
    });
  });

  await page.route("**/api/settings/public", async (route) => {
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: corsHeaders });
      return;
    }

    await fulfillJson(route, { whatsappPhone, donations: transfer });
  });

  await page.route("**/api/settings/contact", async (route) => {
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: corsHeaders });
      return;
    }

    const body = route.request().postDataJSON() as {
      corporateEmail?: string;
      volunteerEmail?: string;
      donationEmail?: string;
    };
    contact.corporateEmail = String(body.corporateEmail ?? "").trim();
    contact.volunteerEmail = String(body.volunteerEmail ?? "").trim();
    contact.donationEmail = String(body.donationEmail ?? "").trim();
    await fulfillJson(route, contact);
  });

  await page.route("**/api/settings/whatsapp", async (route) => {
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: corsHeaders });
      return;
    }

    const body = route.request().postDataJSON() as { whatsappPhone?: string };
    whatsappPhone = String(body.whatsappPhone ?? "").replace(/\D/g, "");
    await fulfillJson(route, { whatsappPhone });
  });

  await page.route("**/api/settings/donations/mercadopago", async (route) => {
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: corsHeaders });
      return;
    }

    mercadoPago = {
      configured: true,
      updatedAt: new Date().toISOString(),
      source: "database",
    };
    await fulfillJson(route, { configured: true });
  });

  await page.route("**/api/settings/donations/transfer", async (route) => {
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: corsHeaders });
      return;
    }

    const body = route.request().postDataJSON() as Record<string, unknown>;
    transfer = Object.fromEntries(
      Object.keys(transfer).map((field) => {
        const value = body[field];
        return [field, typeof value === "string" && value.trim() ? value.trim() : null];
      }),
    ) as MockTransferSettings;
    await fulfillJson(route, transfer);
  });

  return { contact, transfer, getWhatsAppPhone: () => whatsappPhone };
}

async function mockUsersApi(page: Page) {
  const users: AuthUser[] = [
    {
      id: "admin-1",
      email: "admin@example.com",
      name: "Admin",
      role: "admin",
    },
    {
      id: "editor-1",
      email: "editor@example.com",
      name: "Editor",
      role: "editor",
    },
  ];
  let sequence = users.length;

  await page.route(
    (url) => url.pathname === "/users",
    async (route) => {
      const method = route.request().method();

      if (method === "OPTIONS") {
        await route.fulfill({ status: 204, headers: corsHeaders });
        return;
      }

      if (method === "POST") {
        const body = route.request().postDataJSON() as {
          name?: string;
          email?: string;
          password?: string;
        };
        const email = String(body.email ?? "").trim().toLowerCase();

        if (users.some((user) => user.email === email)) {
          await fulfillJson(route, { message: "Duplicado" }, 409);
          return;
        }

        sequence += 1;
        const created: AuthUser = {
          id: `editor-${sequence}`,
          email,
          name: String(body.name ?? "Editor").trim(),
          role: "editor",
        };
        users.push(created);
        await fulfillJson(route, created, 201);
        return;
      }

      await fulfillJson(route, users);
    },
  );

  await page.route(
    (url) => /^\/users\/[^/]+\/password\/reset$/.test(url.pathname),
    async (route) => {
      if (route.request().method() === "OPTIONS") {
        await route.fulfill({ status: 204, headers: corsHeaders });
        return;
      }

      await fulfillJson(route, { temporaryPassword: "TempPassword123456" });
    },
  );

  await page.route(
    (url) => /^\/users\/[^/]+$/.test(url.pathname),
    async (route) => {
      const method = route.request().method();

      if (method === "OPTIONS") {
        await route.fulfill({ status: 204, headers: corsHeaders });
        return;
      }

      const id = decodeURIComponent(
        new URL(route.request().url()).pathname.split("/").pop() ?? "",
      );
      const current = users.find((user) => user.id === id);

      if (!current) {
        await fulfillJson(route, { message: "No encontrado" }, 404);
        return;
      }

      if (method === "PATCH") {
        const body = route.request().postDataJSON() as {
          name?: string;
          email?: string;
        };
        if (body.name !== undefined) current.name = body.name.trim();
        if (body.email !== undefined) {
          current.email = body.email.trim().toLowerCase();
        }
        await fulfillJson(route, current);
        return;
      }

      if (method === "DELETE") {
        users.splice(users.indexOf(current), 1);
        await route.fulfill({ status: 204, headers: corsHeaders });
        return;
      }

      await fulfillJson(route, current);
    },
  );

  return { users };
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

  await page.route("**/auth/me/password", async (route) => {
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: corsHeaders });
      return;
    }

    if (options.passwordStatus && options.passwordStatus >= 400) {
      await fulfillJson(route, { message: "Error" }, options.passwordStatus);
      return;
    }

    await fulfillJson(route, { message: "Password updated" });
  });

  return {
    isAuthenticated: () => authenticated,
  };
}

export async function mockApi(page: Page, options: MockApiOptions = {}) {
  const contactRequests: ContactRequest[] = [];
  const volunteerRequests: MessageRequest[] = [];
  const donationRequests: MessageRequest[] = [];
  const banners = await mockBannersApi(page);
  const news = await mockNewsApi(page, options);
  const focusAreas = await mockFocusAreasApi(page, options);
  const team = await mockTeamMembersApi(page);
  const missionVision = await mockMissionVisionApi(page, options);
  const siteLogo = await mockSiteLogoApi(page, options);
  const socialLinks = await mockSocialLinksApi(page, options);
  const sponsors = await mockSponsorsApi(page);
  const settings = await mockSettingsApi(page);
  const users = await mockUsersApi(page);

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

  await page.route("**/api/contact/volunteer", async (route) => {
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: corsHeaders });
      return;
    }

    volunteerRequests.push(route.request().postDataJSON() as MessageRequest);

    if (options.contactStatus && options.contactStatus >= 400) {
      await fulfillJson(route, { message: "Error" }, options.contactStatus);
      return;
    }

    await fulfillJson(route, {
      message: options.contactMessage ?? "Consulta enviada correctamente.",
    });
  });

  await page.route("**/api/contact/donation", async (route) => {
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: corsHeaders });
      return;
    }

    donationRequests.push(route.request().postDataJSON() as MessageRequest);

    if (options.contactStatus && options.contactStatus >= 400) {
      await fulfillJson(route, { message: "Error" }, options.contactStatus);
      return;
    }

    await fulfillJson(route, {
      message: options.contactMessage ?? "Consulta enviada correctamente.",
    });
  });

  return {
    contactRequests,
    volunteerRequests,
    donationRequests,
    banners: banners.banners,
    news: news.news,
    focusAreas: focusAreas.areas,
    teamMembers: team.members,
    get missionVision() {
      return missionVision.getMissionVision();
    },
    get siteLogo() {
      return siteLogo.getSiteLogo();
    },
    socialLinks: socialLinks.links,
    sponsors: sponsors.sponsors,
    settings: settings.contact,
    users: users.users,
  };
}
