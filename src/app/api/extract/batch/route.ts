export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { MAX_FILE_SIZE_BYTES, SUPPORTED_EXTENSIONS } from "@/lib/constants";
import { processDocument } from "@/lib/extraction/pipeline";
import type { ExtractResponse } from "@/lib/extraction/types";

function isSupportedFile(file: File): boolean {
  const lower = file.name.toLowerCase();
  return SUPPORTED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const files = formData.getAll("files").filter((f): f is File => f instanceof File);

    if (files.length === 0) {
      return NextResponse.json({ error: "No files uploaded." }, { status: 400 });
    }

    const results: ExtractResponse[] = [];
    const errors: { filename: string; error: string }[] = [];

    for (const file of files) {
      if (file.size > MAX_FILE_SIZE_BYTES) {
        errors.push({ filename: file.name, error: "File exceeds 50 MB limit." });
        continue;
      }
      if (!isSupportedFile(file)) {
        errors.push({ filename: file.name, error: "Unsupported file type." });
        continue;
      }

      try {
        const buffer = Buffer.from(await file.arrayBuffer());
        const result = await processDocument(buffer, file.name, file.type || "");
        results.push(result);
      } catch (error) {
        errors.push({
          filename: file.name,
          error: error instanceof Error ? error.message : "Processing failed.",
        });
      }
    }

    return NextResponse.json({ results, errors });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Batch processing failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
