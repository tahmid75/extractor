import fs from "fs";
import path from "path";

const src = path.join(process.cwd(), "node_modules", "tesseract.js", "dist", "worker.min.js");
const destDir = path.join(process.cwd(), "public", "tesseract");
const dest = path.join(destDir, "worker.min.js");

if (fs.existsSync(src)) {
  fs.mkdirSync(destDir, { recursive: true });
  fs.copyFileSync(src, dest);
  console.log("Copied Tesseract worker to public/tesseract/");
} else {
  console.warn("Tesseract worker not found — OCR may not work until npm install completes.");
}
