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
} from "./image-normalizer";

export const SPONSOR_CANVAS_WIDTH = 1000;
export const SPONSOR_CANVAS_HEIGHT = 500;
export const SPONSOR_CONTENT_MAX_WIDTH_RATIO = 0.83;
export const SPONSOR_CONTENT_MAX_HEIGHT_RATIO = 0.8;

export interface SponsorPlacement {
  dx: number;
  dy: number;
  dw: number;
  dh: number;
}

export interface SponsorCanvasPlan {
  width: number;
  height: number;
  background: ImageBackground;
  placement: SponsorPlacement;
}

export function computeSponsorPlacement(
  bounds: ContentBounds,
  canvasWidth = SPONSOR_CANVAS_WIDTH,
  canvasHeight = SPONSOR_CANVAS_HEIGHT,
  maxWidthRatio = SPONSOR_CONTENT_MAX_WIDTH_RATIO,
  maxHeightRatio = SPONSOR_CONTENT_MAX_HEIGHT_RATIO,
): SponsorPlacement {
  if (bounds.width <= 0 || bounds.height <= 0) {
    throw new Error("El logo de la marca no tiene contenido visible");
  }

  const maxWidth = canvasWidth * maxWidthRatio;
  const maxHeight = canvasHeight * maxHeightRatio;
  const scale = Math.min(
    maxWidth / bounds.width,
    maxHeight / bounds.height,
  );
  const dw = Math.max(1, Math.round(bounds.width * scale));
  const dh = Math.max(1, Math.round(bounds.height * scale));

  return {
    dx: Math.round((canvasWidth - dw) / 2),
    dy: Math.round((canvasHeight - dh) / 2),
    dw,
    dh,
  };
}

export function planSponsorCanvas(
  bounds: ContentBounds,
  background: ImageBackground,
): SponsorCanvasPlan {
  return {
    width: SPONSOR_CANVAS_WIDTH,
    height: SPONSOR_CANVAS_HEIGHT,
    background,
    placement: computeSponsorPlacement(bounds),
  };
}

export async function normalizeSponsorImage(file: File): Promise<File> {
  const loaded = await loadImageSource(file);

  try {
    const { pixels, scaleX, scaleY } = readScaledPixels(
      loaded.image,
      loaded.width,
      loaded.height,
      SPONSOR_CANVAS_WIDTH,
    );
    const background = detectImageBackground(pixels);

    if (background === null) {
      return file;
    }

    const bounds = findContentBounds(pixels, background);

    if (!bounds) {
      throw new Error("La imagen no tiene contenido visible");
    }

    const sourceBounds = scaleBounds(bounds, scaleX, scaleY);
    const plan = planSponsorCanvas(sourceBounds, background);
    const { canvas, context } = createCanvas(plan.width, plan.height);
    context.clearRect(0, 0, plan.width, plan.height);

    if (plan.background.type === "color") {
      context.fillStyle = `rgb(${plan.background.r}, ${plan.background.g}, ${plan.background.b})`;
      context.fillRect(0, 0, plan.width, plan.height);
    }

    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(
      loaded.image,
      sourceBounds.x,
      sourceBounds.y,
      sourceBounds.width,
      sourceBounds.height,
      plan.placement.dx,
      plan.placement.dy,
      plan.placement.dw,
      plan.placement.dh,
    );

    const blob = await canvasToPngBlob(canvas);

    return createNormalizedPngFile(blob, file.name);
  } finally {
    loaded.close();
  }
}
