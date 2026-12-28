import { CarouselProject, MediaAsset } from '../types/scene';

const DB_NAME = 'scrapdeck-studio-db';
const DB_VERSION = 1;
const STORE_MEDIA = 'media';
const STORE_PROJECT = 'project';

interface StoredMediaRecord {
  id: string;
  name: string;
  blob: Blob;
  width: number;
  height: number;
  aspectRatio: number;
  lastModified: number;
  takenAt?: number;
  visualHash?: string;
  sharpnessScore?: number;
  dominantHue: number;
  dominantSat: number;
  dominantLight: number;
  dominantHex: string;
  isCutout?: boolean;
  sourceMediaId?: string;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_MEDIA)) {
        db.createObjectStore(STORE_MEDIA, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_PROJECT)) {
        db.createObjectStore(STORE_PROJECT, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB gagal dibuka'));
  });
}

export async function saveMediaRecord(asset: MediaAsset, blob: Blob): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MEDIA, 'readwrite');
    const store = tx.objectStore(STORE_MEDIA);
    const record: StoredMediaRecord = {
      id: asset.id,
      name: asset.name,
      blob,
      width: asset.width,
      height: asset.height,
      aspectRatio: asset.aspectRatio,
      lastModified: asset.lastModified,
      takenAt: asset.takenAt,
      visualHash: asset.visualHash,
      sharpnessScore: asset.sharpnessScore,
      dominantHue: asset.dominantHue,
      dominantSat: asset.dominantSat,
      dominantLight: asset.dominantLight,
      dominantHex: asset.dominantHex,
      isCutout: asset.isCutout,
      sourceMediaId: asset.sourceMediaId,
    };
    store.put(record);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function deleteMediaRecord(id: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MEDIA, 'readwrite');
    tx.objectStore(STORE_MEDIA).delete(id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function loadAllUserMedia(): Promise<{ assets: MediaAsset[]; blobs: Map<string, Blob> }> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MEDIA, 'readonly');
    const req = tx.objectStore(STORE_MEDIA).getAll();
    req.onsuccess = () => {
      const records = (req.result as StoredMediaRecord[]) || [];
      const assets: MediaAsset[] = [];
      const blobs = new Map<string, Blob>();
      for (const rec of records) {
        const url = URL.createObjectURL(rec.blob);
        blobs.set(rec.id, rec.blob);
        assets.push({
          id: rec.id,
          name: rec.name,
          url,
          width: rec.width,
          height: rec.height,
          aspectRatio: rec.aspectRatio,
          lastModified: rec.lastModified,
          takenAt: rec.takenAt,
          visualHash: rec.visualHash,
          sharpnessScore: rec.sharpnessScore,
          dominantHue: rec.dominantHue,
          dominantSat: rec.dominantSat,
          dominantLight: rec.dominantLight,
          dominantHex: rec.dominantHex,
          isDemo: false,
          isCutout: rec.isCutout,
          sourceMediaId: rec.sourceMediaId,
        });
      }
      db.close();
      resolve({ assets, blobs });
    };
    req.onerror = () => {
      db.close();
      reject(req.error);
    };
  });
}

const SYNC_DRAFT_STORAGE_KEY = 'scrapdeck-active-draft-sync-v1';

/** Synchronous instant localStorage mirror of the lightweight project metadata (immune to Ctrl+R mid-debounce!) */
export function saveProjectSyncMirror(project: CarouselProject): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(SYNC_DRAFT_STORAGE_KEY, JSON.stringify(project));
  } catch {
    // Ignore storage quota or private-mode restrictions; IndexedDB handles full persistence
  }
}

export function loadProjectSyncMirror(): CarouselProject | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(SYNC_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CarouselProject;
    if (parsed && Array.isArray(parsed.elements) && parsed.elements.length > 0) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export async function saveProjectAutoDraft(project: CarouselProject): Promise<void> {
  saveProjectSyncMirror(project);
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PROJECT, 'readwrite');
    tx.objectStore(STORE_PROJECT).put({ key: 'active-project-v4', project });
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function loadProjectAutoDraft(): Promise<CarouselProject | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PROJECT, 'readonly');
    const req = tx.objectStore(STORE_PROJECT).get('active-project-v4');
    req.onsuccess = () => {
      db.close();
      const result = req.result as { key: string; project: CarouselProject } | undefined;
      resolve(result?.project ?? null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error);
    };
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}

export interface PortableProjectBundle {
  format: 'scrapdeck-studio-v1';
  exportedAt: number;
  project: CarouselProject;
  embeddedMedia: Array<{
    asset: Omit<MediaAsset, 'url'>;
    dataUrl: string;
  }>;
}

export async function serializeProjectBundle(
  project: CarouselProject,
  mediaMap: Record<string, MediaAsset>,
  blobMap: Map<string, Blob>
): Promise<string> {
  const referencedIds = new Set<string>();
  for (const el of project.elements) {
    if (el.kind === 'background' && el.slot?.mediaId) referencedIds.add(el.slot.mediaId);
    if (el.kind === 'photoFrame') {
      el.slots.forEach((s) => {
        if (s.mediaId) referencedIds.add(s.mediaId);
      });
    }
    if (el.kind === 'cutout' && el.mediaId) referencedIds.add(el.mediaId);
  }

  const embeddedMedia: PortableProjectBundle['embeddedMedia'] = [];
  for (const id of referencedIds) {
    const asset = mediaMap[id];
    if (!asset || asset.isDemo) continue;
    const blob = blobMap.get(id);
    if (!blob) continue;
    const dataUrl = await blobToDataUrl(blob);
    const { url: _ignored, ...meta } = asset;
    void _ignored;
    embeddedMedia.push({ asset: meta, dataUrl });
  }

  const bundle: PortableProjectBundle = {
    format: 'scrapdeck-studio-v1',
    exportedAt: Date.now(),
    project,
    embeddedMedia,
  };
  return JSON.stringify(bundle);
}

export async function parseProjectBundle(jsonText: string): Promise<{
  project: CarouselProject;
  restoredMedia: Array<{ asset: MediaAsset; blob: Blob }>;
}> {
  const parsed = JSON.parse(jsonText) as PortableProjectBundle;
  if (!parsed || parsed.format !== 'scrapdeck-studio-v1' || !parsed.project) {
    throw new Error('Format file proyek tidak valid (harus .scrapdeck.json)');
  }

  const restoredMedia: Array<{ asset: MediaAsset; blob: Blob }> = [];
  for (const item of parsed.embeddedMedia || []) {
    const blob = await dataUrlToBlob(item.dataUrl);
    const url = URL.createObjectURL(blob);
    const asset: MediaAsset = {
      ...item.asset,
      url,
      isDemo: false,
    };
    await saveMediaRecord(asset, blob);
    restoredMedia.push({ asset, blob });
  }

  return { project: parsed.project, restoredMedia };
}
