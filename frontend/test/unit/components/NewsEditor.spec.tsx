import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import NewsEditor from "@/components/admin/NewsEditor";
import {
  createNews,
  updateNews,
  type PublicNews,
} from "@/lib/news";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
const newsApi = vi.hoisted(() => ({
  createNews: vi.fn(),
  updateNews: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

vi.mock("@/lib/news", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/news")>();
  return { ...actual, ...newsApi };
});

const mockedCreateNews = vi.mocked(createNews);
const mockedUpdateNews = vi.mocked(updateNews);

const existingNews: PublicNews = {
  id: "news-1",
  title: "Noticia existente",
  subtitle: "Subtítulo existente",
  bodyHtml: "<p>Contenido existente</p>",
  publishedAt: "2026-01-15T12:00:00.000Z",
  category: "Actividades Luchetti",
  authorId: null,
  imageUrl: "/logo.jpg",
  ttl: "6_months",
  expiresAt: "2026-07-15T12:00:00.000Z",
};

function imageFile(name = "noticia.png", type = "image/png"): File {
  return new File(["imagen"], name, { type });
}

function chooseFile(file: File) {
  const input = screen.getByLabelText("Imagen de la noticia");
  fireEvent.change(input, { target: { files: [file] } });
}

function typeBody(html: string) {
  const editor = screen.getByRole("textbox", {
    name: "Cuerpo de la noticia",
  });
  editor.innerHTML = html;
  fireEvent.input(editor);
}

describe("NewsEditor", () => {
  beforeEach(() => {
    router.replace.mockReset();
    mockedCreateNews.mockReset();
    mockedUpdateNews.mockReset();
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: vi.fn(() => "blob:preview"),
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      value: vi.fn(),
    });
  });

  it("actualiza las vistas previas con los datos ingresados", async () => {
    const user = userEvent.setup();
    render(
      <NewsEditor news={null} onSaved={vi.fn()} onCancelEdit={vi.fn()} />,
    );

    fireEvent.change(screen.getByLabelText("Título"), {
      target: { value: "Título de prueba" },
    });
    fireEvent.change(screen.getByLabelText("Subtítulo (opcional)"), {
      target: { value: "Subtítulo de prueba" },
    });
    await user.selectOptions(screen.getByLabelText("Categoría"), "Donaciones");
    typeBody("<p>Contenido <strong>importante</strong></p>");

    expect(screen.getByText("Vista en la landing page")).toBeInTheDocument();
    expect(
      screen.getByText("Vista en pantalla de noticias"),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Título de prueba")).toHaveLength(2);
    expect(screen.getAllByText("Subtítulo de prueba").length).toBeGreaterThan(
      0,
    );
    expect(screen.getAllByText("Contenido importante").length).toBeGreaterThan(
      0,
    );
    expect(screen.getAllByText("Donaciones").length).toBeGreaterThan(0);
  });

  it("muestra la vista previa del listado sin enlace ni botón Ver más", () => {
    render(
      <NewsEditor
        news={existingNews}
        onSaved={vi.fn()}
        onCancelEdit={vi.fn()}
      />,
    );

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByText("Ver más")).not.toBeInTheDocument();
  });

  it("valida los campos obligatorios antes de enviar", async () => {
    const user = userEvent.setup();
    render(
      <NewsEditor news={null} onSaved={vi.fn()} onCancelEdit={vi.fn()} />,
    );

    await user.click(
      screen.getByRole("button", { name: "Publicar noticia" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "El título es obligatorio.",
    );
    expect(mockedCreateNews).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Título"), {
      target: { value: "Noticia válida" },
    });
    typeBody("<p>Contenido</p>");

    await user.click(
      screen.getByRole("button", { name: "Publicar noticia" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "La imagen de la noticia es obligatoria.",
    );
    expect(mockedCreateNews).not.toHaveBeenCalled();
  });

  it("crea una noticia con imagen y avisa el resultado", async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    const file = imageFile();
    const created = { ...existingNews, id: "news-2" };
    mockedCreateNews.mockResolvedValue(created);

    render(
      <NewsEditor news={null} onSaved={onSaved} onCancelEdit={vi.fn()} />,
    );

    fireEvent.change(screen.getByLabelText("Título"), {
      target: { value: "Nueva noticia" },
    });
    fireEvent.change(screen.getByLabelText("Subtítulo (opcional)"), {
      target: { value: "Un subtítulo" },
    });
    typeBody("<p>Cuerpo de la noticia</p>");
    chooseFile(file);

    expect(
      screen.getByRole("img", {
        name: "Vista previa de la imagen de la noticia",
      }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Publicar noticia" }),
    );

    expect(mockedCreateNews).toHaveBeenCalledWith(
      {
        title: "Nueva noticia",
        subtitle: "Un subtítulo",
        bodyHtml: "<p>Cuerpo de la noticia</p>",
        category: "Eventos",
        ttl: "6_months",
      },
      file,
    );
    expect(onSaved).toHaveBeenCalledWith(created);
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Noticia creada correctamente.",
    );
  });

  it("edita una noticia existente sin exigir una imagen nueva", async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    const updated = { ...existingNews, title: "Título corregido" };
    mockedUpdateNews.mockResolvedValue(updated);

    render(
      <NewsEditor
        news={existingNews}
        onSaved={onSaved}
        onCancelEdit={vi.fn()}
      />,
    );

    expect(screen.getByRole("heading", { name: "Editar noticia" })).toBeInTheDocument();
    expect(screen.getByLabelText("Título")).toHaveValue("Noticia existente");

    fireEvent.change(screen.getByLabelText("Título"), {
      target: { value: "Título corregido" },
    });

    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(mockedUpdateNews).toHaveBeenCalledWith(
      "news-1",
      {
        title: "Título corregido",
        subtitle: "Subtítulo existente",
        bodyHtml: "<p>Contenido existente</p>",
        category: "Actividades Luchetti",
        ttl: "6_months",
      },
      null,
    );
    expect(onSaved).toHaveBeenCalledWith(updated);
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Noticia actualizada correctamente.",
    );
  });

  it("rechaza imágenes con formato inválido", () => {
    render(
      <NewsEditor news={null} onSaved={vi.fn()} onCancelEdit={vi.fn()} />,
    );

    chooseFile(imageFile("noticia.gif", "image/gif"));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "La imagen debe ser JPG, PNG o WebP.",
    );
  });

  it("redirige al login cuando la sesión expiró", async () => {
    const user = userEvent.setup();
    const { ApiError } = await import("@/lib/api");
    mockedCreateNews.mockRejectedValue(new ApiError(401));

    render(
      <NewsEditor news={null} onSaved={vi.fn()} onCancelEdit={vi.fn()} />,
    );

    fireEvent.change(screen.getByLabelText("Título"), {
      target: { value: "Noticia" },
    });
    typeBody("<p>Contenido</p>");
    chooseFile(imageFile());

    await user.click(
      screen.getByRole("button", { name: "Publicar noticia" }),
    );

    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith("/login");
    });
  });
});
