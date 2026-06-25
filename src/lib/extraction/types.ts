export type RegionName = "letterhead" | "footer" | "signature";

export type RegionStatus = "found" | "not_detected" | "error";

export type ImageFormat = "png" | "jpeg";

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface RegionResult {
  status: RegionStatus;
  mimeType: "image/png" | "image/jpeg";
  url: string;
  bounds?: Bounds;
  defaultBounds?: Bounds;
  confidence?: number;
  message?: string;
  pageIndex?: number;
}

export interface ExtractResponse {
  id: string;
  filename: string;
  pageCount: number;
  previewUrl: string;
  sourceType: "pdf" | "docx" | "image";
  regions: Record<RegionName, RegionResult>;
}

export interface StoredDocument {
  id: string;
  filename: string;
  sourceType: "pdf" | "docx" | "image";
  pageCount: number;
  pages: Buffer[];
  previewBuffer: Buffer;
  regions: Record<
    RegionName,
    {
      status: RegionStatus;
      imageBuffer?: Buffer;
      bounds: Bounds;
      defaultBounds: Bounds;
      pageIndex: number;
      confidence?: number;
      message?: string;
    }
  >;
  createdAt: number;
}

export interface CropOverride {
  region: RegionName;
  bounds: Bounds;
  pageIndex?: number;
}
