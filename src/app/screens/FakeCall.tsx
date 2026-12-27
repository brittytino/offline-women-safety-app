import { Phone, PhoneOff, User } from "lucide-react";
import { useEffect, useState } from "react";
import { clock, Screen } from "../ui";

/** Two-tone ringtone made in code, so nothing has to be downloaded. */
function ring() {
  const ctx = new AudioContext();
  const g = ctx.createGain();
  g.gain.value = 0;
  g.connect(ctx.destination);
  const osc = [440, 480].map((f) => { const o = ctx.createOscillator(); o.type = "triangle"; o.frequency.value = f; o.connect(g); o.start(); return o; });
  const beat = () => {
    const t = ctx.currentTime;
    for (const d of [0, 0.6]) { g.gain.setTargetAtTime(0.35, t + d, 0.02); g.gain.setTargetAtTime(0, t + d + 0.4, 0.02); }
    navigator.vibrate?.([400, 200, 400]);
  };
  beat();
  const i = setInterval(beat, 2400);
  return () => { clearInterval(i); navigator.vibrate?.(0); osc.forEach((o) => o.stop()); void ctx.close(); };
}

export function FakeCall() {
  const [name, setName] = useState("Appa");
  const [delay, setDelay] = useState(10);
  const [ringAt, setRingAt] = useState<number | null>(null);
  const [state, setState] = useState<"setup" | "waiting" | "ringing" | "talking">("setup");
  const [talkFrom, setTalkFrom] = useState(0);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (state === "setup" || state === "ringing") return;
    const t = setInterval(() => {
      setNow(Date.now());
      if (state === "waiting" && ringAt && Date.now() >= ringAt) setState("ringing");
    }, 250);
    return () => clearInterval(t);
  }, [state, ringAt]);
  useEffect(() => (state === "ringing" ? ring() : undefined), [state]);
  useEffect(() => {
    if (state === "setup") return;
    let l: WakeLockSentinel | undefined, gone = false;
    navigator.wakeLock?.request("screen").then((x) => (gone ? void x.release() : (l = x))).catch(() => {});
    return () => { gone = true; void l?.release(); };
  }, [state]);

  if (state === "waiting")
    return (
      // Looks like the phone is off. Tap to cancel.
      <button className="fixed inset-0 z-50 flex items-end justify-center bg-black pb-10 text-neutral-600" onClick={() => setState("setup")}>
        Ringing in {clock((ringAt ?? now) - now)}. Tap to cancel.
      </button>
    );
  if (state === "ringing" || state === "talking")
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-[#1b1f24] px-8 py-16 text-white">
        <div className="text-center">
          <span className="mx-auto mb-6 grid size-28 place-items-center rounded-full bg-[#38414b]"><User size={56} /></span>
          <h1 className="font-sans text-4xl">{name || "Unknown"}</h1>
          <p className="mt-2 text-lg text-white/70">{state === "ringing" ? "Incoming call" : clock(now - talkFrom)}</p>
        </div>
        <div className="flex w-full max-w-xs justify-around">
          <button aria-label={state === "ringing" ? "Decline" : "End call"} className="grid size-20 place-items-center rounded-full bg-[#d93025]" onClick={() => setState("setup")}><PhoneOff size={32} /></button>
          {state === "ringing" && <button aria-label="Answer" className="grid size-20 place-items-center rounded-full bg-[#1e8e3e]" onClick={() => { setTalkFrom(Date.now()); setNow(Date.now()); setState("talking"); }}><Phone size={32} /></button>}
        </div>
      </div>
    );
  return (
    <Screen title="Fake a call" back="#/app">
      <p className="text-muted">Your phone rings so you have a reason to leave. Keep the app open until it does.</p>
      <div><label className="label" htmlFor="who">Who is calling</label><input id="who" className="field" value={name} onChange={(e) => setName(e.target.value)} /></div>
      <fieldset><legend className="label">Ring in</legend>
        <div className="grid grid-cols-4 gap-2">
          {[[0, "Now"], [10, "10 s"], [60, "1 min"], [300, "5 min"]].map(([s, l]) => (
            <button key={s} aria-pressed={delay === s} className={`${delay === s ? "btn-main" : "btn-quiet"} px-1`} onClick={() => setDelay(s as number)}>{l}</button>
          ))}
        </div>
      </fieldset>
      <button className="btn-main w-full py-5 text-lg" onClick={() => { setNow(Date.now()); setRingAt(Date.now() + delay * 1000); setState(delay ? "waiting" : "ringing"); }}>{delay ? "Start" : "Ring now"}</button>
    </Screen>
  );
}
