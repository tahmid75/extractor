"use client";

import type { ExtractResponse } from "@/lib/client-types";

interface BatchResultsProps {
  results: ExtractResponse[];
  errors: { filename: string; error: string }[];
}

export function BatchResults({ results, errors }: BatchResultsProps) {
  if (results.length === 0 && errors.length === 0) return null;

  return (
    <div className="card" style={{ marginTop: "1.5rem" }}>
      <h2 style={{ fontSize: "1.1rem", marginBottom: "0.5rem" }}>Batch results</h2>

      {results.length > 0 && (
        <table className="batch-table">
          <thead>
            <tr>
              <th>File</th>
              <th>Pages</th>
              <th>Letterhead</th>
              <th>Footer</th>
              <th>Signature</th>
              <th>ZIP</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r) => (
              <tr key={r.id}>
                <td>{r.filename}</td>
                <td>{r.pageCount}</td>
                <td>{r.regions.letterhead.status}</td>
                <td>{r.regions.footer.status}</td>
                <td>{r.regions.signature.status}</td>
                <td>
                  <a href={`/api/download/${r.id}/zip`} className="btn btn-secondary" style={{ padding: "0.3rem 0.6rem" }}>
                    Download
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {errors.length > 0 && (
        <div style={{ marginTop: "1rem" }}>
          {errors.map((e) => (
            <div key={e.filename} className="error-banner" style={{ marginTop: "0.5rem" }}>
              <strong>{e.filename}:</strong> {e.error}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
