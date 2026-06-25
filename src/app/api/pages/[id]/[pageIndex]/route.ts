import { NextRequest, NextResponse } from "next/server";
import { getDocument } from "@/lib/storage";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; pageIndex: string }> }
) {
  const { id, pageIndex: pageIndexStr } = await params;
  const pageIndex = parseInt(pageIndexStr, 10);

  const doc = await getDocument(id);
  if (!doc) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }

  if (Number.isNaN(pageIndex) || pageIndex < 0 || pageIndex >= doc.pageCount) {
    return NextResponse.json({ error: "Invalid page index." }, { status: 400 });
  }

  const page = doc.pages[pageIndex];
  return new NextResponse(new Uint8Array(page), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "no-store",
    },
  });
}
