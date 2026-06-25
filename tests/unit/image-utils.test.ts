import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { clampBounds, ratioBounds } from "@/lib/extraction/image-utils";

describe("clampBounds", () => {
  it("keeps bounds inside image dimensions", () => {
    const result = clampBounds({ x: -10, y: 5, width: 500, height: 900 }, 400, 800);
    expect(result.x).toBe(0);
    expect(result.y).toBe(5);
    expect(result.width).toBeLessThanOrEqual(400);
    expect(result.y + result.height).toBeLessThanOrEqual(800);
  });
});

describe("ratioBounds", () => {
  it("computes top band for letterhead", () => {
    const bounds = ratioBounds(1000, 2000, 0, 0, 1, 0.22);
    expect(bounds.x).toBe(0);
    expect(bounds.y).toBe(0);
    expect(bounds.width).toBe(1000);
    expect(bounds.height).toBe(440);
  });
});

describe("ink detection helpers", () => {
  it("detects non-empty region with content", async () => {
    const white = await sharp({
      create: { width: 200, height: 100, channels: 3, background: { r: 255, g: 255, b: 255 } },
    })
      .png()
      .toBuffer();

    const black = await sharp({
      create: { width: 40, height: 20, channels: 3, background: { r: 0, g: 0, b: 0 } },
    })
      .png()
      .toBuffer();

    const buffer = await sharp(white)
      .composite([{ input: black, top: 40, left: 80 }])
      .png()
      .toBuffer();

    const { computeInkRatio, detectInkBounds } = await import("@/lib/extraction/image-utils");
    const ratio = await computeInkRatio(buffer);
    expect(ratio).toBeGreaterThan(0);

    const { bounds } = await detectInkBounds(buffer, { x: 0, y: 0, width: 200, height: 100 }, 1);
    expect(bounds).not.toBeNull();
  });
});
