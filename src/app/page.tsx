"use client";

import { useCallback, useState } from "react";
import { BatchResults } from "@/components/BatchResults";
import { CropEditor } from "@/components/CropEditor";
import { RegionCard } from "@/components/RegionCard";
import { UploadZone } from "@/components/UploadZone";
import type { BatchExtractResponse, ExtractResponse, RegionName } from "@/lib/client-types";
import { parseApiJson } from "@/lib/api-client";

type Mode = "single" | "batch";

export default function HomePage() {
  const [mode, setMode] = useState<Mode>("single");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ExtractResponse | null>(null);
  const [batchResult, setBatchResult] = useState<BatchExtractResponse | null>(null);
  const [cropRegion, setCropRegion] = useState<RegionName | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const processSingle = useCallback(async (files: File[]) => {
    const file = files[0];
    setLoading(true);
    setError(null);
    setResult(null);
    setBatchResult(null);
    setCropRegion(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/extract", { method: "POST", body: formData });
      const data = await parseApiJson<ExtractResponse & { error?: string }>(res);
      if (!res.ok) throw new Error(data.error ?? "Upload failed.");
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  const processBatch = useCallback(async (files: File[]) => {
    setLoading(true);
    setError(null);
    setResult(null);
    setBatchResult(null);
    setCropRegion(null);

    try {
      const formData = new FormData();
      files.forEach((f) => formData.append("files", f));
      const res = await fetch("/api/extract/batch", { method: "POST", body: formData });
      const data = await parseApiJson<BatchExtractResponse & { error?: string }>(res);
      if (!res.ok) throw new Error(data.error ?? "Batch upload failed.");
      setBatchResult(data);
      if (data.results.length === 1) setResult(data.results[0]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  const handleFiles = mode === "single" ? processSingle : processBatch;

  function downloadRegion(region: RegionName, format: "png" | "jpeg") {
    if (!result) return;
    window.open(`/api/regions/${result.id}/${region}?format=${format}&download=1`, "_blank");
  }

  function handleCropApplied(updated: import("@/lib/client-types").RegionResult) {
    if (!result || !cropRegion) return;
    setResult({
      ...result,
      regions: {
        ...result.regions,
        [cropRegion]: updated,
      },
    });
    setCropRegion(null);
    setRefreshKey((k) => k + 1);
  }

  function getCropPageIndex(region: RegionName): number {
    if (!result) return 0;
    return result.regions[region].pageIndex ?? (region === "letterhead" ? 0 : result.pageCount - 1);
  }

  return (
    <main className="app-shell">
      <header className="header">
        <h1>Document Region Extractor</h1>
        <p>
          Upload a document to extract letterhead, footer, and signature regions as downloadable
          PNG or JPEG images.
        </p>
      </header>

      <div className="tabs">
        <button
          type="button"
          className={`tab ${mode === "single" ? "active" : ""}`}
          onClick={() => setMode("single")}
        >
          Single upload
        </button>
        <button
          type="button"
          className={`tab ${mode === "batch" ? "active" : ""}`}
          onClick={() => setMode("batch")}
        >
          Batch upload
        </button>
      </div>

      <UploadZone multiple={mode === "batch"} disabled={loading} onFilesSelected={handleFiles} />

      {loading && <div className="loading card" style={{ marginTop: "1rem" }}>Processing document…</div>}
      {error && <div className="error-banner">{error}</div>}

      {result && (
        <>
          <div className="grid-2">
            <div className="card">
              <h2 style={{ fontSize: "1.1rem" }}>Document preview</h2>
              <p className="meta">
                {result.filename} · {result.pageCount} page{result.pageCount !== 1 ? "s" : ""} ·{" "}
                {result.sourceType.toUpperCase()}
              </p>
              <div className="preview-wrap" style={{ marginTop: "0.75rem" }}>
                <img src={`${result.previewUrl}?t=${refreshKey}`} alt="Document preview" />
              </div>
              <div className="toolbar">
                <a href={`/api/download/${result.id}/zip`} className="btn btn-primary">
                  Download all regions (ZIP)
                </a>
              </div>
            </div>

            <div>
              <h2 style={{ fontSize: "1.1rem", marginBottom: "0.75rem" }}>Extracted regions</h2>
              <div className="region-grid" style={{ marginTop: 0, gridTemplateColumns: "1fr" }}>
                <RegionCard
                  title="Letterhead"
                  region={result.regions.letterhead}
                  onDownload={(fmt) => downloadRegion("letterhead", fmt)}
                  onAdjust={() => setCropRegion("letterhead")}
                />
                <RegionCard
                  title="Footer"
                  region={result.regions.footer}
                  onDownload={(fmt) => downloadRegion("footer", fmt)}
                  onAdjust={() => setCropRegion("footer")}
                />
                <RegionCard
                  title="Signature"
                  region={result.regions.signature}
                  onDownload={(fmt) => downloadRegion("signature", fmt)}
                  onAdjust={() => setCropRegion("signature")}
                />
              </div>
            </div>
          </div>

          {cropRegion && result.regions[cropRegion].bounds && (
            <CropEditor
              documentId={result.id}
              pageIndex={getCropPageIndex(cropRegion)}
              region={cropRegion}
              initialBounds={
                result.regions[cropRegion].bounds ??
                result.regions[cropRegion].defaultBounds!
              }
              onApplied={handleCropApplied}
              onCancel={() => setCropRegion(null)}
            />
          )}
        </>
      )}

      {batchResult && batchResult.results.length > 1 && (
        <BatchResults results={batchResult.results} errors={batchResult.errors} />
      )}
    </main>
  );
}
