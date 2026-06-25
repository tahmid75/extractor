import fs from "fs/promises";
import path from "path";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";

async function main() {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const page = pdf.addPage([612, 792]);
  const { width, height } = page.getSize();

  page.drawText("OURFIRM AI", {
    x: 50,
    y: height - 60,
    size: 22,
    font: bold,
    color: rgb(0.1, 0.2, 0.5),
  });
  page.drawText("260 Madison Avenue, 22nd Floor · New York, NY 10016", {
    x: 50,
    y: height - 85,
    size: 10,
    font,
    color: rgb(0.3, 0.3, 0.3),
  });
  page.drawLine({
    start: { x: 50, y: height - 95 },
    end: { x: width - 50, y: height - 95 },
    thickness: 1,
    color: rgb(0.7, 0.7, 0.7),
  });

  page.drawText("Sample Business Letter", {
    x: 50,
    y: height - 140,
    size: 14,
    font: bold,
  });

  const body = [
    "Dear Client,",
    "",
    "This sample document demonstrates letterhead, footer, and signature extraction.",
    "The letterhead appears at the top of page 1. The footer sits at the bottom.",
    "A handwritten-style signature block is placed in the lower-right of this page.",
    "",
    "Regards,",
  ];

  let y = height - 180;
  for (const line of body) {
    page.drawText(line, { x: 50, y, size: 11, font });
    y -= 18;
  }

  page.drawText("Jane Smith", {
    x: width - 220,
    y: 120,
    size: 16,
    font: bold,
    color: rgb(0.05, 0.05, 0.35),
  });
  page.drawText("Authorized Signatory", {
    x: width - 220,
    y: 100,
    size: 9,
    font,
    color: rgb(0.4, 0.4, 0.4),
  });

  page.drawLine({
    start: { x: 50, y: 55 },
    end: { x: width - 50, y: 55 },
    thickness: 0.5,
    color: rgb(0.8, 0.8, 0.8),
  });
  page.drawText("Confidential · Page 1 of 1 · www.ourfirm.ai · +1 (929) 717-6598", {
    x: 50,
    y: 35,
    size: 8,
    font,
    color: rgb(0.45, 0.45, 0.45),
  });

  const bytes = await pdf.save();
  const outDir = path.join(process.cwd(), "samples");
  await fs.mkdir(outDir, { recursive: true });
  const outPath = path.join(outDir, "sample-letter.pdf");
  await fs.writeFile(outPath, bytes);
  console.log(`Created ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
