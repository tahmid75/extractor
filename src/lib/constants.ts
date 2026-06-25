export const LETTERHEAD_HEIGHT_RATIO = 0.22;
export const FOOTER_HEIGHT_RATIO = 0.12;
export const SIGNATURE_ROI = {
  bottomRatio: 0.35,
  rightRatio: 0.55,
};
export const MIN_INK_RATIO = 0.008;
export const MIN_CLUSTER_PIXELS = 120;
export const PDF_RENDER_SCALE = 2;
export const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024;
export const DOCUMENT_TTL_MS = 60 * 60 * 1000;

export const SUPPORTED_MIME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
] as const;

export const SUPPORTED_EXTENSIONS = [".pdf", ".docx", ".png", ".jpg", ".jpeg", ".webp"] as const;
