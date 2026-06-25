export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import {
  MAX_FILE_SIZE_BYTES,
  SUPPORTED_EXTENSIONS,
  SUPPORTED_MIME_TYPES,
} from "@/lib/constants";
import { processDocument } from "@/lib/extraction/pipeline";

function isSupportedFile(file: File): boolean {
  const lower = file.name.toLowerCase();
  const extOk = SUPPORTED_EXTENSIONS.some((ext) => lower.endsWith(ext));
  const mimeOk = SUPPORTED_MIME_TYPES.includes(
    file.type as (typeof SUPPORTED_MIME_TYPES)[number]
  );
  return extOk || mimeOk || file.type === "application/octet-stream";
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: "File exceeds the 50 MB size limit." },
        { status: 400 }
      );
    }

    if (!isSupportedFile(file)) {
      return NextResponse.json(
        {
          error:
            "Unsupported file type. Please upload PDF, DOCX, PNG, JPEG, or WebP.",
        },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await processDocument(buffer, file.name, file.type || "");

    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to process document.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
