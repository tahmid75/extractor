import { randomUUID } from "crypto";
import { detectSourceType, normalizeToPages } from "@/lib/document-normalizer";
import { extractFooter } from "@/lib/extraction/footer";
import { extractLetterhead } from "@/lib/extraction/letterhead";
import { cropImage, exportImage } from "@/lib/extraction/image-utils";
import { extractSignature } from "@/lib/extraction/signature";
import type {
  CropOverride,
  ExtractResponse,
  RegionName,
  RegionResult,
  StoredDocument,
} from "@/lib/extraction/types";
import { getDocument, persistRegionImage, readRegionImage, saveDocument } from "@/lib/storage";

function toRegionResult(
  docId: string,
  region: RegionName,
  data: StoredDocument["regions"][RegionName]
): RegionResult {
  return {
    status: data.status,
    mimeType: "image/png",
    url: `/api/regions/${docId}/${region}?format=png`,
    bounds: data.bounds,
    defaultBounds: data.defaultBounds,
    confidence: data.confidence,
    message: data.message,
    pageIndex: data.pageIndex,
  };
}

export async function processDocument(
  buffer: Buffer,
  filename: string,
  mimeType: string
): Promise<ExtractResponse> {
  const sourceType = detectSourceType(filename, mimeType);
  const pages = await normalizeToPages(buffer, sourceType);

  const firstPage = pages[0];
  const lastPage = pages[pages.length - 1];
  const lastPageIndex = pages.length - 1;

  const [letterhead, footer, signature] = await Promise.all([
    extractLetterhead(firstPage),
    extractFooter(lastPage, lastPageIndex),
    extractSignature(lastPage, lastPageIndex),
  ]);

  const id = randomUUID();
  const regions: StoredDocument["regions"] = {
    letterhead: { ...letterhead },
    footer: { ...footer },
    signature: { ...signature },
  };

  for (const name of Object.keys(regions) as RegionName[]) {
    const region = regions[name];
    if (region.imageBuffer) {
      await persistRegionImage(id, name, region.imageBuffer);
    }
  }

  const doc: StoredDocument = {
    id,
    filename,
    sourceType,
    pageCount: pages.length,
    pages,
    previewBuffer: firstPage,
    regions,
    createdAt: Date.now(),
  };

  await saveDocument(doc);

  return {
    id,
    filename,
    pageCount: pages.length,
    previewUrl: `/api/preview/${id}`,
    sourceType,
    regions: {
      letterhead: toRegionResult(id, "letterhead", regions.letterhead),
      footer: toRegionResult(id, "footer", regions.footer),
      signature: toRegionResult(id, "signature", regions.signature),
    },
  };
}

export async function applyCropOverride(
  docId: string,
  override: CropOverride
): Promise<RegionResult> {
  const doc = await getDocument(docId);
  if (!doc) {
    throw new Error("Document not found.");
  }

  const pageIndex = override.pageIndex ?? doc.regions[override.region].pageIndex;
  const page = doc.pages[pageIndex];
  if (!page) {
    throw new Error("Invalid page index.");
  }

  const cropped = await cropImage(page, override.bounds);
  const regionData = doc.regions[override.region];
  regionData.bounds = override.bounds;
  regionData.pageIndex = pageIndex;
  regionData.imageBuffer = cropped;
  regionData.status = "found";
  regionData.message = "Region updated with custom crop.";

  await persistRegionImage(docId, override.region, cropped);
  await saveDocument(doc);

  return toRegionResult(docId, override.region, regionData);
}

export async function getRegionExport(
  docId: string,
  region: RegionName,
  format: "png" | "jpeg"
): Promise<{ buffer: Buffer; mimeType: "image/png" | "image/jpeg" } | null> {
  const doc = await getDocument(docId);
  if (!doc) return null;

  const regionData = doc.regions[region];
  let buffer = regionData.imageBuffer;

  if (!buffer) {
    buffer = (await readRegionImage(docId, region)) ?? undefined;
  }

  if (!buffer || regionData.status === "not_detected") {
    return null;
  }

  return exportImage(buffer, format);
}
