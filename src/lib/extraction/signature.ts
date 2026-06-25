import { MIN_CLUSTER_PIXELS, MIN_INK_RATIO, SIGNATURE_ROI } from "@/lib/constants";
import {
  cropImage,
  detectInkBounds,
  getImageDimensions,
  isRegionEmpty,
  ratioBounds,
} from "@/lib/extraction/image-utils";
import { runOcrFallback } from "@/lib/extraction/ocr";
import { looksScanned } from "@/lib/extraction/pdf-utils";
import type { Bounds } from "@/lib/extraction/types";

export interface SignatureExtractionResult {
  status: "found" | "not_detected";
  imageBuffer?: Buffer;
  bounds: Bounds;
  defaultBounds: Bounds;
  pageIndex: number;
  confidence?: number;
  message?: string;
}

export async function extractSignature(
  lastPage: Buffer,
  pageIndex: number
): Promise<SignatureExtractionResult> {
  const { width, height } = await getImageDimensions(lastPage);
  const roi = ratioBounds(
    width,
    height,
    1 - SIGNATURE_ROI.rightRatio,
    1 - SIGNATURE_ROI.bottomRatio,
    SIGNATURE_ROI.rightRatio,
    SIGNATURE_ROI.bottomRatio
  );

  let bounds: Bounds | null = null;
  let confidence = 0;
  let message: string | undefined;

  const inkResult = await detectInkBounds(lastPage, roi, MIN_CLUSTER_PIXELS);
  bounds = inkResult.bounds;
  confidence = inkResult.confidence;

  if (!bounds) {
    const scanned = await looksScanned(lastPage);
    if (scanned) {
      const ocrResult = await runOcrFallback(lastPage, roi);
      bounds = ocrResult.bounds;
      confidence = ocrResult.confidence;
      if (bounds) {
        message = `Signature region inferred via OCR (${ocrResult.text || "ink cluster"}).`;
      }
    }
  }

  if (!bounds) {
    return {
      status: "not_detected",
      bounds: roi,
      defaultBounds: roi,
      pageIndex,
      confidence: 0,
      message: "No signature detected in the bottom-right region of the last page.",
    };
  }

  const cropped = await cropImage(lastPage, bounds);
  const empty = await isRegionEmpty(cropped, MIN_INK_RATIO);

  if (empty) {
    return {
      status: "not_detected",
      bounds,
      defaultBounds: roi,
      pageIndex,
      confidence: 0,
      message: "Signature region was too faint to extract.",
    };
  }

  return {
    status: "found",
    imageBuffer: cropped,
    bounds,
    defaultBounds: roi,
    pageIndex,
    confidence,
    message,
  };
}
