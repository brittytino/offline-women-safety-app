/**
 * Encrypted evidence vault, stored only on this device.
 * PIN -> PBKDF2 -> wraps a random AES-256-GCM key; that key encrypts every record,
 * including its title and time, so nothing readable is left on disk.
 */
export interface Attachment { name: string; type: string; data: Blob }
export interface Entry { id: string; at: number; title: string; notes: string; files: Attachment[]; createdAt: number }

const ITER = 600_000;
const enc = new TextEncoder();
const dec = new TextDecoder();
let key: CryptoKey | null = null;

const open = () =>
  new Promise<IDBDatabase>((res, rej) => {
    const r = indexedDB.open("she-vault", 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore("meta");
      r.result.createObjectStore("entries");
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });

async function run<T>(store: string, mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((res, rej) => {
      const tx = db.transaction(store, mode);
      const r = f(tx.objectStore(store));
      tx.oncomplete = () => res(r.result);
      tx.onerror = tx.onabort = () => rej(tx.error ?? r.error);
    });
  } finally {
    db.close();
  }
}

interface Meta { salt: Uint8Array; iv: Uint8Array; wrapped: ArrayBuffer; iter: number }
interface Sealed { iv: Uint8Array; data: ArrayBuffer }

const rand = (n: number) => crypto.getRandomValues(new Uint8Array(n));

async function kek(pin: string, salt: Uint8Array, iterations: number) {
  const base = await crypto.subtle.importKey("raw", enc.encode(pin), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations }, base,
    { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"],
  );
}
const importDek = (raw: ArrayBuffer) =>
  crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);

async function wrap(pin: string, raw: ArrayBuffer) {
  const salt = rand(16), iv = rand(12);
  const wrapped = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await kek(pin, salt, ITER), raw);
  await run("meta", "readwrite", (s) => s.put({ salt, iv, wrapped, iter: ITER } satisfies Meta, "key"));
}

async function unwrap(pin: string): Promise<ArrayBuffer | null> {
  const m = await run<Meta | undefined>("meta", "readonly", (s) => s.get("key"));
  if (!m) return null;
  try {
    return await crypto.subtle.decrypt({ name: "AES-GCM", iv: m.iv }, await kek(pin, m.salt, m.iter), m.wrapped);
  } catch {
    return null;
  }
}

export const validPin = (pin: string) => /^\d{6,12}$/.test(pin);
export const hasPin = async () => !!(await run("meta", "readonly", (s) => s.get("key")));
export const isUnlocked = () => key !== null;
export const lock = () => { key = null; };

export async function createPin(pin: string) {
  if (!validPin(pin)) throw new Error("PIN must be 6 to 12 digits");
  if (await hasPin()) throw new Error("A PIN already exists");
  const raw = rand(32).buffer as ArrayBuffer;
  await wrap(pin, raw);
  key = await importDek(raw);
}
export async function unlock(pin: string) {
  const raw = await unwrap(pin);
  if (!raw) return false;
  key = await importDek(raw);
  return true;
}
export async function changePin(oldPin: string, newPin: string) {
  if (!validPin(newPin)) throw new Error("PIN must be 6 to 12 digits");
  const raw = await unwrap(oldPin);
  if (!raw) return false;
  await wrap(newPin, raw);
  key = await importDek(raw);
  return true;
}
/** Deletes every record and the PIN. */
export async function destroy() {
  key = null;
  await run("entries", "readwrite", (s) => s.clear());
  await run("meta", "readwrite", (s) => s.clear());
}

// One record = [4-byte header length][JSON header][file bytes...], sealed as a whole.
export async function saveEntry(e: Entry) {
  if (!key) throw new Error("Vault is locked");
  const { files, ...rest } = e;
  const bodies = await Promise.all(files.map((f) => new Response(f.data).arrayBuffer()));
  const head = enc.encode(JSON.stringify({ ...rest, files: files.map((f, i) => ({ name: f.name, type: f.type, size: bodies[i].byteLength })) }));
  const plain = new Uint8Array(4 + head.length + bodies.reduce((n, b) => n + b.byteLength, 0));
  new DataView(plain.buffer).setUint32(0, head.length);
  plain.set(head, 4);
  let o = 4 + head.length;
  for (const b of bodies) { plain.set(new Uint8Array(b), o); o += b.byteLength; }
  const iv = rand(12);
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plain);
  await run("entries", "readwrite", (s) => s.put({ iv, data } satisfies Sealed, e.id));
}

export async function listEntries(): Promise<Entry[]> {
  if (!key) throw new Error("Vault is locked");
  const k = key;
  const all = await run<Sealed[]>("entries", "readonly", (s) => s.getAll());
  const out = await Promise.all(all.map(async ({ iv, data }) => {
    const buf = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, k, data);
    const n = new DataView(buf).getUint32(0);
    const h = JSON.parse(dec.decode(new Uint8Array(buf, 4, n)));
    let o = 4 + n;
    const files = h.files.map((f: { name: string; type: string; size: number }) => {
      const blob = new Blob([buf.slice(o, o + f.size)], { type: f.type });
      o += f.size;
      return { name: f.name, type: f.type, data: blob };
    });
    return { ...h, files } as Entry;
  }));
  return out.sort((a, b) => b.at - a.at);
}
export const deleteEntry = (id: string) => run("entries", "readwrite", (s) => s.delete(id));
