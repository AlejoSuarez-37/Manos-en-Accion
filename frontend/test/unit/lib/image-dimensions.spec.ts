import { describe, expect, it } from "vitest";
import { getImageDimensions } from "@/lib/image-dimensions";

function bytes(values: number[]): Blob {
  return new Blob([new Uint8Array(values)]);
}

function u32(value: number): number[] {
  return [
    (value >>> 24) & 0xff,
    (value >>> 16) & 0xff,
    (value >>> 8) & 0xff,
    value & 0xff,
  ];
}

describe("getImageDimensions", () => {
  it("lee las dimensiones de un PNG", async () => {
    const png = bytes([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
      ...u32(13),
      0x49, 0x48, 0x44, 0x52,
      ...u32(1000),
      ...u32(1000),
    ]);

    await expect(getImageDimensions(png)).resolves.toEqual({
      width: 1000,
      height: 1000,
    });
  });

  it("lee las dimensiones de un JPEG", async () => {
    const jpeg = bytes([
      0xff, 0xd8,
      0xff, 0xe0, 0x00, 0x04, 0x00, 0x00,
      0xff, 0xc0, 0x00, 0x11, 0x08,
      0x03, 0x20,
      0x03, 0xe8,
    ]);

    await expect(getImageDimensions(jpeg)).resolves.toEqual({
      width: 1000,
      height: 800,
    });
  });

  it("lee las dimensiones de un WebP VP8X", async () => {
    const webp = bytes([
      0x52, 0x49, 0x46, 0x46,
      0x00, 0x00, 0x00, 0x00,
      0x57, 0x45, 0x42, 0x50,
      0x56, 0x50, 0x38, 0x58,
      0x0a, 0x00, 0x00, 0x00,
      0x00, 0x00, 0x00, 0x00,
      0xe7, 0x03, 0x00,
      0x1f, 0x03, 0x00,
    ]);

    await expect(getImageDimensions(webp)).resolves.toEqual({
      width: 1000,
      height: 800,
    });
  });

  it("devuelve null para un archivo desconocido", async () => {
    await expect(getImageDimensions(bytes([1, 2, 3, 4]))).resolves.toBeNull();
  });
});
