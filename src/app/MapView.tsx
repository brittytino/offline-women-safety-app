import "maplibre-gl/dist/maplibre-gl.css";
import * as maplibregl from "maplibre-gl";
import type { StyleSpecification } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import { useEffect, useRef } from "react";
import face from "@/assets/logo.webp";
import { tile, trimSeen, type Kind } from "@/lib/osm";
import type { Point } from "@/lib/geo";

maplibregl.setWorkerUrl(workerUrl);
maplibregl.addProtocol("osm", async ({ url }) => ({ data: await tile(url.slice(6)) }));

export interface Pin extends Point { id: string; name: string; kind: Kind | "safe" | "avoid" }
const pinColor: Record<Pin["kind"], string> = { police: "#2f6fd0", hospital: "#c0392b", pharmacy: "#1e8a5b", fuel: "#7a5bd0", safe: "#f6b24a", avoid: "#3d4a4f" };
export { pinColor };

/** Our own look for the map: quiet land, warm main roads, so pins stand out. */
function style(dark: boolean): StyleSpecification {
  const c = dark
    ? { land: "#0f2b33", green: "#143a3a", water: "#0a1f2b", built: "#1a3f49", road: "#2f5b66", main: "#a97a35", edge: "#0a1c22", text: "#dbe8e6", halo: "#0a1c22" }
    : { land: "#edf2ef", green: "#d3e6d6", water: "#b5d8e2", built: "#dfe6e3", road: "#ffffff", main: "#fbd596", edge: "#c3cfcd", text: "#1d3d45", halo: "#ffffff" };
  const width = (a: number, b: number, k = 1): maplibregl.ExpressionSpecification => ["interpolate", ["exponential", 1.6], ["zoom"], 9, a * k, 18, b * k];
  const major: maplibregl.FilterSpecification = ["match", ["get", "class"], ["motorway", "trunk", "primary", "secondary"], true, false];
  const minor: maplibregl.FilterSpecification = ["match", ["get", "class"], ["tertiary", "minor", "service"], true, false];
  const name: maplibregl.ExpressionSpecification = ["coalesce", ["get", "name:latin"], ["get", "name:en"], ["get", "name"]];
  const font = ["Atkinson Hyperlegible", "sans-serif"];
  const text = { "text-color": c.text, "text-halo-color": c.halo, "text-halo-width": 1.6 };
  return {
    version: 8,
    sources: { osm: { type: "vector", tiles: ["osm://{z}/{x}/{y}"], maxzoom: 14, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>, <a href="https://openfreemap.org" target="_blank" rel="noreferrer">OpenFreeMap</a>, <a href="https://openmaptiles.org" target="_blank" rel="noreferrer">OpenMapTiles</a>' } },
    layers: [
      { id: "land", type: "background", paint: { "background-color": c.land } },
      { id: "green", type: "fill", source: "osm", "source-layer": "landcover", filter: ["match", ["get", "class"], ["wood", "grass", "farmland"], true, false], paint: { "fill-color": c.green, "fill-opacity": 0.7 } },
      { id: "park", type: "fill", source: "osm", "source-layer": "park", paint: { "fill-color": c.green } },
      { id: "water", type: "fill", source: "osm", "source-layer": "water", paint: { "fill-color": c.water } },
      { id: "river", type: "line", source: "osm", "source-layer": "waterway", paint: { "line-color": c.water, "line-width": width(0.6, 6) } },
      { id: "built", type: "fill", source: "osm", "source-layer": "building", minzoom: 14, paint: { "fill-color": c.built } },
      { id: "path", type: "line", source: "osm", "source-layer": "transportation", minzoom: 14, filter: ["==", ["get", "class"], "path"], paint: { "line-color": c.edge, "line-width": 1.4, "line-dasharray": [2, 1.5] } },
      { id: "minor-edge", type: "line", source: "osm", "source-layer": "transportation", minzoom: 12, filter: minor, layout: { "line-cap": "round" }, paint: { "line-color": c.edge, "line-width": width(0.5, 18, 1.18) } },
      { id: "major-edge", type: "line", source: "osm", "source-layer": "transportation", filter: major, layout: { "line-cap": "round" }, paint: { "line-color": c.edge, "line-width": width(1.6, 30, 1.18) } },
      { id: "minor", type: "line", source: "osm", "source-layer": "transportation", minzoom: 12, filter: minor, layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": c.road, "line-width": width(0.3, 18) } },
      { id: "major", type: "line", source: "osm", "source-layer": "transportation", filter: major, layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": c.main, "line-width": width(1.2, 30) } },
      { id: "rail", type: "line", source: "osm", "source-layer": "transportation", filter: ["==", ["get", "class"], "rail"], paint: { "line-color": c.edge, "line-width": 1.6, "line-dasharray": [4, 2] } },
      { id: "road-name", type: "symbol", source: "osm", "source-layer": "transportation_name", minzoom: 14, layout: { "symbol-placement": "line", "text-field": name, "text-font": font, "text-size": 12 }, paint: text },
      { id: "place-name", type: "symbol", source: "osm", "source-layer": "place", filter: ["match", ["get", "class"], ["city", "town", "village", "suburb", "neighbourhood", "quarter"], true, false], layout: { "text-field": name, "text-font": font, "text-size": ["match", ["get", "class"], "city", 18, "town", 15, 13], "text-max-width": 8 }, paint: text },
      { id: "acc", type: "fill", source: "me", filter: ["==", ["get", "k"], "acc"], paint: { "fill-color": "#f6b24a", "fill-opacity": 0.2 } },
      { id: "way", type: "line", source: "me", filter: ["==", ["get", "k"], "way"], layout: { "line-cap": "round" }, paint: { "line-color": dark ? "#ffd48a" : "#0f2b33", "line-width": 4, "line-dasharray": [0.4, 2] } },
    ].map((l) => l as StyleSpecification["layers"][number]),
    // sources.me is added below so that style changes keep it
  };
}

const withMe = (s: StyleSpecification): StyleSpecification => ({ ...s, sources: { ...s.sources, me: { type: "geojson", data: { type: "FeatureCollection", features: [] } } } });

function overlay(me: (Point & { accuracy: number }) | null, to: Point | null): GeoJSON.FeatureCollection {
  const features: GeoJSON.Feature[] = [];
  if (me) {
    const dy = me.accuracy / 111_320, dx = dy / Math.cos((me.lat * Math.PI) / 180);
    const ring = Array.from({ length: 49 }, (_, i) => { const a = (i / 48) * 2 * Math.PI; return [me.lng + dx * Math.cos(a), me.lat + dy * Math.sin(a)]; });
    features.push({ type: "Feature", properties: { k: "acc" }, geometry: { type: "Polygon", coordinates: [ring] } });
    if (to) features.push({ type: "Feature", properties: { k: "way" }, geometry: { type: "LineString", coordinates: [[me.lng, me.lat], [to.lng, to.lat]] } });
  }
  return { type: "FeatureCollection", features };
}

export default function MapView({ me, pins, chosen, dark, onChoose, onMove, onFail }: {
  me: (Point & { accuracy: number }) | null; pins: Pin[]; chosen: Pin | null; dark: boolean;
  onChoose: (p: Pin | null) => void; onMove: (centre: Point) => void; onFail: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map>();
  const cb = useRef({ onChoose, onMove, onFail, me, chosen });
  cb.current = { onChoose, onMove, onFail, me, chosen };
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    let m: maplibregl.Map;
    const start = cb.current.me;
    try {
      m = new maplibregl.Map({
        container: box.current!, style: withMe(style(dark)), center: start ? [start.lng, start.lat] : [78.5, 21], zoom: start ? 13.4 : 3.6,
        minZoom: 2, maxZoom: 18, attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false, cooperativeGestures: false,
      });
    } catch { cb.current.onFail(); return; }
    m.touchZoomRotate.disableRotation();
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    m.on("moveend", () => { const c = m.getCenter(); cb.current.onMove({ lat: c.lat, lng: c.lng }); });
    m.on("click", () => cb.current.onChoose(null));
    m.on("error", () => { /* A missing tile offline is normal: the screen says what isn't saved. */ });
    m.on("style.load", () => (m.getSource("me") as maplibregl.GeoJSONSource | undefined)?.setData(overlay(cb.current.me, cb.current.chosen)));
    map.current = m;
    return () => { m.remove(); map.current = undefined; void trimSeen().catch(() => {}); };
    // The map is made once; the effects below keep it up to date.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const wasDark = useRef(dark);
  useEffect(() => { if (wasDark.current !== dark) { wasDark.current = dark; map.current?.setStyle(withMe(style(dark))); } }, [dark]);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const src = m.isStyleLoaded() ? (m.getSource("me") as maplibregl.GeoJSONSource | undefined) : undefined;
    src?.setData(overlay(me, chosen));
    if (!me) return;
    const el = document.createElement("div");
    el.className = "me-pin";
    el.innerHTML = `<img src="${face}" alt="You are here" width="44" height="44">`;
    const k = new maplibregl.Marker({ element: el }).setLngLat([me.lng, me.lat]).addTo(m);
    return () => void k.remove();
  }, [me, chosen]);

  const at = me && `${me.lat},${me.lng}`;
  useEffect(() => {
    if (me) map.current?.easeTo({ center: [me.lng, me.lat], zoom: Math.max(13.4, map.current.getZoom()), duration: still ? 0 : 900 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at]);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const made = pins.map((p) => {
      const el = document.createElement("button");
      el.className = `map-pin${chosen?.id === p.id ? " map-pin-on" : ""}`;
      el.style.setProperty("--c", pinColor[p.kind]);
      el.setAttribute("aria-label", p.name);
      el.append(document.createElement("span"));
      el.onclick = (e) => { e.stopPropagation(); cb.current.onChoose(p); };
      return new maplibregl.Marker({ element: el, anchor: "bottom" }).setLngLat([p.lng, p.lat]).addTo(m);
    });
    return () => made.forEach((k) => k.remove());
  }, [pins, chosen]);

  useEffect(() => {
    const m = map.current;
    if (!m || !chosen) return;
    if (!me) { m.easeTo({ center: [chosen.lng, chosen.lat], zoom: 15, duration: still ? 0 : 700 }); return; }
    const b = new maplibregl.LngLatBounds([me.lng, me.lat], [me.lng, me.lat]).extend([chosen.lng, chosen.lat]);
    m.fitBounds(b, { padding: { top: 70, bottom: 60, left: 50, right: 60 }, maxZoom: 16, duration: still ? 0 : 900 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chosen?.id]);

  return <div ref={box} className="size-full" role="region" aria-label="Map" />;
}
