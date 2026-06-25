import { describe, expect, it } from "vitest";
import fs from "fs/promises";
import path from "path";
import { processDocument } from "@/lib/extraction/pipeline";

describe("processDocument", () => {
  it("extracts all regions from sample letter", async () => {
    const samplePath = path.join(process.cwd(), "samples", "sample-letter.pdf");
    const buffer = await fs.readFile(samplePath);
    const result = await processDocument(buffer, "sample-letter.pdf", "application/pdf");

    expect(result.pageCount).toBe(1);
    expect(result.regions.letterhead.status).toBe("found");
    expect(result.regions.footer.status).toBe("found");
    expect(result.regions.signature.status).toBe("found");
  });
});
