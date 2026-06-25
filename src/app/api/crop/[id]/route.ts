import { NextRequest, NextResponse } from "next/server";
import { applyCropOverride } from "@/lib/extraction/pipeline";
import type { CropOverride, RegionName } from "@/lib/extraction/types";
import { getDocument } from "@/lib/storage";

const VALID_REGIONS: RegionName[] = ["letterhead", "footer", "signature"];

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const doc = await getDocument(id);
  if (!doc) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }

  let body: CropOverride;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!VALID_REGIONS.includes(body.region)) {
    return NextResponse.json({ error: "Invalid region." }, { status: 400 });
  }

  if (
    !body.bounds ||
    typeof body.bounds.x !== "number" ||
    typeof body.bounds.y !== "number" ||
    typeof body.bounds.width !== "number" ||
    typeof body.bounds.height !== "number"
  ) {
    return NextResponse.json({ error: "Invalid bounds." }, { status: 400 });
  }

  try {
    const result = await applyCropOverride(id, body);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Crop failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
