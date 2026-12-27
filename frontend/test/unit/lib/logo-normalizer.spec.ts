import { describe, expect, it } from "vitest";
import {
  computeLogoPlacement,
  detectLogoBackground,
  findContentBounds,
  type PixelBuffer,
} from "@/lib/logo-normalizer";

type Pixel = [number, number, number, number];

function createPixels(
  width: number,
  height: number,
  paint: (x: number, y: number) => Pixel,
): PixelBuffer {
  const data = new Uint8ClampedArray(width * height * 4);

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4;
      const pixel = paint(x, y);
      data[offset] = pixel[0];
      data[offset + 1] = pixel[1];
      data[offset + 2] = pixel[2];
      data[offset + 3] = pixel[3];
    }
  }

  return { data, width, height };
}

function paintRect(
  base: Pixel,
  rect: { x: number; y: number; width: number; height: number },
  color: Pixel,
) {
  return (x: number, y: number): Pixel =>
    x >= rect.x &&
    x < rect.x + rect.width &&
    y >= rect.y &&
    y < rect.y + rect.height
      ? color
      : base;
}

describe("detectLogoBackground", () => {
  it("detecta fondo transparente cuando las esquinas son transparentes", () => {
    const pixels = createPixels(10, 10, () => [0, 0, 0, 0]);

    expect(detectLogoBackground(pixels)).toEqual({ type: "transparent" });
  });

  it("detecta un fondo blanco opaco uniforme", () => {
    const pixels = createPixels(10, 10, () => [255, 255, 255, 255]);

    expect(detectLogoBackground(pixels)).toEqual({
      type: "color",
      r: 255,
      g: 255,
      b: 255,
    });
  });

  it("devuelve null cuando las esquinas no comparten fondo", () => {
    const pixels = createPixels(10, 10, (x, y) => {
      if (x < 5 && y < 5) return [255, 255, 255, 255];
      if (x >= 5 && y < 5) return [20, 40, 200, 255];
      if (x < 5) return [200, 40, 20, 255];
      return [20, 200, 40, 255];
    });

    expect(detectLogoBackground(pixels)).toBeNull();
  });
});

describe("findContentBounds", () => {
  it("calcula el recorte del arte sobre fondo transparente", () => {
    const pixels = createPixels(
      10,
      10,
      paintRect(
        [0, 0, 0, 0],
        { x: 2, y: 3, width: 4, height: 5 },
        [30, 80, 160, 255],
      ),
    );
    const background = detectLogoBackground(pixels);

    expect(findContentBounds(pixels, background)).toEqual({
      x: 2,
      y: 3,
      width: 4,
      height: 5,
    });
  });

  it("ignora los márgenes blancos de una imagen opaca", () => {
    const pixels = createPixels(
      100,
      100,
      paintRect(
        [255, 255, 255, 255],
        { x: 20, y: 10, width: 30, height: 50 },
        [20, 60, 120, 255],
      ),
    );
    const background = detectLogoBackground(pixels);

    expect(background).toEqual({ type: "color", r: 255, g: 255, b: 255 });
    expect(findContentBounds(pixels, background)).toEqual({
      x: 20,
      y: 10,
      width: 30,
      height: 50,
    });
  });

  it("devuelve null si no hay contenido visible", () => {
    const transparent = createPixels(10, 10, () => [0, 0, 0, 0]);
    const white = createPixels(10, 10, () => [255, 255, 255, 255]);

    expect(
      findContentBounds(transparent, detectLogoBackground(transparent)),
    ).toBeNull();
    expect(
      findContentBounds(white, detectLogoBackground(white)),
    ).toBeNull();
  });

  it("usa el lienzo completo cuando el fondo no es uniforme", () => {
    const pixels = createPixels(10, 8, (x, y) =>
      (x + y) % 2 === 0 ? [255, 255, 255, 255] : [10, 20, 30, 255],
    );

    expect(findContentBounds(pixels, null)).toEqual({
      x: 0,
      y: 0,
      width: 10,
      height: 8,
    });
  });
});

describe("computeLogoPlacement", () => {
  it("centra el arte al 65% del cuadrado manteniendo proporción", () => {
    expect(
      computeLogoPlacement({ x: 266, y: 245, width: 462, height: 497 }),
    ).toEqual({
      dx: 198,
      dy: 175,
      dw: 604,
      dh: 650,
    });
  });

  it("usa el lado mayor como referencia para logos apaisados", () => {
    expect(
      computeLogoPlacement({ x: 0, y: 0, width: 500, height: 250 }),
    ).toEqual({
      dx: 175,
      dy: 338,
      dw: 650,
      dh: 325,
    });
  });

  it("rechaza bounds vacíos", () => {
    expect(() =>
      computeLogoPlacement({ x: 0, y: 0, width: 0, height: 10 }),
    ).toThrow("El logo no tiene contenido visible");
  });
});
