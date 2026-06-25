import sharp from "sharp";
import { createWorker, type Worker } from "tesseract.js";
import type { Bounds } from "@/lib/extraction/types";
import { clampBounds, getImageDimensions } from "@/lib/extraction/image-utils";

let workerPromise: Promise<Worker> | null = null;

async function getWorker(): Promise<Worker> {
  if (!workerPromise) {
    workerPromise = createWorker("eng");
  }
  return workerPromise;
}

interface OcrWord {
  text: string;
  confidence: number;
  bbox: { x0: number; y0: number; x1: number; y1: number };
}

function collectWords(data: {
  blocks?: Array<{
    paragraphs: Array<{
      lines: Array<{
        words: OcrWord[];
      }>;
    }>;
  }> | null;
}): OcrWord[] {
  const words: OcrWord[] = [];
  for (const block of data.blocks ?? []) {
    for (const paragraph of block.paragraphs) {
      for (const line of paragraph.lines) {
        for (const word of line.words) {
          if (word.confidence > 30 && word.text.trim().length > 0) {
            words.push(word);
          }
        }
      }
    }
  }
  return words;
}

export async function runOcrFallback(
  pageBuffer: Buffer,
  roi: Bounds
): Promise<{ bounds: Bounds | null; confidence: number; text: string }> {
  const { width, height } = await getImageDimensions(pageBuffer);
  const safeRoi = clampBounds(roi, width, height);

  const roiBuffer = await sharp(pageBuffer)
    .extract({
      left: safeRoi.x,
      top: safeRoi.y,
      width: safeRoi.width,
      height: safeRoi.height,
    })
    .png()
    .toBuffer();

  const worker = await getWorker();
  const result = await worker.recognize(roiBuffer, {}, { blocks: true });
  const words = collectWords(result.data);

  if (words.length === 0) {
    return { bounds: null, confidence: 0, text: "" };
  }

  let minX = safeRoi.width;
  let minY = safeRoi.height;
  let maxX = 0;
  let maxY = 0;
  let totalConf = 0;

  for (const word of words) {
    const bbox = word.bbox;
    minX = Math.min(minX, bbox.x0);
    minY = Math.min(minY, bbox.y0);
    maxX = Math.max(maxX, bbox.x1);
    maxY = Math.max(maxY, bbox.y1);
    totalConf += word.confidence;
  }

  const pad = 16;
  const bounds = clampBounds(
    {
      x: safeRoi.x + Math.max(0, minX - pad),
      y: safeRoi.y + Math.max(0, minY - pad),
      width: maxX - minX + pad * 2,
      height: maxY - minY + pad * 2,
    },
    width,
    height
  );

  return {
    bounds,
    confidence: Math.min(1, totalConf / words.length / 100),
    text: words.map((w) => w.text).join(" "),
  };
}
