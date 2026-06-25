export async function parseApiJson<T>(res: Response): Promise<T> {
  const contentType = res.headers.get("content-type") ?? "";
  const text = await res.text();

  if (contentType.includes("application/json")) {
    try {
      return JSON.parse(text) as T;
    } catch {
      throw new Error("Server returned invalid JSON.");
    }
  }

  if (text.startsWith("Server action not found")) {
    throw new Error(
      "Upload API is unavailable. Restart the dev server: stop all npm run dev processes, delete .next, then run npm run dev again."
    );
  }

  if (text.startsWith("<!DOCTYPE") || text.startsWith("<html")) {
    throw new Error(
      "Server error while processing upload. Try restarting the dev server (npm run dev:clean)."
    );
  }

  const snippet = text.trim().slice(0, 160);
  throw new Error(snippet || `Upload failed (${res.status}).`);
}
