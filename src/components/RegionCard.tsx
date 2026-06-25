"use client";

import type { RegionResult } from "@/lib/client-types";

interface RegionCardProps {
  title: string;
  region: RegionResult;
  onDownload: (format: "png" | "jpeg") => void;
  onAdjust?: () => void;
}

export function RegionCard({ title, region, onDownload, onAdjust }: RegionCardProps) {
  const found = region.status === "found";

  return (
    <div className="card region-card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h3>{title}</h3>
        <span className={`badge ${found ? "badge-found" : "badge-missing"}`}>
          {found ? "Detected" : "Not found"}
        </span>
      </div>

      {found ? (
        <img
          className="region-thumb"
          src={`${region.url}&t=${Date.now()}`}
          alt={`${title} preview`}
        />
      ) : (
        <div className="region-thumb" style={{ display: "grid", placeItems: "center", color: "var(--muted)" }}>
          {region.message ?? "Region could not be detected."}
        </div>
      )}

      {region.confidence !== undefined && found && (
        <p className="meta">Confidence: {Math.round(region.confidence * 100)}%</p>
      )}

      <div className="region-actions">
        <button type="button" className="btn btn-secondary" disabled={!found} onClick={() => onDownload("png")}>
          Download PNG
        </button>
        <button type="button" className="btn btn-secondary" disabled={!found} onClick={() => onDownload("jpeg")}>
          Download JPEG
        </button>
        {onAdjust && (
          <button type="button" className="btn btn-primary" onClick={onAdjust}>
            Adjust crop
          </button>
        )}
      </div>
    </div>
  );
}
