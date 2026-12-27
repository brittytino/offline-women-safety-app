import { ArrowUp, Check, CloudDownload, Cross, Fuel, LocateFixed, MapPin, MapPinPlus, Navigation, Pill, Send, Shield, Timer, Trash2, TriangleAlert, X } from "lucide-react";
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { MiniImage } from "@/components/MiniImage";
import { useTheme } from "@/components/theme-provider";
import { bearing, compassName, distance, prettyDistance, type Point } from "@/lib/geo";
import { expectAway } from "@/lib/guard";
import { smsHref, withFix } from "@/lib/message";
import { can3D, isNative, Safety, type Fix } from "@/lib/native";
import { areas, covered, helpNear, removeArea, saveArea, type Kind, type Spot } from "@/lib/osm";
import { go } from "@/lib/router";
import { locate } from "@/lib/session";
import { setSettings, useSettings } from "@/lib/store";
import type { Pin } from "../MapView";
import { Screen } from "../ui";

const MapView = lazy(() => import("../MapView"));

const kinds: { id: Kind; label: string; one: string; icon: typeof Shield; tone: string }[] = [
  { id: "police", label: "Police", one: "Police station", icon: Shield, tone: "#2f6fd0" },
  { id: "hospital", label: "Hospitals", one: "Hospital", icon: Cross, tone: "#c0392b" },
  { id: "pharmacy", label: "Pharmacies", one: "Pharmacy", icon: Pill, tone: "#1e8a5b" },
  { id: "fuel", label: "Petrol", one: "Petrol station", icon: Fuel, tone: "#7a5bd0" },
];

/** Compass heading, when the phone has one. */
function useHeading() {
  const [h, setH] = useState<number | null>(null);
  useEffect(() => {
    const f = (e: Event) => { const a = (e as DeviceOrientationEvent).alpha; if (a !== null) setH(Math.round((360 - a) / 5) * 5); };
    window.addEventListener("deviceorientationabsolute", f);
    return () => window.removeEventListener("deviceorientationabsolute", f);
  }, []);
  return h;
}

/** geo: links open whichever maps app she has. In a browser, openstreetmap.org plans the walk. */
const wayTo = (p: Point & { name: string }, from: Fix | null) =>
  isNative ? `geo:${p.lat},${p.lng}?q=${p.lat},${p.lng}(${encodeURIComponent(p.name)})`
    : `https://www.openstreetmap.org/directions?engine=fossgis_osrm_foot&route=${from ? `${from.lat},${from.lng}` : ""};${p.lat},${p.lng}`;

export function Near() {
  const { places, contacts, name } = useSettings();
  const { theme } = useTheme();
  const dark = theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  const [fix, setFix] = useState<Fix | null>(null);
  const [state, setState] = useState<"looking" | "found" | "none">("looking");
  const [kind, setKind] = useState<Kind>("police");
  const [help, setHelp] = useState<{ spots: Spot[]; partial: boolean } | null>(null);
  const [chosen, setChosen] = useState<Pin | null>(null);
  const [centre, setCentre] = useState<Point | null>(null);
  const [marking, setMarking] = useState(false);
  const [label, setLabel] = useState("");
  const [avoid, setAvoid] = useState(false);
  const [canMap, setCanMap] = useState<boolean | null>(null);
  const [saved, setSaved] = useState(areas);
  const [saving, setSaving] = useState<number | null>(null);
  const [problem, setProblem] = useState("");
  const [online, setOnline] = useState(navigator.onLine);
  const heading = useHeading();

  useEffect(() => { void can3D().then(setCanMap); }, []);
  useEffect(() => {
    const f = () => setOnline(navigator.onLine);
    addEventListener("online", f); addEventListener("offline", f);
    return () => { removeEventListener("online", f); removeEventListener("offline", f); };
  }, []);
  const find = useCallback(async () => {
    setState("looking");
    const f = await locate(15_000, 0);
    if (f) setFix(f);
    setState(f ? "found" : "none");
  }, []);
  useEffect(() => { void find(); }, [find]);
  useEffect(() => {
    if (!fix) return;
    let old = false;
    void helpNear(fix).then((h) => { if (!old) setHelp(h); });
    return () => { old = true; };
  }, [fix, online, saved]);

  const allow = async () => {
    if (isNative) { expectAway(); await Safety.requestPermissions2({ which: "location" }); }
    void find();
  };
  const spot = marking ? centre ?? fix : fix;
  const mark = (e: React.FormEvent) => {
    e.preventDefault();
    if (!spot || !label.trim()) return;
    setSettings({ places: [...places, { id: crypto.randomUUID(), name: label.trim(), lat: spot.lat, lng: spot.lng, ...(avoid && { avoid }) }] });
    setLabel(""); setAvoid(false); setMarking(false);
  };
  const keep = async (p: Point, title: string) => {
    setProblem(""); setSaving(0);
    try { await saveArea(p, title, (d, of) => setSaving(d / of)); setSaved(areas()); }
    catch { setProblem("The map didn't finish saving. Check your internet and storage, then try again."); }
    setSaving(null);
  };

  const list = useMemo(() => (help?.spots ?? []).filter((s) => s.kind === kind).slice(0, 12), [help, kind]);
  const one = kinds.find((k) => k.id === kind)!;
  const pins = useMemo<Pin[]>(() => [
    ...places.map((p) => ({ id: p.id, name: p.name, lat: p.lat, lng: p.lng, kind: p.avoid ? "avoid" as const : "safe" as const })),
    ...list.map((s) => ({ id: s.id, name: s.name || one.one, lat: s.lat, lng: s.lng, kind: s.kind })),
  ], [places, list, one]);
  const mine = fix ? [...places].sort((a, b) => distance(fix, a) - distance(fix, b)) : places;
  const isSaved = !!fix && saved.some((a) => distance(a, fix) < 4000);
  const awayText = (p: Point) => fix && (distance(fix, p) < Math.max(40, fix.accuracy) ? "You are here" : `${prettyDistance(distance(fix, p))} ${compassName(bearing(fix, p))}`);
  const Arrow = ({ p }: { p: Point }) => <span className="grid size-11 shrink-0 place-items-center rounded-full bg-lamp text-petrol">{fix ? <ArrowUp className="transition-transform" style={{ transform: `rotate(${bearing(fix, p) - (heading ?? 0)}deg)` }} /> : <MapPin />}</span>;

  return (
    <Screen title="Map" back="#/app" wide>
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[3fr_2fr]">
        <div className="space-y-3 lg:sticky lg:top-4">
          <div role="group" aria-label="Show on map" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
            {kinds.map((k) => <button key={k.id} aria-pressed={kind === k.id} onClick={() => { setKind(k.id); setChosen(null); }}
              className={`flex min-h-12 shrink-0 items-center gap-2 rounded-full border px-4 font-bold transition-colors ${kind === k.id ? "border-transparent bg-ink text-bg" : "border-line bg-surface"}`}><k.icon size={18} style={kind === k.id ? undefined : { color: k.tone }} className="dark:brightness-150" />{k.label}</button>)}
          </div>
          {canMap !== false && <div className="relative h-[46dvh] min-h-72 overflow-hidden rounded-3xl border border-line bg-surface lg:h-[62dvh]">
            {canMap && <Suspense fallback={null}><MapView me={fix} pins={pins} chosen={chosen} dark={dark} onChoose={setChosen} onMove={setCentre} onFail={() => setCanMap(false)} /></Suspense>}
            {marking && <MapPin aria-hidden size={44} className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full fill-lamp text-petrol drop-shadow-lg" />}
            <button aria-label="Refresh my position" disabled={state === "looking"} onClick={find} className="absolute bottom-16 right-2.5 grid size-12 place-items-center rounded-2xl border border-line bg-surface shadow-lg"><LocateFixed className={state === "looking" ? "animate-pulse" : ""} /></button>
            {!online && !(centre ?? fix ? covered((centre ?? fix)!) : saved.length > 0) && <p className="absolute inset-x-3 top-3 mr-12 rounded-2xl bg-ink px-4 py-3 text-sm font-bold text-bg">This area isn't saved on your phone. Go online once and save it.</p>}
          </div>}
          {chosen && <div className="panel screen-in flex flex-wrap items-center gap-3">
            <Arrow p={chosen} />
            <div className="min-w-0 flex-1"><b className="block truncate">{chosen.name}</b><span className="text-sm text-muted">{awayText(chosen)}{fix && ", in a straight line"}</span></div>
            <button aria-label="Close" onClick={() => setChosen(null)} className="grid size-12 place-items-center text-muted"><X /></button>
            <div className="flex w-full gap-2">
              <a className="btn-main flex-1" href={wayTo(chosen, fix)} target={isNative ? undefined : "_blank"} rel="noreferrer" onClick={() => expectAway()}><Navigation size={18} />Directions</a>
              {chosen.kind !== "avoid" && <button className="btn-quiet flex-1" onClick={() => { sessionStorage.setItem("she.to", chosen.name); go("app/trip"); }}><Timer size={18} />Time my trip</button>}
            </div>
          </div>}
          <div className="panel flex items-center gap-3">
            <MiniImage mood={state === "none" ? "sleep" : "hello"} className="bob size-14 shrink-0" />
            <div role="status" className="min-w-0 flex-1">
              {fix ? <><p className="font-bold tabular-nums">{fix.lat.toFixed(5)}, {fix.lng.toFixed(5)}</p><p className="text-sm text-muted">You are within {fix.accuracy} m of this, at {new Date(fix.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</p></>
                : state === "looking" ? <p>Finding you by GPS. Outside or near a window is faster.</p>
                : <p>Location not found. Turn on Location on your phone and allow it for this app.</p>}
            </div>
          </div>
          {state === "none" && <button className="btn-main w-full" onClick={allow}>Allow and try again</button>}
          {fix && <a className="btn-quiet w-full" onClick={() => expectAway()} href={smsHref(contacts.map((c) => c.phone), withFix(`${name.trim() || "Hi"}: sharing where I am. Not an emergency.`, fix))}><Send size={20} />Text where I am</a>}
        </div>

        <div className="space-y-7">
          <section>
            <h2 className="mb-2 text-xl font-bold">Nearest {one.label.toLowerCase()}</h2>
            {list.length > 0 ? <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
              {list.slice(0, 5).map((s) => <li key={s.id}><button className="flex w-full items-center gap-3 p-3 text-left" onClick={() => { setChosen(pins.find((p) => p.id === s.id)!); scrollTo({ top: 0, behavior: "smooth" }); }}>
                <Arrow p={s} /><span className="min-w-0"><b className="block truncate">{s.name || one.one}</b><span className="text-sm text-muted">{awayText(s)}</span></span></button></li>)}
            </ul> : <p className="panel">{!fix ? "Waiting for your position." : !help ? "Looking around you." : help.partial ? "Can't look without internet here, because this area isn't saved yet." : `None on the map within 7 km. That doesn't mean there are none.`}</p>}
            <p className="mt-2 text-sm text-muted">Places are added by OpenStreetMap volunteers and can be missing or out of date. In danger, call first.</p>
          </section>

          <section>
            <h2 className="mb-2 text-xl font-bold">Offline map</h2>
            <div className="panel space-y-3">
              <p>{isSaved ? "This area is saved. Streets, police stations and hospitals show here without internet." : "Save the 7 km around you and it all works without internet. About 5 to 15 MB, so Wi-Fi is best."}</p>
              {saving !== null ? <div role="progressbar" aria-label="Saving map" aria-valuenow={Math.round(saving * 100)} aria-valuemin={0} aria-valuemax={100} className="h-3 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-lamp transition-[width]" style={{ width: `${saving * 100}%` }} /></div>
                : <div className="flex flex-wrap gap-2">
                  <button className={`${isSaved ? "btn-quiet" : "btn-main"} flex-1`} disabled={!fix || !online} onClick={() => fix && keep(fix, "Around me")}>{isSaved ? <Check size={18} /> : <CloudDownload size={18} />}{isSaved ? "Update it" : "Save this area"}</button>
                  {centre && fix && distance(centre, fix) > 4000 && <button className="btn-quiet flex-1" disabled={!online} onClick={() => keep(centre, "Another area")}><CloudDownload size={18} />Save what's on the map</button>}
                </div>}
              {!online && <p className="text-sm text-muted">Saving needs internet, once.</p>}
              <p role="alert" className="font-bold empty:hidden">{problem}</p>
              {saved.length > 0 && <ul className="divide-y divide-line border-t border-line">{saved.map((a) => <li key={a.id} className="flex items-center justify-between"><span>{a.name}<span className="block text-sm text-muted">Saved {new Date(a.at).toLocaleDateString([], { day: "numeric", month: "short" })}{fix && distance(fix, a) > 4000 && `, ${awayText(a)}`}</span></span>
                <button aria-label={`Delete map: ${a.name}`} className="-mr-2 grid size-12 place-items-center text-muted" onClick={async () => { await removeArea(a.id); setSaved(areas()); }}><Trash2 size={20} /></button></li>)}</ul>}
              <p className="text-sm text-muted">Loading a map tells the map server, OpenFreeMap, roughly which area you're viewing. A saved area doesn't ask again.</p>
            </div>
          </section>

          <section>
            <h2 className="mb-2 text-xl font-bold">My places</h2>
            {mine.length > 0 && <ul className="mb-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
              {mine.map((p) => <li key={p.id} className="flex items-center gap-3 pl-3 pr-2">
                <button className="flex min-w-0 flex-1 items-center gap-3 py-3 text-left" onClick={() => { setChosen(pins.find((x) => x.id === p.id)!); scrollTo({ top: 0, behavior: "smooth" }); }}>
                  {p.avoid ? <span className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-bg"><TriangleAlert size={20} /></span> : <Arrow p={p} />}
                  <span className="min-w-0"><b className="block truncate">{p.name}</b><span className="text-sm text-muted">{p.avoid && "Avoid. "}{awayText(p)}</span></span></button>
                <button aria-label={`Remove ${p.name}`} className="grid size-12 place-items-center text-muted" onClick={() => { setSettings({ places: places.filter((x) => x.id !== p.id) }); if (chosen?.id === p.id) setChosen(null); }}><Trash2 size={20} /></button>
              </li>)}
            </ul>}
            <form onSubmit={mark} className="panel space-y-3">
              <div><label className="label" htmlFor="place">Name this place</label><input id="place" className="field" maxLength={40} value={label} onChange={(e) => setLabel(e.target.value)} placeholder={avoid ? "Dark lane behind the station" : "Hostel"} /></div>
              <div className="grid grid-cols-2 gap-2">
                {[["Safe place", false], ["Avoid", true]].map(([t, v]) => <button type="button" key={String(t)} aria-pressed={avoid === v} onClick={() => setAvoid(v as boolean)} className={avoid === v ? "btn-main" : "btn-quiet"}>{t}</button>)}
              </div>
              {canMap !== false && <button type="button" className="btn w-full !min-h-11 !py-1 underline" onClick={() => { setMarking(!marking); if (!marking) scrollTo({ top: 0, behavior: "smooth" }); }}><MapPinPlus size={18} />{marking ? "Use where I am instead" : "Pick a spot on the map instead"}</button>}
              {marking && <p className="text-sm">Drag the map until the pin is on the spot, then save.</p>}
              <button className="btn-main w-full" disabled={!spot || !label.trim()}>Save this place</button>
              <p className="text-sm text-muted">Only you can see these.</p>
            </form>
          </section>
        </div>
      </div>
    </Screen>
  );
}
