export interface ProposalDraftText {
  judul: string;
  kategori: string;
  alamatLokasi: string;
  volumeSatuan: string;
  dimensi: string;
  deskripsi: string;
  removedPhotoIds?: string[];
  updatedAt: number;
}

export interface ProposalDraftFiles {
  primaryPhoto: File | null;
  extraPhotos: File[];
}

export interface LoadedProposalDraft {
  text: ProposalDraftText | null;
  files: ProposalDraftFiles;
}

interface StoredPhotoRecord {
  name: string;
  type: string;
  lastModified: number;
  data: ArrayBuffer;
}

interface StoredPhotoBundle {
  primaryPhoto: StoredPhotoRecord | null;
  extraPhotos: StoredPhotoRecord[];
  updatedAt: number;
}

const DRAFT_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 hari
const DB_NAME = "emusrenbang_draft_cache_v1";
const STORE_NAME = "draft_photos";

export function getAjukanDraftKey(userId: string): string {
  return `emusrenbang_draft:ajukan:${userId || "guest"}`;
}

export function getRevisiDraftKey(userId: string, proposalId: string): string {
  return `emusrenbang_draft:revisi:${userId || "guest"}:${proposalId}`;
}

export function formatDraftClock(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(timestamp));
  } catch {
    return "";
  }
}

export function saveTextDraft(draftKey: string, text: ProposalDraftText): boolean {
  if (typeof window === "undefined") return false;
  const serialized = JSON.stringify(text);
  try {
    window.localStorage.setItem(draftKey, serialized);
    return true;
  } catch {
    try {
      window.sessionStorage.setItem(draftKey, serialized);
      return true;
    } catch {
      return false;
    }
  }
}

export function loadTextDraft(draftKey: string): ProposalDraftText | null {
  if (typeof window === "undefined") return null;

  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(draftKey);
  } catch {
    raw = null;
  }
  if (!raw) {
    try {
      raw = window.sessionStorage.getItem(draftKey);
    } catch {
      raw = null;
    }
  }

  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<ProposalDraftText>;
    if (!parsed || typeof parsed !== "object") return null;

    const updatedAt = typeof parsed.updatedAt === "number" ? parsed.updatedAt : 0;
    if (updatedAt > 0 && Date.now() - updatedAt > DRAFT_TTL_MS) {
      clearTextDraft(draftKey);
      return null;
    }

    return {
      judul: typeof parsed.judul === "string" ? parsed.judul : "",
      kategori: typeof parsed.kategori === "string" ? parsed.kategori : "",
      alamatLokasi:
        typeof parsed.alamatLokasi === "string" ? parsed.alamatLokasi : "",
      volumeSatuan:
        typeof parsed.volumeSatuan === "string" ? parsed.volumeSatuan : "",
      dimensi: typeof parsed.dimensi === "string" ? parsed.dimensi : "",
      deskripsi: typeof parsed.deskripsi === "string" ? parsed.deskripsi : "",
      removedPhotoIds: Array.isArray(parsed.removedPhotoIds)
        ? parsed.removedPhotoIds.filter((id): id is string => typeof id === "string")
        : undefined,
      updatedAt: updatedAt || Date.now(),
    };
  } catch {
    clearTextDraft(draftKey);
    return null;
  }
}

function clearTextDraft(draftKey: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(draftKey);
  } catch {
    // Ignore storage removal errors
  }
  try {
    window.sessionStorage.removeItem(draftKey);
  } catch {
    // Ignore storage removal errors
  }
}

function openDraftDb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function fileToRecord(file: File): Promise<StoredPhotoRecord> {
  const data = await file.arrayBuffer();
  return {
    name: file.name,
    type: file.type || "image/jpeg",
    lastModified: file.lastModified || Date.now(),
    data,
  };
}

function recordToFile(record: StoredPhotoRecord | null | undefined): File | null {
  if (!record || !record.data) return null;
  try {
    return new File([record.data], record.name, {
      type: record.type || "image/jpeg",
      lastModified: record.lastModified || Date.now(),
    });
  } catch {
    return null;
  }
}

export async function savePhotoFilesDraft(
  draftKey: string,
  files: ProposalDraftFiles
): Promise<void> {
  if (!files.primaryPhoto && files.extraPhotos.length === 0) {
    await deletePhotoFilesDraft(draftKey);
    return;
  }

  // Serialisasikan ke ArrayBuffer terlebih dulu sebelum membuka transaksi IndexedDB
  // agar transaksi IDB tidak otomatis menutup saat await async.
  let payload: StoredPhotoBundle;
  try {
    const [primaryRecord, extraRecords] = await Promise.all([
      files.primaryPhoto ? fileToRecord(files.primaryPhoto) : Promise.resolve(null),
      Promise.all(files.extraPhotos.map((file) => fileToRecord(file))),
    ]);
    payload = {
      primaryPhoto: primaryRecord,
      extraPhotos: extraRecords,
      updatedAt: Date.now(),
    };
  } catch {
    return;
  }

  const db = await openDraftDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(payload, draftKey);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
      tx.onabort = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

async function loadPhotoFilesDraft(draftKey: string): Promise<ProposalDraftFiles> {
  const empty: ProposalDraftFiles = { primaryPhoto: null, extraPhotos: [] };
  const db = await openDraftDb();
  if (!db) return empty;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get(draftKey);
      req.onsuccess = () => {
        const result = req.result as StoredPhotoBundle | undefined;
        db.close();
        if (!result) {
          resolve(empty);
          return;
        }
        if (result.updatedAt && Date.now() - result.updatedAt > DRAFT_TTL_MS) {
          void deletePhotoFilesDraft(draftKey);
          resolve(empty);
          return;
        }

        const primaryPhoto = recordToFile(result.primaryPhoto);
        const extraPhotos = Array.isArray(result.extraPhotos)
          ? result.extraPhotos
              .map((rec) => recordToFile(rec))
              .filter((f): f is File => f !== null)
          : [];

        resolve({ primaryPhoto, extraPhotos });
      };
      req.onerror = () => {
        db.close();
        resolve(empty);
      };
    } catch {
      db.close();
      resolve(empty);
    }
  });
}

async function deletePhotoFilesDraft(draftKey: string): Promise<void> {
  const db = await openDraftDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(draftKey);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
      tx.onabort = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function loadProposalDraft(
  draftKey: string
): Promise<LoadedProposalDraft> {
  const text = loadTextDraft(draftKey);
  const files = await loadPhotoFilesDraft(draftKey);
  return { text, files };
}

export async function clearProposalDraft(draftKey: string): Promise<void> {
  clearTextDraft(draftKey);
  await deletePhotoFilesDraft(draftKey);
}
