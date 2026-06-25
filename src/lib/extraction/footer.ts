import { FOOTER_HEIGHT_RATIO, MIN_INK_RATIO } from "@/lib/constants";
import { cropImage, getImageDimensions, isRegionEmpty, ratioBounds } from "@/lib/extraction/image-utils";
import type { Bounds } from "@/lib/extraction/types";

export interface FooterExtractionResult {
  status: "found" | "not_detected";
  imageBuffer?: Buffer;
  bounds: Bounds;
  defaultBounds: Bounds;
  pageIndex: number;
  message?: string;
}

export async function extractFooter(lastPage: Buffer, pageIndex: number): Promise<FooterExtractionResult> {
  const { width, height } = await getImageDimensions(lastPage);
  const defaultBounds = ratioBounds(
    width,
    height,
    0,
    1 - FOOTER_HEIGHT_RATIO,
    1,
    FOOTER_HEIGHT_RATIO
  );
  const cropped = await cropImage(lastPage, defaultBounds);
  const empty = await isRegionEmpty(cropped, MIN_INK_RATIO);

  if (empty) {
    return {
      status: "not_detected",
      bounds: defaultBounds,
      defaultBounds,
      pageIndex,
      message: "No footer content detected in the bottom region of the last page.",
    };
  }

  return {
    status: "found",
    imageBuffer: cropped,
    bounds: defaultBounds,
    defaultBounds,
    pageIndex,
  };
}
