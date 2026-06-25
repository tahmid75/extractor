import { promisify } from "util";
import libre from "libreoffice-convert";
import sharp from "sharp";
import { rasterizePdf } from "@/lib/extraction/pdf-utils";
import { normalizeImagePage } from "@/lib/extraction/image-utils";

const convertAsync = promisify(libre.convert);

export type SourceType = "pdf" | "docx" | "image";

export function detectSourceType(filename: string, mimeType: string): SourceType {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".docx") || mimeType.includes("wordprocessingml")) {
    return "docx";
  }
  if (
    mimeType.startsWith("image/") ||
    /\.(png|jpe?g|webp)$/i.test(lower)
  ) {
    return "image";
  }
  return "pdf";
}

export async function normalizeToPages(
  buffer: Buffer,
  sourceType: SourceType
): Promise<Buffer[]> {
  switch (sourceType) {
    case "pdf":
      return rasterizePdf(buffer);
    case "docx": {
      let pdfBuffer: Buffer;
      try {
        pdfBuffer = await convertAsync(buffer, ".pdf", undefined);
      } catch {
        throw new Error(
          "Failed to convert DOCX. LibreOffice must be installed (included in Docker)."
        );
      }
      return rasterizePdf(pdfBuffer);
    }
    case "image":
      return [await normalizeImagePage(await sharp(buffer).png().toBuffer())];
    default:
      throw new Error("Unsupported document type.");
  }
}
