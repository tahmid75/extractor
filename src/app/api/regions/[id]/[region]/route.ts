import { NextRequest, NextResponse } from "next/server";
import { getRegionExport } from "@/lib/extraction/pipeline";
import type { RegionName } from "@/lib/extraction/types";
import { getDocument } from "@/lib/storage";

const VALID_REGIONS: RegionName[] = ["letterhead", "footer", "signature"];

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; region: string }> }
) {
  const { id, region } = await params;

  if (!VALID_REGIONS.includes(region as RegionName)) {
    return NextResponse.json({ error: "Invalid region." }, { status: 400 });
  }

  const doc = await getDocument(id);
  if (!doc) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }

  const formatParam = request.nextUrl.searchParams.get("format") ?? "png";
  const format = formatParam === "jpeg" || formatParam === "jpg" ? "jpeg" : "png";
  const isDownload = request.nextUrl.searchParams.get("download") === "1";

  const regionData = doc.regions[region as RegionName];
  if (regionData.status === "not_detected") {
    return NextResponse.json(
      {
        error: "Region not detected.",
        message: regionData.message,
      },
      { status: 404 }
    );
  }

  const exported = await getRegionExport(id, region as RegionName, format);
  if (!exported) {
    return NextResponse.json({ error: "Region image unavailable." }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(exported.buffer), {
    headers: {
      "Content-Type": exported.mimeType,
      ...(isDownload
        ? {
            "Content-Disposition": `attachment; filename="${region}.${format === "jpeg" ? "jpg" : "png"}"`,
          }
        : {}),
      "Cache-Control": "no-store",
    },
  });
}
