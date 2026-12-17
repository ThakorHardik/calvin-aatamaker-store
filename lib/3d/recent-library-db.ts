export const RETENTION_MS = 72 * 60 * 60 * 1000; // 72 hours
const DB_NAME = "calvin_studio_recent_library";
const DB_VERSION = 1;
const PHOTO_STORE = "recent_photos";
const TEXT_STORE = "recent_texts";
const MAX_RECENT_PHOTOS = 20;
const MAX_RECENT_TEXTS = 25;

export interface RecentPhotoRecord {
  id: string;
  name: string;
  mimeType: string;
  fileSizeBytes: number;
  blob: Blob;
  createdAt: number;
  lastUsedAt: number;
  expiresAt: number;
}

export interface RecentTextRecord {
  id: string;
  text: string;
  fontFamily: string;
  fontSizePt: number;
  fontWeight: "normal" | "bold";
  fillColorHex: string;
  textAlign: "left" | "center" | "right";
  createdAt: number;
  lastUsedAt: number;
  expiresAt: number;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not available"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(PHOTO_STORE)) {
        db.createObjectStore(PHOTO_STORE, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(TEXT_STORE)) {
        db.createObjectStore(TEXT_STORE, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Failed to open IndexedDB"));
  });
}

async function getAllFromStore<T>(storeName: string): Promise<T[]> {
  try {
    const db = await openDb();
    return await new Promise<T[]>((resolve, reject) => {
      const tx = db.transaction(storeName, "readonly");
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as T[]) || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

async function deleteFromStore(storeName: string, id: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      tx.objectStore(storeName).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore storage errors
  }
}

async function clearStore(storeName: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      tx.objectStore(storeName).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore storage errors
  }
}

async function putInStore<T>(storeName: string, record: T): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    tx.objectStore(storeName).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function listRecentPhotos(): Promise<RecentPhotoRecord[]> {
  const now = Date.now();
  const all = await getAllFromStore<RecentPhotoRecord>(PHOTO_STORE);
  const valid: RecentPhotoRecord[] = [];
  for (const item of all) {
    if (!item?.id || !item?.blob || item.expiresAt <= now) {
      if (item?.id) await deleteFromStore(PHOTO_STORE, item.id);
    } else {
      valid.push(item);
    }
  }
  return valid.sort((a, b) => b.lastUsedAt - a.lastUsedAt);
}

export async function saveRecentPhoto(file: File): Promise<void> {
  try {
    const now = Date.now();
    const existing = await listRecentPhotos();
    const dup = existing.find(
      (p) => p.name === file.name && p.fileSizeBytes === file.size && p.mimeType === file.type,
    );
    const record: RecentPhotoRecord = {
      id: dup?.id ?? `rp-${now}-${Math.random().toString(36).slice(2, 7)}`,
      name: file.name,
      mimeType: file.type,
      fileSizeBytes: file.size,
      blob: file,
      createdAt: dup?.createdAt ?? now,
      lastUsedAt: now,
      expiresAt: now + RETENTION_MS,
    };
    await putInStore(PHOTO_STORE, record);

    const updated = await listRecentPhotos();
    if (updated.length > MAX_RECENT_PHOTOS) {
      for (const extra of updated.slice(MAX_RECENT_PHOTOS)) {
        await deleteFromStore(PHOTO_STORE, extra.id);
      }
    }
  } catch {
    // Gracefully ignore quota or IndexedDB errors
  }
}

export async function deleteRecentPhoto(id: string): Promise<void> {
  await deleteFromStore(PHOTO_STORE, id);
}

export async function clearRecentPhotos(): Promise<void> {
  await clearStore(PHOTO_STORE);
}

export async function listRecentTexts(): Promise<RecentTextRecord[]> {
  const now = Date.now();
  const all = await getAllFromStore<RecentTextRecord>(TEXT_STORE);
  const valid: RecentTextRecord[] = [];
  for (const item of all) {
    if (!item?.id || !item?.text?.trim() || item.expiresAt <= now) {
      if (item?.id) await deleteFromStore(TEXT_STORE, item.id);
    } else {
      valid.push(item);
    }
  }
  return valid.sort((a, b) => b.lastUsedAt - a.lastUsedAt);
}

export async function saveRecentText(input: {
  text: string;
  fontFamily?: string;
  fontSizePt?: number;
  fontWeight?: "normal" | "bold";
  fillColorHex: string;
  textAlign?: "left" | "center" | "right";
}): Promise<void> {
  const trimmed = input.text.trim();
  if (!trimmed) return;
  try {
    const now = Date.now();
    const existing = await listRecentTexts();
    const dup = existing.find(
      (t) =>
        t.text === trimmed &&
        t.fillColorHex.toLowerCase() === input.fillColorHex.toLowerCase() &&
        t.fontFamily === (input.fontFamily ?? "Playfair Display"),
    );
    const record: RecentTextRecord = {
      id: dup?.id ?? `rt-${now}-${Math.random().toString(36).slice(2, 7)}`,
      text: trimmed,
      fontFamily: input.fontFamily ?? "Playfair Display",
      fontSizePt: input.fontSizePt ?? 32,
      fontWeight: input.fontWeight ?? "bold",
      fillColorHex: input.fillColorHex,
      textAlign: input.textAlign ?? "center",
      createdAt: dup?.createdAt ?? now,
      lastUsedAt: now,
      expiresAt: now + RETENTION_MS,
    };
    await putInStore(TEXT_STORE, record);

    const updated = await listRecentTexts();
    if (updated.length > MAX_RECENT_TEXTS) {
      for (const extra of updated.slice(MAX_RECENT_TEXTS)) {
        await deleteFromStore(TEXT_STORE, extra.id);
      }
    }
  } catch {
    // Gracefully ignore quota or IndexedDB errors
  }
}

export async function deleteRecentText(id: string): Promise<void> {
  await deleteFromStore(TEXT_STORE, id);
}

export async function clearRecentTexts(): Promise<void> {
  await clearStore(TEXT_STORE);
}
