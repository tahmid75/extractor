import sharp from "sharp";
import type { Bounds } from "@/lib/extraction/types";

export async function getImageDimensions(
  buffer: Buffer
): Promise<{ width: number; height: number }> {
  const meta = await sharp(buffer).metadata();
  return {
    width: meta.width ?? 0,
    height: meta.height ?? 0,
  };
}

export function clampBounds(bounds: Bounds, width: number, height: number): Bounds {
  const x = Math.max(0, Math.min(bounds.x, width - 1));
  const y = Math.max(0, Math.min(bounds.y, height - 1));
  const maxWidth = width - x;
  const maxHeight = height - y;
  return {
    x: Math.round(x),
    y: Math.round(y),
    width: Math.round(Math.max(1, Math.min(bounds.width, maxWidth))),
    height: Math.round(Math.max(1, Math.min(bounds.height, maxHeight))),
  };
}

export function ratioBounds(
  width: number,
  height: number,
  xRatio: number,
  yRatio: number,
  wRatio: number,
  hRatio: number
): Bounds {
  return clampBounds(
    {
      x: width * xRatio,
      y: height * yRatio,
      width: width * wRatio,
      height: height * hRatio,
    },
    width,
    height
  );
}

export async function cropImage(buffer: Buffer, bounds: Bounds): Promise<Buffer> {
  const { width, height } = await getImageDimensions(buffer);
  const safe = clampBounds(bounds, width, height);
  return sharp(buffer)
    .extract({
      left: safe.x,
      top: safe.y,
      width: safe.width,
      height: safe.height,
    })
    .png()
    .toBuffer();
}

export async function exportImage(
  buffer: Buffer,
  format: "png" | "jpeg"
): Promise<{ buffer: Buffer; mimeType: "image/png" | "image/jpeg" }> {
  if (format === "jpeg") {
    return {
      buffer: await sharp(buffer).jpeg({ quality: 90 }).toBuffer(),
      mimeType: "image/jpeg",
    };
  }
  return {
    buffer: await sharp(buffer).png().toBuffer(),
    mimeType: "image/png",
  };
}

export async function computeInkRatio(buffer: Buffer): Promise<number> {
  const { data, info } = await sharp(buffer)
    .grayscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

  let darkPixels = 0;
  const total = info.width * info.height;
  if (total === 0) return 0;

  for (let i = 0; i < data.length; i++) {
    if (data[i] < 235) darkPixels++;
  }
  return darkPixels / total;
}

export async function detectInkBounds(
  pageBuffer: Buffer,
  roi: Bounds,
  minClusterPixels = 120
): Promise<{ bounds: Bounds | null; confidence: number }> {
  const { width, height } = await getImageDimensions(pageBuffer);
  const safeRoi = clampBounds(roi, width, height);

  const roiBuffer = await sharp(pageBuffer)
    .extract({
      left: safeRoi.x,
      top: safeRoi.y,
      width: safeRoi.width,
      height: safeRoi.height,
    })
    .grayscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { data, info } = roiBuffer;
  const threshold = 210;
  let minX = info.width;
  let minY = info.height;
  let maxX = -1;
  let maxY = -1;
  let darkCount = 0;

  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const idx = y * info.width + x;
      if (data[idx] < threshold) {
        darkCount++;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (darkCount < minClusterPixels || maxX < 0) {
    return { bounds: null, confidence: 0 };
  }

  const pad = 12;
  const bounds = clampBounds(
    {
      x: safeRoi.x + Math.max(0, minX - pad),
      y: safeRoi.y + Math.max(0, minY - pad),
      width: maxX - minX + 1 + pad * 2,
      height: maxY - minY + 1 + pad * 2,
    },
    width,
    height
  );

  const confidence = Math.min(1, darkCount / (info.width * info.height * 0.05));
  return { bounds, confidence };
}

export async function isRegionEmpty(buffer: Buffer, minInkRatio = 0.008): Promise<boolean> {
  const ratio = await computeInkRatio(buffer);
  return ratio < minInkRatio;
}

export async function normalizeImagePage(buffer: Buffer): Promise<Buffer> {
  return sharp(buffer).png().toBuffer();
}
