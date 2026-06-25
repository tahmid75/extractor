"use client";

import { useEffect, useState } from "react";
import { Rnd } from "react-rnd";
import type { Bounds, RegionName } from "@/lib/client-types";

interface CropEditorProps {
  documentId: string;
  pageIndex: number;
  region: RegionName;
  initialBounds: Bounds;
  onApplied: (updated: import("@/lib/client-types").RegionResult) => void;
  onCancel: () => void;
}

export function CropEditor({
  documentId,
  pageIndex,
  region,
  initialBounds,
  onApplied,
  onCancel,
}: CropEditorProps) {
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [displayScale, setDisplayScale] = useState(1);
  const [bounds, setBounds] = useState(initialBounds);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pageUrl = `/api/pages/${documentId}/${pageIndex}`;

  useEffect(() => {
    setBounds(initialBounds);
  }, [initialBounds]);

  async function applyCrop() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/crop/${documentId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ region, bounds, pageIndex }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Failed to apply crop.");
      }
      const updated = await res.json();
      onApplied(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Crop failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="card" style={{ marginTop: "1rem" }}>
      <h3 style={{ marginBottom: "0.75rem" }}>Adjust {region} crop</h3>
      <p className="meta">Drag and resize the highlighted region, then apply.</p>

      <div className="preview-wrap" style={{ position: "relative" }}>
        <img
          src={pageUrl}
          alt="Crop source page"
          onLoad={(e) => {
            const img = e.currentTarget;
            const natural = { width: img.naturalWidth, height: img.naturalHeight };
            setImageSize(natural);
            setDisplayScale(img.clientWidth / natural.width);
          }}
          style={{ width: "100%", display: "block" }}
        />
        {imageSize.width > 0 && (
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
              pointerEvents: "none",
            }}
          >
            <Rnd
              className="crop-overlay"
              style={{ pointerEvents: "auto" }}
              size={{
                width: bounds.width * displayScale,
                height: bounds.height * displayScale,
              }}
              position={{
                x: bounds.x * displayScale,
                y: bounds.y * displayScale,
              }}
              bounds="parent"
              onDragStop={(_e, d) => {
                setBounds((prev) => ({
                  ...prev,
                  x: Math.round(d.x / displayScale),
                  y: Math.round(d.y / displayScale),
                }));
              }}
              onResizeStop={(_e, _dir, ref, _delta, position) => {
                setBounds({
                  x: Math.round(position.x / displayScale),
                  y: Math.round(position.y / displayScale),
                  width: Math.round(parseFloat(ref.style.width) / displayScale),
                  height: Math.round(parseFloat(ref.style.height) / displayScale),
                });
              }}
            />
          </div>
        )}
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="toolbar">
        <button type="button" className="btn btn-primary" disabled={saving} onClick={applyCrop}>
          {saving ? "Applying…" : "Apply crop"}
        </button>
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}
