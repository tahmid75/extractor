import archiver from "archiver";
import { PassThrough } from "stream";
import { NextRequest, NextResponse } from "next/server";
import { getRegionExport } from "@/lib/extraction/pipeline";
import type { RegionName } from "@/lib/extraction/types";
import { getDocument } from "@/lib/storage";

const REGIONS: RegionName[] = ["letterhead", "footer", "signature"];

async function buildZipBuffer(id: string, filename: string): Promise<Buffer> {
  const doc = await getDocument(id);
  if (!doc) {
    throw new Error("Document not found.");
  }

  const archive = archiver("zip", { zlib: { level: 9 } });
  const passThrough = new PassThrough();
  const chunks: Buffer[] = [];

  passThrough.on("data", (chunk: Buffer) => chunks.push(chunk));

  const done = new Promise<Buffer>((resolve, reject) => {
    passThrough.on("end", () => resolve(Buffer.concat(chunks)));
    passThrough.on("error", reject);
    archive.on("error", reject);
  });

  archive.pipe(passThrough);

  let added = 0;
  for (const region of REGIONS) {
    const exported = await getRegionExport(id, region, "png");
    if (exported) {
      archive.append(exported.buffer, { name: `${region}.png` });
      added++;
    }
  }

  if (added === 0) {
    throw new Error("No regions available for download.");
  }

  await archive.finalize();
  return done;
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const doc = await getDocument(id);

  if (!doc) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }

  try {
    const zipBuffer = await buildZipBuffer(id, doc.filename);
    const baseName = doc.filename.replace(/\.[^.]+$/, "");

    return new NextResponse(new Uint8Array(zipBuffer), {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${baseName}-regions.zip"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "ZIP creation failed.";
    return NextResponse.json({ error: message }, { status: 404 });
  }
}
