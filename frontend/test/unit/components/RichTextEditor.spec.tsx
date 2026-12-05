import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import RichTextEditor from "@/components/admin/RichTextEditor";

const toolbarLabels = [
  "Negrita",
  "Cursiva",
  "Subtítulo",
  "Párrafo",
  "Lista con viñetas",
  "Lista numerada",
];

describe("RichTextEditor", () => {
  beforeEach(() => {
    document.execCommand = vi.fn(() => true);
  });

  it("muestra la barra de formato y el contenido editable", () => {
    render(
      <RichTextEditor id="editor" value="<p>Hola</p>" onChange={vi.fn()} />,
    );

    expect(
      screen.getByRole("toolbar", { name: "Formato del cuerpo" }),
    ).toBeInTheDocument();
    for (const label of toolbarLabels) {
      expect(screen.getByRole("button", { name: label })).toBeInTheDocument();
    }

    const editor = screen.getByRole("textbox", {
      name: "Cuerpo de la noticia",
    });
    expect(editor).toHaveAttribute("contenteditable", "true");
    expect(editor.innerHTML).toBe("<p>Hola</p>");
  });

  it("emite el HTML al escribir", () => {
    const onChange = vi.fn();
    render(<RichTextEditor id="editor" value="" onChange={onChange} />);

    const editor = screen.getByRole("textbox", {
      name: "Cuerpo de la noticia",
    });
    editor.innerHTML = "<p>Contenido nuevo</p>";
    fireEvent.input(editor);

    expect(onChange).toHaveBeenCalledWith("<p>Contenido nuevo</p>");
  });

  it("ejecuta el comando de formato y emite el cambio", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <RichTextEditor id="editor" value="<p>Hola</p>" onChange={onChange} />,
    );

    await user.click(screen.getByRole("button", { name: "Negrita" }));

    expect(document.execCommand).toHaveBeenCalledWith("bold", false, undefined);
    expect(onChange).toHaveBeenCalled();
  });

  it("envía el argumento para bloques de formato", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <RichTextEditor id="editor" value="<p>Hola</p>" onChange={onChange} />,
    );

    await user.click(screen.getByRole("button", { name: "Subtítulo" }));

    expect(document.execCommand).toHaveBeenCalledWith(
      "formatBlock",
      false,
      "h3",
    );
    expect(onChange).toHaveBeenCalled();
  });

  it("deshabilita la edición y la barra de herramientas", () => {
    render(
      <RichTextEditor
        id="editor"
        value="<p>Hola</p>"
        onChange={vi.fn()}
        disabled
      />,
    );

    const editor = screen.getByRole("textbox", {
      name: "Cuerpo de la noticia",
    });
    expect(editor).toHaveAttribute("contenteditable", "false");
    for (const label of toolbarLabels) {
      expect(screen.getByRole("button", { name: label })).toBeDisabled();
    }
  });
});
