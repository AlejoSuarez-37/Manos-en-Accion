import {
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ContactSection from "@/components/ContactSection";
import { sendCorporateContact } from "@/lib/contact";

vi.mock("@/lib/contact", () => ({
  sendCorporateContact: vi.fn(),
}));

const mockedSend = vi.mocked(sendCorporateContact);

function fillForm() {
  return {
    email: screen.getByLabelText("Correo electrónico"),
    title: screen.getByLabelText("Asunto"),
    message: screen.getByLabelText("Mensaje"),
  };
}

describe("ContactSection", () => {
  beforeEach(() => {
    mockedSend.mockReset();
  });

  it("envía los datos y limpia el formulario", async () => {
    mockedSend.mockResolvedValue({
      message: "Consulta enviada correctamente.",
    });
    const user = userEvent.setup();
    render(<ContactSection />);

    const fields = fillForm();
    await user.type(fields.email, "empresa@example.com");
    await user.type(fields.title, "Propuesta de alianza");
    await user.type(fields.message, "Nos gustaría colaborar.");
    await user.click(
      screen.getByRole("button", { name: "Enviar consulta" }),
    );

    expect(mockedSend).toHaveBeenCalledWith({
      email: "empresa@example.com",
      title: "Propuesta de alianza",
      message: "Nos gustaría colaborar.",
    });

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(
        "Consulta enviada correctamente.",
      );
    });
    expect(fields.email).toHaveValue("");
    expect(fields.title).toHaveValue("");
    expect(fields.message).toHaveValue("");
  });

  it("valida que todos los campos estén completos", () => {
    render(<ContactSection />);

    const form = screen
      .getByLabelText("Correo electrónico")
      .closest("form");

    expect(form).not.toBeNull();
    fireEvent.submit(form!);

    expect(mockedSend).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Completá todos los campos para enviar tu consulta.",
    );
  });

  it("muestra un error cuando falla el envío", async () => {
    mockedSend.mockRejectedValue(new Error("network"));
    const user = userEvent.setup();
    render(<ContactSection />);

    const fields = fillForm();
    await user.type(fields.email, "empresa@example.com");
    await user.type(fields.title, "Propuesta de alianza");
    await user.type(fields.message, "Nos gustaría colaborar.");
    await user.click(
      screen.getByRole("button", { name: "Enviar consulta" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No pudimos enviar tu consulta. Intentá de nuevo en unos minutos.",
    );
  });
});
