const ALPHA_THRESHOLD = 8;
const COLOR_TOLERANCE = 24;

export interface PixelBuffer {
  readonly data: Uint8ClampedArray;
  readonly width: number;
  readonly height: number;
}

export interface ContentBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type ImageBackground =
  | { type: "transparent" }
  | { type: "color"; r: number; g: number; b: number };

export interface LoadedImageSource {
  image: CanvasImageSource;
  width: number;
  height: number;
  close: () => void;
}

export interface ScaledImagePixels {
  pixels: PixelBuffer;
  scaleX: number;
  scaleY: number;
}

function pixelOffset(width: number, x: number, y: number): number {
  return (y * width + x) * 4;
}

export function detectImageBackground(
  pixels: PixelBuffer,
): ImageBackground | null {
  const { data, width, height } = pixels;
  const corners = [
    [0, 0],
    [width - 1, 0],
    [0, height - 1],
    [width - 1, height - 1],
  ].map(([x, y]) => {
    const offset = pixelOffset(width, x, y);
    return {
      r: data[offset],
      g: data[offset + 1],
      b: data[offset + 2],
      a: data[offset + 3],
    };
  });

  if (corners.every((corner) => corner.a <= ALPHA_THRESHOLD)) {
    return { type: "transparent" };
  }

  if (corners.some((corner) => corner.a <= ALPHA_THRESHOLD)) {
    return null;
  }

  const reference = corners[0];
  const uniform = corners.every(
    (corner) =>
      Math.abs(corner.r - reference.r) <= COLOR_TOLERANCE &&
      Math.abs(corner.g - reference.g) <= COLOR_TOLERANCE &&
      Math.abs(corner.b - reference.b) <= COLOR_TOLERANCE,
  );

  if (!uniform) return null;

  return {
    type: "color",
    r: Math.round(
      corners.reduce((sum, corner) => sum + corner.r, 0) / corners.length,
    ),
    g: Math.round(
      corners.reduce((sum, corner) => sum + corner.g, 0) / corners.length,
    ),
    b: Math.round(
      corners.reduce((sum, corner) => sum + corner.b, 0) / corners.length,
    ),
  };
}

export function findContentBounds(
  pixels: PixelBuffer,
  background: ImageBackground | null,
): ContentBounds | null {
  const { data, width, height } = pixels;

  if (background === null) {
    return { x: 0, y: 0, width, height };
  }

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = pixelOffset(width, x, y);
      const alpha = data[offset + 3];

      if (alpha <= ALPHA_THRESHOLD) continue;

      if (
        background.type === "color" &&
        Math.abs(data[offset] - background.r) <= COLOR_TOLERANCE &&
        Math.abs(data[offset + 1] - background.g) <= COLOR_TOLERANCE &&
        Math.abs(data[offset + 2] - background.b) <= COLOR_TOLERANCE
      ) {
        continue;
      }

      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  if (maxX < minX || maxY < minY) return null;

  return {
    x: minX,
    y: minY,
    width: maxX - minX + 1,
    height: maxY - minY + 1,
  };
}

export function scaleBounds(
  bounds: ContentBounds,
  scaleX: number,
  scaleY: number,
): ContentBounds {
  return {
    x: bounds.x * scaleX,
    y: bounds.y * scaleY,
    width: bounds.width * scaleX,
    height: bounds.height * scaleY,
  };
}

function loadHtmlImage(file: Blob): Promise<LoadedImageSource> {
  const objectUrl = URL.createObjectURL(file);

  return new Promise((resolve, reject) => {
    const image = new Image();

    image.onload = () => {
      resolve({
        image,
        width: image.naturalWidth || image.width,
        height: image.naturalHeight || image.height,
        close: () => URL.revokeObjectURL(objectUrl),
      });
    };

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("No se pudo decodificar la imagen"));
    };

    image.src = objectUrl;
  });
}

export async function loadImageSource(file: Blob): Promise<LoadedImageSource> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        image: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        close: () => bitmap.close(),
      };
    } catch {
      return loadHtmlImage(file);
    }
  }

  return loadHtmlImage(file);
}

export function createCanvas(
  width: number,
  height: number,
): { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D } {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });

  if (!context) {
    throw new Error("No se pudo inicializar el canvas");
  }

  return { canvas, context };
}

export function readScaledPixels(
  image: CanvasImageSource,
  width: number,
  height: number,
  maxDimension: number,
): ScaledImagePixels {
  if (width <= 0 || height <= 0) {
    throw new Error("La imagen no tiene dimensiones válidas");
  }

  const detectionScale = Math.min(
    1,
    maxDimension / Math.max(width, height),
  );
  const detectionWidth = Math.max(1, Math.round(width * detectionScale));
  const detectionHeight = Math.max(1, Math.round(height * detectionScale));
  const { context } = createCanvas(detectionWidth, detectionHeight);
  context.drawImage(image, 0, 0, detectionWidth, detectionHeight);
  const imageData = context.getImageData(
    0,
    0,
    detectionWidth,
    detectionHeight,
  );

  return {
    pixels: {
      data: imageData.data,
      width: detectionWidth,
      height: detectionHeight,
    },
    scaleX: width / detectionWidth,
    scaleY: height / detectionHeight,
  };
}

export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error("No se pudo generar el PNG normalizado"));
      }
    }, "image/png");
  });
}

export function createNormalizedPngFile(
  blob: Blob,
  originalName: string,
): File {
  const baseName = originalName.replace(/\.[^.]+$/, "") || "logo";

  return new File([blob], `${baseName}.png`, {
    type: "image/png",
    lastModified: Date.now(),
  });
}
