import fs from "fs/promises";
import path from "path";
import type { RegionName, StoredDocument } from "@/lib/extraction/types";
import { DOCUMENT_TTL_MS } from "@/lib/constants";

const REGIONS: RegionName[] = ["letterhead", "footer", "signature"];

const globalForStorage = globalThis as typeof globalThis & {
  __ourfirmDocStore?: Map<string, StoredDocument>;
};

const memoryStore = globalForStorage.__ourfirmDocStore ?? new Map<string, StoredDocument>();
globalForStorage.__ourfirmDocStore = memoryStore;

function getUploadDir(): string {
  return path.join(process.cwd(), "uploads");
}

function getDocumentDir(documentId: string): string {
  return path.join(getUploadDir(), documentId);
}

export async function ensureUploadDir(): Promise<string> {
  const dir = getUploadDir();
  await fs.mkdir(dir, { recursive: true });
  return dir;
}

type PersistedMeta = Omit<StoredDocument, "pages" | "previewBuffer" | "regions"> & {
  regions: Record<
    RegionName,
    Omit<StoredDocument["regions"][RegionName], "imageBuffer">
  >;
};

async function persistDocument(doc: StoredDocument): Promise<void> {
  const dir = await ensureUploadDir().then(() => getDocumentDir(doc.id));
  await fs.mkdir(dir, { recursive: true });

  await fs.writeFile(path.join(dir, "preview.png"), doc.previewBuffer);

  await Promise.all(
    doc.pages.map((page, index) => fs.writeFile(path.join(dir, `page-${index}.png`), page))
  );

  const meta: PersistedMeta = {
    id: doc.id,
    filename: doc.filename,
    sourceType: doc.sourceType,
    pageCount: doc.pageCount,
    createdAt: doc.createdAt,
    regions: Object.fromEntries(
      REGIONS.map((name) => {
        const { imageBuffer: _imageBuffer, ...rest } = doc.regions[name];
        return [name, rest];
      })
    ) as PersistedMeta["regions"],
  };

  await fs.writeFile(path.join(dir, "meta.json"), JSON.stringify(meta));
}

async function loadDocumentFromDisk(id: string): Promise<StoredDocument | undefined> {
  const dir = getDocumentDir(id);
  try {
    const metaRaw = await fs.readFile(path.join(dir, "meta.json"), "utf-8");
    const meta = JSON.parse(metaRaw) as PersistedMeta;

    if (Date.now() - meta.createdAt > DOCUMENT_TTL_MS) {
      await fs.rm(dir, { recursive: true, force: true });
      return undefined;
    }

    const previewBuffer = await fs.readFile(path.join(dir, "preview.png"));
    const pages = await Promise.all(
      Array.from({ length: meta.pageCount }, (_, index) =>
        fs.readFile(path.join(dir, `page-${index}.png`))
      )
    );

    const regions = { ...meta.regions } as StoredDocument["regions"];
    for (const name of REGIONS) {
      if (regions[name].status === "found") {
        const imageBuffer = await readRegionImage(id, name);
        if (imageBuffer) {
          regions[name] = { ...regions[name], imageBuffer };
        }
      }
    }

    return {
      ...meta,
      previewBuffer,
      pages,
      regions,
    };
  } catch {
    return undefined;
  }
}

export async function saveDocument(doc: StoredDocument): Promise<void> {
  memoryStore.set(doc.id, doc);
  await persistDocument(doc);
}

export async function getDocument(id: string): Promise<StoredDocument | undefined> {
  const cached = memoryStore.get(id);
  if (cached) return cached;

  const loaded = await loadDocumentFromDisk(id);
  if (loaded) {
    memoryStore.set(id, loaded);
  }
  return loaded;
}

export async function persistRegionImage(
  documentId: string,
  region: string,
  buffer: Buffer
): Promise<string> {
  const regionDir = await ensureUploadDir().then(() => getDocumentDir(documentId));
  await fs.mkdir(regionDir, { recursive: true });
  const filePath = path.join(regionDir, `${region}.png`);
  await fs.writeFile(filePath, buffer);
  return filePath;
}

export async function readRegionImage(
  documentId: string,
  region: string
): Promise<Buffer | null> {
  const filePath = path.join(getDocumentDir(documentId), `${region}.png`);
  try {
    return await fs.readFile(filePath);
  } catch {
    return null;
  }
}

export function cleanupExpiredDocuments(): void {
  const now = Date.now();
  for (const [id, doc] of memoryStore.entries()) {
    if (now - doc.createdAt > DOCUMENT_TTL_MS) {
      memoryStore.delete(id);
    }
  }
}

setInterval(() => {
  void (async () => {
    const now = Date.now();
    cleanupExpiredDocuments();
    const dir = getUploadDir();
    try {
      const entries = await fs.readdir(dir, { withFileTypes: true });
      for (const entry of entries) {
        if (!entry.isDirectory()) continue;
        const metaPath = path.join(dir, entry.name, "meta.json");
        try {
          const meta = JSON.parse(await fs.readFile(metaPath, "utf-8")) as PersistedMeta;
          if (now - meta.createdAt > DOCUMENT_TTL_MS) {
            await fs.rm(path.join(dir, entry.name), { recursive: true, force: true });
          }
        } catch {
          // ignore invalid folders
        }
      }
    } catch {
      // uploads dir may not exist yet
    }
  })();
}, 15 * 60 * 1000);
