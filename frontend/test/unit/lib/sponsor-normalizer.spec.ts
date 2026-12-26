import { describe, expect, it } from "vitest";
import {
  SPONSOR_CANVAS_HEIGHT,
  SPONSOR_CANVAS_WIDTH,
  computeSponsorPlacement,
  planSponsorCanvas,
} from "@/lib/sponsor-normalizer";

describe("computeSponsorPlacement", () => {
  it("centra un logo ancho al 83% del lienzo 1000×500", () => {
    expect(
      computeSponsorPlacement({ x: 97, y: 391, width: 830, height: 240 }),
    ).toEqual({
      dx: 85,
      dy: 130,
      dw: 830,
      dh: 240,
    });
  });

  it("escala una imagen más chica manteniendo proporción", () => {
    expect(
      computeSponsorPlacement({ x: 32, y: 148, width: 321, height: 88 }),
    ).toEqual({
      dx: 85,
      dy: 136,
      dw: 830,
      dh: 228,
    });
  });

  it("limita la altura al 80% del lienzo para logos altos", () => {
    expect(
      computeSponsorPlacement({ x: 0, y: 0, width: 400, height: 800 }),
    ).toEqual({
      dx: 400,
      dy: 50,
      dw: 200,
      dh: 400,
    });
  });

  it("rechaza bounds vacíos", () => {
    expect(() =>
      computeSponsorPlacement({ x: 0, y: 0, width: 0, height: 100 }),
    ).toThrow("El logo de la marca no tiene contenido visible");
  });
});

describe("planSponsorCanvas", () => {
  const bounds = { x: 0, y: 0, width: 830, height: 240 };

  it("conserva el fondo transparente", () => {
    expect(
      planSponsorCanvas(bounds, { type: "transparent" }),
    ).toEqual({
      width: SPONSOR_CANVAS_WIDTH,
      height: SPONSOR_CANVAS_HEIGHT,
      background: { type: "transparent" },
      placement: { dx: 85, dy: 130, dw: 830, dh: 240 },
    });
  });

  it("conserva el color del fondo ideal", () => {
    expect(
      planSponsorCanvas(bounds, { type: "color", r: 255, g: 255, b: 255 }),
    ).toEqual({
      width: 1000,
      height: 500,
      background: { type: "color", r: 255, g: 255, b: 255 },
      placement: { dx: 85, dy: 130, dw: 830, dh: 240 },
    });
  });
});
