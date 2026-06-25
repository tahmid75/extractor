import { LETTERHEAD_HEIGHT_RATIO, MIN_INK_RATIO } from "@/lib/constants";
import { cropImage, getImageDimensions, isRegionEmpty, ratioBounds } from "@/lib/extraction/image-utils";
import type { Bounds } from "@/lib/extraction/types";

export interface LetterheadExtractionResult {
  status: "found" | "not_detected";
  imageBuffer?: Buffer;
  bounds: Bounds;
  defaultBounds: Bounds;
  pageIndex: number;
  message?: string;
}

export async function extractLetterhead(firstPage: Buffer): Promise<LetterheadExtractionResult> {
  const { width, height } = await getImageDimensions(firstPage);
  const defaultBounds = ratioBounds(width, height, 0, 0, 1, LETTERHEAD_HEIGHT_RATIO);
  const cropped = await cropImage(firstPage, defaultBounds);
  const empty = await isRegionEmpty(cropped, MIN_INK_RATIO);

  if (empty) {
    return {
      status: "not_detected",
      bounds: defaultBounds,
      defaultBounds,
      pageIndex: 0,
      message: "No letterhead content detected in the top region of page 1.",
    };
  }

  return {
    status: "found",
    imageBuffer: cropped,
    bounds: defaultBounds,
    defaultBounds,
    pageIndex: 0,
  };
}
