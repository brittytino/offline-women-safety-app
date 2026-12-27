import { ArrowLeft, ArrowRight, Volume2, VolumeX, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { MiniImage } from "@/components/MiniImage";
import { can3D } from "@/lib/native";
import { play, setSound, soundOn } from "./fx";
import { Result } from "./Result";
import type { Run } from "./run";
import { finishRun, getGame, glows } from "./state";

export function NightWalk({ onSos }: { onSos: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const run = useRef<Run>();
  const touch = useRef<number | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "run" | "broken">("loading");
  const [hud, setHud] = useState({ lights: 0, lantern: 1, way: 0 });
  const [end, setEnd] = useState<{ lights: number; home: boolean; gained: number } | null>(null);
  const [flash, setFlash] = useState(0);
  const [sound, setS] = useState(soundOn());
  const over = end !== null;

  useEffect(() => {
    if (over) return;
    let gone = false;
    can3D().then((ok) => { if (!ok) throw new Error("3D is off"); return import("./run"); }).then(({ createRun }) => {
      if (gone || !canvas.current) return;
      const g = getGame();
      run.current = createRun(canvas.current, { glow: glows.find((x) => x.id === g.glow)?.hex, hat: g.hat }, {
        hud: setHud,
        pick: () => play("pick"),
        hit: () => { play("bad"); setFlash((f) => f + 1); },
        end: (r) => setEnd({ ...r, gained: finishRun(r.lights) }),
      });
      setState("ready");
    }).catch(() => setState("broken"));
    const key = (e: KeyboardEvent) => { if (e.key === "ArrowLeft") run.current?.steer(-1); if (e.key === "ArrowRight") run.current?.steer(1); };
    const hide = () => { if (document.hidden) { run.current?.pause(true); setState((s) => (s === "run" ? "ready" : s)); } };
    window.addEventListener("keydown", key);
    document.addEventListener("visibilitychange", hide);
    return () => {
      gone = true;
      run.current?.dispose(); run.current = undefined;
      window.removeEventListener("keydown", key);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [over]);

  if (end)
    return <Result gained={end.gained} title={end.home ? "You're home!" : "The lantern went out"} onAgain={() => { setEnd(null); setState("loading"); setHud({ lights: 0, lantern: 1, way: 0 }); }}
      text={end.home ? `You brought ${end.lights} lights home. Best so far: ${getGame().best}.` : `You gathered ${end.lights} lights. Best so far: ${getGame().best}. Mini is ready when you are.`} />;

  const resuming = hud.way > 0;
  const begin = () => { if (resuming) run.current?.pause(false); else run.current?.start(); setState("run"); };
  return (
    <div className="fixed inset-0 z-50 touch-none select-none overflow-hidden bg-[#0f2b33] text-white"
      onPointerDown={(e) => { touch.current = e.clientX; }}
      onPointerUp={(e) => {
        if (touch.current === null || (e.target as HTMLElement).closest("button,a")) return;
        const d = e.clientX - touch.current;
        touch.current = null;
        // Swipe, or just tap the side you want.
        run.current?.steer(Math.abs(d) > 24 ? (d > 0 ? 1 : -1) : e.clientX > innerWidth / 2 ? 1 : -1);
      }}>
      <canvas ref={canvas} className="absolute inset-0 size-full" aria-label="Night Walk game" />
      {flash > 0 && <div key={flash} className="hit pointer-events-none absolute inset-0 bg-[#0a1c22]" />}
      <div className="absolute inset-x-0 top-0 space-y-3 p-4 pt-[max(1rem,env(safe-area-inset-top))]">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <a href="#/app/train" aria-label="Leave game" className="grid size-11 place-items-center rounded-full bg-[#0f2b33]/80"><X /></a>
          <span className="font-display text-3xl font-extrabold tabular-nums" aria-label={`${hud.lights} lights`}>{hud.lights}</span>
          <span className="flex-1" />
          <button aria-label={sound ? "Sound off" : "Sound on"} className="grid size-11 place-items-center rounded-full bg-[#0f2b33]/80" onClick={() => { setSound(!sound); setS(!sound); }}>{sound ? <Volume2 /> : <VolumeX />}</button>
          <button className="btn-sos !min-h-11 px-4 py-2" onClick={() => { run.current?.pause(true); onSos(); }}>SOS</button>
        </div>
        <div className="mx-auto max-w-3xl space-y-1.5">
          <div className="h-3 overflow-hidden rounded-full bg-black/40" role="meter" aria-label="Lantern" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(hud.lantern * 100)}><div className={`h-full rounded-full transition-[width] duration-100 ${hud.lantern < 0.3 ? "bg-[#ff7a59]" : "bg-lamp"}`} style={{ width: `${hud.lantern * 100}%` }} /></div>
          <div className="h-1 overflow-hidden rounded-full bg-black/40"><div className="h-full bg-white/70" style={{ width: `${hud.way * 100}%` }} /></div>
        </div>
      </div>
      {state !== "run" && (
        <div className="absolute inset-0 grid place-items-center bg-[#0f2b33]/60 p-6">
          <div className="stagger flex max-w-sm flex-col items-center gap-4 text-center">
            <MiniImage mood="hello" className="bob size-32" />
            <h1 className="text-5xl font-extrabold">Night Walk</h1>
            {state === "broken" ? <><p>This phone can't draw 3D games. Everything else in SHE still works.</p><a className="btn-main" href="#/app/train">Back to training</a></> : <>
              <p className="text-lg text-[#c5d8d8]">Gather lights to keep Mini's lantern glowing until you're home. Steer around puddles and roadworks.</p>
              <p className="flex items-center gap-3 font-bold"><ArrowLeft />Swipe or tap a side<ArrowRight /></p>
              <button className="btn-main w-full py-4 text-xl" disabled={state === "loading"} onClick={begin}>{state === "loading" ? "Loading" : resuming ? "Keep walking" : "Start walking"}</button></>}
          </div>
        </div>
      )}
    </div>
  );
}
