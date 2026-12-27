import { VectorTile } from "@mapbox/vector-tile";
import { PbfReader } from "pbf";
import { distance, type Point } from "./geo";

/**
 * OpenStreetMap on the phone. Map tiles come from OpenFreeMap (free, open source, no key,
 * no account) and are kept on the phone, so a saved area works with no internet.
 * Only the tiles of the area being looked at are asked for; nothing is sent about her.
 */
const SOURCE = "https://tiles.openfreemap.org/planet";
const SAVED = "she-map-saved", SEEN = "she-map-seen", AREAS = "she.map.v1";
const Z = 14, REACH = 3, SEEN_MAX = 300;

export interface Area extends Point { id: string; name: string; at: number }
export type Kind = "police" | "hospital" | "pharmacy" | "fuel";
export interface Spot extends Point { id: string; kind: Kind; name: string; away: number }

export const tileOf = ({ lat, lng }: Point, z = Z) => {
  const n = 2 ** z, r = (lat * Math.PI) / 180;
  const cap = (v: number) => Math.min(n - 1, Math.max(0, Math.floor(v)));
  return { x: cap(((lng + 180) / 360) * n), y: cap(((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2) * n) };
};
const around = (p: Point, reach = REACH) => {
  const c = tileOf(p), n = 2 ** Z, out: string[] = [];
  for (let dx = -reach; dx <= reach; dx++)
    for (let dy = -reach; dy <= reach; dy++) {
      const y = c.y + dy;
      if (y >= 0 && y < n) out.push(`${Z}/${(c.x + dx + n) % n}/${y}`);
    }
  return out;
};
/** Every tile for about 7 km around a point, zoomed out as well as in. */
export const areaTiles = (p: Point) => {
  const all = new Set(around(p));
  for (const t of [...all]) {
    let [z, x, y] = t.split("/").map(Number);
    while (z > 0) { z--; x >>= 1; y >>= 1; all.add(`${z}/${x}/${y}`); }
  }
  return [...all];
};

const key = (t: string) => `https://she.map/${t}`;
let template: Promise<string> | undefined;
/** The address changes with each weekly map update, so it is looked up once per run. */
const address = () => (template ??= fetch(SOURCE).then(async (r) => {
  if (!r.ok) throw new Error(`Map server answered ${r.status}`);
  return (await r.json()).tiles[0] as string;
}).catch((e) => { template = undefined; throw e; }));

async function download(t: string) {
  const r = await fetch((await address()).replace("{z}/{x}/{y}", t));
  if (r.status === 204 || r.status === 404) return new ArrayBuffer(0); // open sea
  if (!r.ok) throw new Error(`Map server answered ${r.status}`);
  return r.arrayBuffer();
}
const put = async (box: string, t: string, b: ArrayBuffer) => (await caches.open(box)).put(key(t), new Response(b));
async function kept(t: string) {
  for (const box of [SAVED, SEEN]) {
    const hit = await (await caches.open(box)).match(key(t));
    if (hit) return hit.arrayBuffer();
  }
  return null;
}
/** From the phone when it is there, otherwise from the internet. */
export async function tile(t: string) {
  const have = await kept(t);
  if (have) return have;
  const b = await download(t);
  void put(SEEN, t, b).catch(() => {}); // Full storage must not break the map.
  return b;
}
export async function trimSeen() {
  const c = await caches.open(SEEN), keys = await c.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - SEEN_MAX)).map((k) => c.delete(k)));
}

export const areas = (): Area[] => { try { return JSON.parse(localStorage.getItem(AREAS) || "[]"); } catch { return []; } };
const setAreas = (a: Area[]) => localStorage.setItem(AREAS, JSON.stringify(a));
/** True when the middle of a saved area is near enough for its police stations to be hers. */
export const covered = (p: Point) => areas().some((a) => distance(a, p) < 4000);

export async function saveArea(p: Point, name: string, onProgress: (done: number, of: number) => void) {
  const list = areaTiles(p);
  let done = 0;
  const queue = [...list];
  await address();
  const work = async () => {
    for (let t = queue.pop(); t; t = queue.pop()) {
      await put(SAVED, t, await download(t));
      onProgress(++done, list.length);
    }
  };
  await Promise.all(Array.from({ length: 6 }, work));
  // One saved area per neighbourhood: saving again replaces the old one.
  setAreas([...areas().filter((a) => distance(a, p) > 2000), { id: crypto.randomUUID(), name, lat: p.lat, lng: p.lng, at: Date.now() }]);
  void navigator.storage?.persist?.();
}
export async function removeArea(id: string) {
  const rest = areas().filter((a) => a.id !== id);
  setAreas(rest);
  const wanted = new Set(rest.flatMap(areaTiles).map(key));
  const c = await caches.open(SAVED);
  await Promise.all((await c.keys()).filter((k) => !wanted.has(k.url)).map((k) => c.delete(k)));
}
export const forgetMaps = async () => { await Promise.all([SAVED, SEEN].map((b) => caches.delete(b))); setAreas([]); };

const kindOf = (cls: unknown, sub: unknown): Kind | null =>
  cls === "police" || cls === "pharmacy" ? cls
    : cls === "hospital" && sub === "hospital" ? cls
    : cls === "fuel" && sub === "fuel" ? cls : null;

export function spotsIn(buf: ArrayBuffer, t: string): Omit<Spot, "away">[] {
  if (!buf.byteLength) return [];
  const [z, x, y] = t.split("/").map(Number);
  const layer = new VectorTile(new PbfReader(new Uint8Array(buf))).layers.poi;
  const out: Omit<Spot, "away">[] = [];
  for (let i = 0; i < (layer?.length ?? 0); i++) {
    const f = layer.feature(i), kind = kindOf(f.properties.class, f.properties.subclass);
    if (!kind) continue;
    const g = f.toGeoJSON(x, y, z).geometry;
    if (g.type !== "Point") continue;
    const [lng, lat] = g.coordinates;
    out.push({ id: `${kind}${lat.toFixed(5)},${lng.toFixed(5)}`, kind, lat, lng, name: String(f.properties["name:latin"] ?? f.properties["name:en"] ?? f.properties.name ?? "") });
  }
  return out;
}

/** Help nearby, nearest first. Works from saved tiles; `partial` when some of the area is missing. */
export async function helpNear(p: Point): Promise<{ spots: Spot[]; partial: boolean }> {
  let missing = 0;
  const found = (await Promise.all(around(p).map(async (t) => {
    try { return spotsIn(await tile(t), t); } catch { missing++; return []; }
  }))).flat().map((s) => ({ ...s, away: distance(p, s) })).sort((a, b) => a.away - b.away);
  // The same building is often drawn twice, as an outline and as a pin.
  const spots: Spot[] = [];
  for (const s of found) {
    const twin = spots.find((o) => o.kind === s.kind && distance(o, s) < (o.name === s.name ? 250 : !o.name || !s.name ? 80 : 0));
    if (!twin) spots.push(s);
    else if (!twin.name) twin.name = s.name;
  }
  return { spots, partial: missing > 0 };
}
