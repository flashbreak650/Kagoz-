const DB_NAME = 'kagoz.media';
const DB_VERSION = 1;
const STORE_NAME = 'files';

const memoryFallback = new Map<string, string>();

function openMediaDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveMediaData(id: string, dataUrl: string): Promise<void> {
  memoryFallback.set(id, dataUrl);
  const db = await openMediaDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put({ id, dataUrl });
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function loadMediaData(id: string): Promise<string | null> {
  const mem = memoryFallback.get(id);
  if (mem) return mem;
  const db = await openMediaDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => {
        const val = req.result?.dataUrl;
        if (typeof val === 'string') {
          memoryFallback.set(id, val);
          resolve(val);
        } else {
          resolve(null);
        }
        db.close();
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function loadManyMediaData(
  ids: string[]
): Promise<Record<string, string>> {
  const entries = await Promise.all(
    ids.map(async (id) => [id, await loadMediaData(id)] as const)
  );
  const out: Record<string, string> = {};
  for (const [id, val] of entries) {
    if (val) out[id] = val;
  }
  return out;
}

export async function loadAllMediaData(): Promise<Record<string, string>> {
  const db = await openMediaDb();
  if (!db) {
    return Object.fromEntries(memoryFallback.entries());
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        const out: Record<string, string> = {};
        const rows = Array.isArray(req.result) ? req.result : [];
        for (const row of rows) {
          if (row && typeof row.id === 'string' && typeof row.dataUrl === 'string') {
            out[row.id] = row.dataUrl;
            memoryFallback.set(row.id, row.dataUrl);
          }
        }
        db.close();
        resolve(out);
      };
      req.onerror = () => {
        db.close();
        resolve(Object.fromEntries(memoryFallback.entries()));
      };
    } catch {
      db.close();
      resolve(Object.fromEntries(memoryFallback.entries()));
    }
  });
}

export async function deleteMediaData(id: string): Promise<void> {
  memoryFallback.delete(id);
  const db = await openMediaDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function clearAllMediaData(): Promise<void> {
  memoryFallback.clear();
  const db = await openMediaDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read blob'));
    reader.readAsDataURL(blob);
  });
}

export async function compressImageData(
  source: Blob | string,
  maxWidth = 1400,
  quality = 0.82
): Promise<string> {
  const dataUrl =
    typeof source === 'string' ? source : await blobToDataUrl(source);

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const ratio = img.width > maxWidth ? maxWidth / img.width : 1;
      const w = Math.max(1, Math.round(img.width * ratio));
      const h = Math.max(1, Math.round(img.height * ratio));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}
