import { pdf } from "pdf-to-img";
import { PDF_RENDER_SCALE } from "@/lib/constants";
import { normalizeImagePage } from "@/lib/extraction/image-utils";

export async function rasterizePdf(pdfBuffer: Buffer): Promise<Buffer[]> {
  const pages: Buffer[] = [];
  const document = await pdf(pdfBuffer, { scale: PDF_RENDER_SCALE });

  for await (const page of document) {
    pages.push(await normalizeImagePage(Buffer.from(page)));
  }

  if (pages.length === 0) {
    throw new Error("PDF contains no pages.");
  }

  return pages;
}

export async function looksScanned(pageBuffer: Buffer): Promise<boolean> {
  const stats = await import("sharp").then((m) =>
    m.default(pageBuffer).stats()
  );
  const channels = stats.channels;
  if (!channels || channels.length < 3) return true;

  const avgStdDev =
    channels.slice(0, 3).reduce((sum, c) => sum + c.stdev, 0) / 3;
  return avgStdDev > 35;
}
