export type { ExtractResponse, RegionName, RegionResult, Bounds } from "@/lib/extraction/types";

export interface BatchExtractResponse {
  results: import("@/lib/extraction/types").ExtractResponse[];
  errors: { filename: string; error: string }[];
}
