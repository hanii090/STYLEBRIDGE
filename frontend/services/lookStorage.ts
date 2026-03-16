// services/lookStorage.ts — File-based storage for saved try-on looks
// Moves base64 images out of Zustand RAM and onto disk.
import { File, Paths, Directory } from 'expo-file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';

const LOOKS_DIR_NAME = 'saved_looks';
const INDEX_KEY = '@saved_looks_index';

/** Decode a base64 string to Uint8Array for binary file writes */
function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export interface SavedLookMeta {
  id: string;
  createdAt: string;
}

function getLooksDir(): Directory {
  return new Directory(Paths.document, LOOKS_DIR_NAME);
}

function ensureDir() {
  const dir = getLooksDir();
  if (!dir.exists) dir.create();
}

function fileForId(id: string): File {
  return new File(getLooksDir(), `${id}.jpg`);
}

/** Save a base64 image to disk and return metadata */
export async function saveLookToDisk(id: string, base64: string): Promise<SavedLookMeta> {
  ensureDir();
  const file = fileForId(id);
  file.write(base64ToBytes(base64));
  const meta: SavedLookMeta = { id, createdAt: new Date().toISOString() };
  // Update index
  const index = await getIndex();
  index.unshift(meta);
  // Cap at 100
  if (index.length > 100) {
    const removed = index.splice(100);
    removed.forEach((r) => { try { fileForId(r.id).delete(); } catch {} });
  }
  await AsyncStorage.setItem(INDEX_KEY, JSON.stringify(index));
  return meta;
}

/** Remove a look from disk */
export async function removeLookFromDisk(id: string): Promise<void> {
  try { fileForId(id).delete(); } catch {}
  const index = await getIndex();
  const updated = index.filter((m) => m.id !== id);
  await AsyncStorage.setItem(INDEX_KEY, JSON.stringify(updated));
}

/** Get the file URI for a look (for Image source) */
export function getLookUri(id: string): string {
  return fileForId(id).uri;
}

/** Check if a look file exists on disk */
export function lookExistsOnDisk(id: string): boolean {
  return fileForId(id).exists;
}

/** Get the ordered list of saved look metadata */
export async function getIndex(): Promise<SavedLookMeta[]> {
  const raw = await AsyncStorage.getItem(INDEX_KEY);
  if (!raw) return [];
  try { return JSON.parse(raw); } catch { return []; }
}
