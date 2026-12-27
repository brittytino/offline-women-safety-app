import { Check, Footprints, Lock, Play, Star } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Mini3D } from "@/components/Mini3D";
import { useSettings } from "@/lib/store";
import * as vault from "@/lib/vault";
import { Drill } from "./Drill";
import { allLevels, roads, type Level } from "./levels";
import { NightWalk } from "./NightWalk";
import { Quiz } from "./Quiz";
import { award, glows, hats, levelOf, pointsFor, setGame, titleOf, useGame } from "./state";

export function Train({ id, onSos }: { id?: string; onSos: () => void }) {
  if (id === "walk") return <NightWalk onSos={onSos} />;
  const level = allLevels.find((l) => l.id === id);
  if (level?.kind === "quiz") return <Quiz key={level.id} level={level} onSos={onSos} />;
  if (level?.kind === "drill") return <Drill />;
  return <Road />;
}

const ROW = 132, SIGN = 84;

function Road() {
  const g = useGame();
  const s = useSettings();
  const [open, setOpen] = useState<string | null>(null);
  const [pin, setPin] = useState(false);
  const here = useRef<HTMLDivElement>(null);
  useEffect(() => { void vault.hasPin().then(setPin); }, []);
  // Real setup steps complete themselves once they're true.
  useEffect(() => {
    for (const l of allLevels) if (l.kind === "do" && !g.stars[l.id] && l.done(s, pin)) award(l.id, 3);
  }, [g.stars, s, pin]);

  const rows = useMemo(() => {
    let y = 0, n = 0;
    const signs: { name: string; y: number }[] = [], stops: { level: Level; x: number; y: number }[] = [];
    for (const r of roads) {
      const levels = r.levels.filter((l) => !(l.kind === "quiz" && l.india) || s.region === "IN");
      signs.push({ name: r.name, y });
      y += SIGN;
      for (const level of levels) { stops.push({ level, x: 50 + Math.sin(n++ * 1.15 + 0.4) * 27, y: y + ROW / 2 }); y += ROW; }
    }
    return { signs, stops, height: y };
  }, [s.region]);

  const { stops, signs, height } = rows;
  const at = stops.findIndex((x) => !g.stars[x.level.id]);
  const current = at === -1 ? stops.length - 1 : at;
  const d = stops.map((p, i) => {
    if (!i) return `M ${p.x} ${p.y}`;
    const a = stops[i - 1], m = (a.y + p.y) / 2;
    return `C ${a.x} ${m}, ${p.x} ${m}, ${p.x} ${p.y}`;
  });
  const level = levelOf(g.points), base = pointsFor(level), goal = pointsFor(level + 1);
  const doneCount = stops.filter((x) => g.stars[x.level.id]).length;

  return (
    <div className="w-full px-4 pb-8 pt-2">
      <div className="grid items-start gap-6 lg:grid-cols-[22rem_1fr] lg:gap-12">
        <div className="stagger space-y-4 lg:sticky lg:top-4">
          <section className="relative overflow-hidden rounded-3xl bg-petrol p-5 text-[#e9f1ef]">
            <div className="absolute -right-10 -top-10 size-56 rounded-full blur-3xl" style={{ background: `${glows.find((x) => x.id === g.glow)?.hex}66` }} />
            <div className="relative flex items-center gap-2">
              <div className="flex-1">
                <h1 className="text-3xl font-extrabold">{titleOf(level)}</h1>
                <p className="text-[#c5d8d8]">Level {level} · {doneCount} of {stops.length} done</p>
                <div className="mt-4 h-3 overflow-hidden rounded-full bg-black/35" role="progressbar" aria-label="Light to next level" aria-valuemin={0} aria-valuemax={goal - base} aria-valuenow={g.points - base}><div className="h-full rounded-full bg-lamp transition-[width] duration-700" style={{ width: `${((g.points - base) / (goal - base)) * 100}%` }} /></div>
                <p className="mt-1 text-sm text-[#c5d8d8]">{goal - g.points} light until Mini grows</p>
              </div>
              <Mini3D mood="hello" follow className="size-36 shrink-0" />
            </div>
          </section>
          <a href="#/app/train/walk" className="walk-card relative flex min-h-32 items-end justify-between overflow-hidden rounded-3xl p-5 text-white">
            <span className="relative"><b className="block font-display text-3xl font-extrabold">Night Walk</b><span>{g.best ? `Best: ${g.best} lights` : "A 3D game. Carry the light home."}</span></span>
            <span className="relative grid size-14 shrink-0 place-items-center rounded-full bg-lamp text-petrol"><Play className="ml-1 fill-current" /></span>
          </a>
          <details className="panel group">
            <summary className="cursor-pointer list-none font-bold [&::-webkit-details-marker]:hidden">Dress up Mini <span className="float-right text-muted group-open:hidden">Open</span></summary>
            <div className="mt-4 space-y-4">
              <div className="flex gap-3" role="group" aria-label="Glow colour">
                {glows.map((x) => { const ok = level >= x.level; return <button key={x.id} disabled={!ok} aria-pressed={g.glow === x.id} aria-label={ok ? x.name : `${x.name}, unlocks at level ${x.level}`} onClick={() => setGame({ glow: x.id })}
                  className={`grid size-12 place-items-center rounded-full text-petrol ${g.glow === x.id ? "ring-4 ring-ink ring-offset-2 ring-offset-surface" : ""} ${ok ? "" : "opacity-40"}`} style={{ background: x.hex }}>{ok ? null : <Lock size={18} />}</button>; })}
              </div>
              <div className="grid grid-cols-2 gap-2" role="group" aria-label="Outfit">
                {hats.map((x) => { const ok = level >= x.level; return <button key={x.id} disabled={!ok} aria-pressed={g.hat === x.id} onClick={() => setGame({ hat: x.id })} className={`${g.hat === x.id ? "btn-main" : "btn-quiet"} px-2 text-sm`}>{ok ? x.name : `${x.name} · level ${x.level}`}</button>; })}
              </div>
            </div>
          </details>
        </div>

        <div className="relative mx-auto w-full max-w-md" style={{ height }}>
          <svg aria-hidden className="absolute inset-0 size-full" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none">
            <path d={d.join(" ")} fill="none" className="stroke-line" strokeWidth="26" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            {current > 0 && <path d={d.slice(0, current + 1).join(" ")} pathLength={1} fill="none" className="road-lit stroke-lamp" strokeWidth="10" strokeLinecap="round" vectorEffect="non-scaling-stroke" />}
          </svg>
          {signs.map((x) => <h2 key={x.name} className="absolute inset-x-0 z-10 flex justify-center" style={{ top: x.y + 14 }}><span className="rounded-lg bg-ink px-4 py-2 text-lg font-bold text-bg">{x.name}</span></h2>)}
          {stops.map(({ level: l, x, y }, i) => {
            const stars = g.stars[l.id] ?? 0, now = i === current && at !== -1;
            const inside = <span className={`stop ${stars ? "stop-done" : now ? "stop-now" : ""}`}>{stars ? <Check size={30} strokeWidth={3} /> : l.kind === "do" ? <Footprints size={28} /> : <Play size={26} className="ml-0.5 fill-current" />}</span>;
            const label = `${l.title}${stars ? `, ${stars} of 3 stars` : ""}`;
            return (
              <div key={l.id} ref={now ? here : undefined} className="absolute z-20 flex w-40 -translate-x-1/2 -translate-y-9 flex-col items-center text-center" style={{ left: `${x}%`, top: y }}>
                {l.kind === "do" ? <button aria-label={label} aria-expanded={open === l.id} onClick={() => setOpen(open === l.id ? null : l.id)}>{inside}</button> : <a aria-label={label} href={`#/app/train/${l.id}`}>{inside}</a>}
                <span className="mt-2 rounded-md bg-bg/90 px-1.5 text-sm font-bold leading-tight">{l.title}</span>
                {stars > 0 && l.kind !== "do" && <span className="flex" aria-hidden>{[0, 1, 2].map((k) => <Star key={k} size={14} className={k < stars ? "fill-lamp text-lamp" : "text-line"} />)}</span>}
                {l.kind === "do" && open === l.id && (
                  <div className="screen-in panel absolute top-[6.4rem] z-30 w-64 space-y-3 text-left shadow-xl" style={{ translate: `${(50 - x) * 0.9}% 0` }}>
                    <p>{stars ? "Done. Nice work." : l.text}</p>
                    {!stars && <a className="btn-main w-full" href={`#/app/${l.go}`}>{l.label}</a>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
