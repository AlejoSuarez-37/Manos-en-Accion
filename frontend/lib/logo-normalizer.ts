export const NORMALIZED_LOGO_SIZE = 1000;
export const LOGO_CONTENT_RATIO = 0.65;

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

export type LogoBackground =
  | { type: "transparent" }
  | { type: "color"; r: number; g: number; b: number };

export interface LogoPlacement {
  dx: number;
  dy: number;
  dw: number;
  dh: number;
}

function pixelOffset(width: number, x: number, y: number): number {
  return (y * width + x) * 4;
}

export function detectLogoBackground(
  pixels: PixelBuffer,
): LogoBackground | null {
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
  background: LogoBackground | null,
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

export function computeLogoPlacement(
  bounds: ContentBounds,
  canvasSize = NORMALIZED_LOGO_SIZE,
  contentRatio = LOGO_CONTENT_RATIO,
): LogoPlacement {
  if (bounds.width <= 0 || bounds.height <= 0) {
    throw new Error("El logo no tiene contenido visible");
  }

  const maxSide = canvasSize * contentRatio;
  const scale = maxSide / Math.max(bounds.width, bounds.height);
  const dw = Math.max(1, Math.round(bounds.width * scale));
  const dh = Math.max(1, Math.round(bounds.height * scale));

  return {
    dx: Math.round((canvasSize - dw) / 2),
    dy: Math.round((canvasSize - dh) / 2),
    dw,
    dh,
  };
}

interface LoadedLogoImage {
  image: CanvasImageSource;
  width: number;
  height: number;
  close: () => void;
}

function loadHtmlImage(file: File): Promise<LoadedLogoImage> {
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

async function loadLogoImage(file: File): Promise<LoadedLogoImage> {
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

function getCanvasContext(
  canvas: HTMLCanvasElement,
): CanvasRenderingContext2D {
  const context = canvas.getContext("2d", { willReadFrequently: true });

  if (!context) {
    throw new Error("No se pudo inicializar el canvas");
  }

  return context;
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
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

export async function normalizeLogoImage(file: File): Promise<File> {
  const loaded = await loadLogoImage(file);

  try {
    if (loaded.width <= 0 || loaded.height <= 0) {
      throw new Error("La imagen no tiene dimensiones válidas");
    }

    const detectionScale = Math.min(
      1,
      NORMALIZED_LOGO_SIZE / Math.max(loaded.width, loaded.height),
    );
    const detectionWidth = Math.max(
      1,
      Math.round(loaded.width * detectionScale),
    );
    const detectionHeight = Math.max(
      1,
      Math.round(loaded.height * detectionScale),
    );

    const scratchCanvas = document.createElement("canvas");
    scratchCanvas.width = detectionWidth;
    scratchCanvas.height = detectionHeight;
    const scratchContext = getCanvasContext(scratchCanvas);
    scratchContext.drawImage(
      loaded.image,
      0,
      0,
      detectionWidth,
      detectionHeight,
    );
    const imageData = scratchContext.getImageData(
      0,
      0,
      detectionWidth,
      detectionHeight,
    );
    const pixels: PixelBuffer = {
      data: imageData.data,
      width: detectionWidth,
      height: detectionHeight,
    };
    const background = detectLogoBackground(pixels);
    const bounds = findContentBounds(pixels, background);

    if (!bounds) {
      throw new Error("La imagen no tiene contenido visible");
    }

    const sourceBounds: ContentBounds = {
      x: bounds.x * (loaded.width / detectionWidth),
      y: bounds.y * (loaded.height / detectionHeight),
      width: bounds.width * (loaded.width / detectionWidth),
      height: bounds.height * (loaded.height / detectionHeight),
    };
    const placement = computeLogoPlacement(sourceBounds);

    const outputCanvas = document.createElement("canvas");
    outputCanvas.width = NORMALIZED_LOGO_SIZE;
    outputCanvas.height = NORMALIZED_LOGO_SIZE;
    const outputContext = getCanvasContext(outputCanvas);
    outputContext.clearRect(0, 0, NORMALIZED_LOGO_SIZE, NORMALIZED_LOGO_SIZE);
    outputContext.imageSmoothingEnabled = true;
    outputContext.imageSmoothingQuality = "high";
    outputContext.drawImage(
      loaded.image,
      sourceBounds.x,
      sourceBounds.y,
      sourceBounds.width,
      sourceBounds.height,
      placement.dx,
      placement.dy,
      placement.dw,
      placement.dh,
    );

    const blob = await canvasToPngBlob(outputCanvas);
    const baseName = file.name.replace(/\.[^.]+$/, "") || "logo";

    return new File([blob], `${baseName}.png`, {
      type: "image/png",
      lastModified: Date.now(),
    });
  } finally {
    loaded.close();
  }
}
