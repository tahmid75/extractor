# OurFirm Document Region Extractor

A full-stack TypeScript web application that accepts document uploads and extracts **letterhead**, **footer**, and **signature** regions as downloadable PNG or JPEG images.

Built as the OurFirm AI Full Stack Engineer technical assessment.

## Quick start

### Local development

```bash
npm install
npm run generate:sample   # creates samples/sample-letter.pdf
npm run dev               # http://localhost:3000
```

Try the included sample: upload `samples/sample-letter.pdf`.

### Docker (includes LibreOffice for DOCX)

```bash
docker compose up --build
```

Open http://localhost:3000

## Features

| Feature | Status |
|---------|--------|
| PDF upload & preview | ✅ |
| Letterhead / footer / signature extraction | ✅ |
| PNG & JPEG download per region | ✅ |
| DOCX support (LibreOffice conversion) | ✅ |
| Image upload (PNG, JPEG, WebP) | ✅ |
| OCR fallback for scanned PDFs (Tesseract.js) | ✅ |
| Adjustable crop regions in UI | ✅ |
| Batch upload + ZIP download | ✅ |
| Unit tests (Vitest) + E2E tests (Playwright) | ✅ |
| Docker setup | ✅ |

## Architecture

```
Browser (Next.js React UI)
    │
    ▼
Next.js API Routes (/api/extract, /api/crop, …)
    │
    ▼
Document normalizer ──► PDF / DOCX / Image → page images (PNG buffers)
    │
    ▼
Extraction pipeline
    ├── Letterhead: top 22% of page 1
    ├── Footer: bottom 12% of last page
    └── Signature: ink-bbox in bottom-right ROI + OCR fallback
    │
    ▼
sharp (crop, export) + in-memory store + disk cache for regions
```

### Stack choices

- **Next.js 15** — Single repo with React UI and API routes; one `npm run dev` command.
- **sharp** — Fast, reliable image crop/export in Node.js.
- **pdf-to-img** — Pure-JS PDF rasterization (no Poppler required locally).
- **libreoffice-convert** — DOCX → PDF when LibreOffice is installed (Docker includes it).
- **tesseract.js** — OCR fallback when ink heuristics fail on scanned pages.
- **react-rnd** — Drag/resize crop overlays for manual adjustment.
- **archiver** — ZIP download of all detected regions.

## Extraction assumptions

Documented heuristics (not ML-based):

1. **Letterhead** — Top **22%** of the first page. Marked *not detected* if ink coverage is below 0.8%.
2. **Footer** — Bottom **12%** of the **last page**.
3. **Signature** — Search the bottom-right region (bottom 35%, right 55%) for ink clusters. If none found and the page looks scanned, run OCR to locate text/ink bounds.

These are reasonable defaults for business letters; they will miss signatures placed elsewhere.

## API

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/extract` | Upload single file |
| POST | `/api/extract/batch` | Upload multiple files |
| GET | `/api/preview/:id` | First-page preview image |
| GET | `/api/pages/:id/:pageIndex` | Specific page image (for crop editor) |
| GET | `/api/regions/:id/:region?format=png\|jpeg` | Download extracted region |
| POST | `/api/crop/:id` | Apply custom crop bounds |
| GET | `/api/download/:id/zip` | ZIP of all detected regions |

## Testing

```bash
npm run generate:sample
npm test              # unit tests
npm run test:e2e      # Playwright (starts dev server automatically)
```

## Known limitations

- Signature detection is heuristic — centered or mid-page signatures may be missed.
- DOCX conversion requires LibreOffice (available in Docker; optional locally).
- Documents are stored in memory with a 1-hour TTL (not persistent across restarts).
- OCR adds latency on first use while Tesseract initializes.
- Multi-page footers only use the last page (documented trade-off).

## If I had more time

- Train or integrate a lightweight signature-detection model.
- Persist jobs in Redis/S3 for production scale.
- Per-page footer extraction with deduplication.
- PDF.js in-browser preview for vector PDFs.
- Auth, rate limiting, and virus scanning on uploads.

## License

MIT — assessment submission.
