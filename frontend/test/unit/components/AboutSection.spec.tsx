import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AboutSection from "@/components/AboutSection";
import { getMissionVision } from "@/lib/mission-vision";
import { getTeamMembers } from "@/lib/team";

vi.mock("@/lib/mission-vision", () => ({
  getMissionVision: vi.fn(),
}));

vi.mock("@/lib/team", () => ({
  getTeamMembers: vi.fn(),
}));

const mockedGetMissionVision = vi.mocked(getMissionVision);
const mockedGetTeamMembers = vi.mocked(getTeamMembers);

const info = {
  whoWeAre: "Somos una asociación civil que acompaña a las comunidades.",
  mission: "Acompañamos trayectorias con programas educativos y productivos.",
  vision: "Construir oportunidades para que cada persona despliegue su potencial.",
  updatedAt: "2026-01-15T12:00:00.000Z",
};

const member = {
  id: "team-1",
  position: 1,
  name: "Ana Pérez",
  role: "Coordinadora",
  bio: null,
  imageUrl: "/logo.jpg",
};

describe("AboutSection", () => {
  beforeEach(() => {
    mockedGetMissionVision.mockReset();
    mockedGetTeamMembers.mockReset();
    mockedGetMissionVision.mockResolvedValue(info);
    mockedGetTeamMembers.mockResolvedValue([member]);
  });

  it("muestra los textos institucionales antes del equipo", async () => {
    render(<AboutSection />);

    const whoWeAre = await screen.findByText(info.whoWeAre);
    const mission = screen.getByText(info.mission);
    const vision = screen.getByText(info.vision);
    const teamHeading = screen.getByRole("heading", {
      name: "Nuestro equipo",
    });
    const memberName = await screen.findByText("Ana Pérez");

    expect(
      screen.getByRole("heading", { name: "Quiénes somos" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Nuestra misión" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Nuestra visión" }),
    ).toBeInTheDocument();

    expect(
      whoWeAre.compareDocumentPosition(mission) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      mission.compareDocumentPosition(vision) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      vision.compareDocumentPosition(teamHeading) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      teamHeading.compareDocumentPosition(memberName) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    expect(mockedGetMissionVision).toHaveBeenCalledTimes(1);
    expect(mockedGetTeamMembers).toHaveBeenCalledTimes(1);
  });

  it("oculta los textos institucionales cuando no hay información", async () => {
    mockedGetMissionVision.mockResolvedValue({
      whoWeAre: null,
      mission: null,
      vision: null,
      updatedAt: null,
    });

    render(<AboutSection />);

    expect(await screen.findByText("Ana Pérez")).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Quiénes somos" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Nuestra misión" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Nuestra visión" }),
    ).not.toBeInTheDocument();
  });

  it("muestra un error institucional sin ocultar al equipo", async () => {
    mockedGetMissionVision.mockRejectedValue(new Error("network"));

    render(<AboutSection />);

    expect(
      await screen.findByText(
        "No pudimos cargar la información institucional.",
      ),
    ).toBeInTheDocument();
    expect(await screen.findByText("Ana Pérez")).toBeInTheDocument();
  });

  it("muestra un error del equipo sin ocultar la información institucional", async () => {
    mockedGetTeamMembers.mockRejectedValue(new Error("network"));

    render(<AboutSection />);

    expect(await screen.findByText(info.whoWeAre)).toBeInTheDocument();
    expect(
      await screen.findByText("No pudimos cargar el equipo."),
    ).toBeInTheDocument();
  });
});
