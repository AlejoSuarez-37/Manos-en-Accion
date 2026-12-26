import {
  canvasToPngBlob,
  createCanvas,
  createNormalizedPngFile,
  detectImageBackground,
  findContentBounds,
  loadImageSource,
  readScaledPixels,
  scaleBounds,
  type ContentBounds,
  type ImageBackground,
  type PixelBuffer,
} from "./image-normalizer";

export const NORMALIZED_LOGO_SIZE = 1000;
export const LOGO_CONTENT_RATIO = 0.65;

export { findContentBounds };
export { detectImageBackground as detectLogoBackground };
export type { ContentBounds, PixelBuffer };

export type LogoBackground = ImageBackground;

export interface LogoPlacement {
  dx: number;
  dy: number;
  dw: number;
  dh: number;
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

export async function normalizeLogoImage(file: File): Promise<File> {
  const loaded = await loadImageSource(file);

  try {
    const { pixels, scaleX, scaleY } = readScaledPixels(
      loaded.image,
      loaded.width,
      loaded.height,
      NORMALIZED_LOGO_SIZE,
    );
    const background = detectImageBackground(pixels);
    const bounds = findContentBounds(pixels, background);

    if (!bounds) {
      throw new Error("La imagen no tiene contenido visible");
    }

    const sourceBounds = scaleBounds(bounds, scaleX, scaleY);
    const placement = computeLogoPlacement(sourceBounds);
    const { canvas, context } = createCanvas(
      NORMALIZED_LOGO_SIZE,
      NORMALIZED_LOGO_SIZE,
    );
    context.clearRect(0, 0, NORMALIZED_LOGO_SIZE, NORMALIZED_LOGO_SIZE);
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(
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

    const blob = await canvasToPngBlob(canvas);

    return createNormalizedPngFile(blob, file.name);
  } finally {
    loaded.close();
  }
}
