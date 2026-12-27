import { useEffect, useState } from "react";
import { extend, startCheckin, stop, useSession } from "@/lib/session";
import { isNative } from "@/lib/native";
import { useSettings } from "@/lib/store";
import { clock, Screen } from "../ui";

const presets = [15, 30, 60, 120];

export function Trip() {
  const live = useSession();
  const { contacts, places } = useSettings();
  const [to, setTo] = useState(() => sessionStorage.getItem("she.to") ?? "");
  useEffect(() => sessionStorage.removeItem("she.to"), []);
  const [ride, setRide] = useState("");
  const [minutes, setMinutes] = useState(30);
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, []);

  if (live.mode === "checkin" && live.deadline) {
    const left = live.deadline - now;
    const total = live.deadline - (live.startedAt ?? now);
    const r = 104, c = 2 * Math.PI * r;
    return (
      <Screen title="Check-in timer">
        <div className="relative mx-auto grid size-64 place-items-center">
          <svg viewBox="0 0 240 240" className="absolute inset-0 -rotate-90" aria-hidden>
            <circle cx="120" cy="120" r={r} fill="none" strokeWidth="12" className="stroke-line" />
            <circle cx="120" cy="120" r={r} fill="none" strokeWidth="12" strokeLinecap="round" className="stroke-lamp"
              strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(0, Math.min(1, left / total)))} />
          </svg>
          <p className="font-display text-5xl font-bold tabular-nums" role="timer">{clock(left)}</p>
        </div>
        <p className="text-center">{live.manual
          ? "Keep this page open. When time runs out, a siren sounds and your message is ready to send."
          : <>If you don't check in, we text {contacts.map((x) => x.name).join(", ")}. You can close the app.</>}</p>
        <button className="btn-main w-full py-5 text-lg" onClick={() => stop({ tellContacts: false })}>I've arrived safely</button>
        <button className="btn-quiet w-full" onClick={() => extend(15)}>Add 15 minutes</button>
      </Screen>
    );
  }

  const start = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contacts.length) return setError("Add a contact in Settings first, so there's someone to text.");
    if (!(minutes >= 1 && minutes <= 720)) return setError("Choose between 1 minute and 12 hours.");
    try { await startCheckin({ to, ride, minutes }); setError(""); } catch (x) { setError(`The timer didn't start: ${x instanceof Error ? x.message : x}`); }
  };
  return (
    <Screen title="Check-in timer">
      <p className="text-muted">Going somewhere? If you don't tap "I've arrived" in time, your contacts get your trip details and location.</p>
      <form onSubmit={start} className="space-y-4">
        <div><label className="label" htmlFor="to">Where are you going?</label>
          <input id="to" className="field" value={to} onChange={(e) => setTo(e.target.value)} placeholder="Home from Gandhipuram bus stand" />
          {places.some((p) => !p.avoid) && <div className="mt-2 flex flex-wrap gap-2">{places.filter((p) => !p.avoid).slice(0, 4).map((p) => <button type="button" key={p.id} onClick={() => setTo(p.name)} className="min-h-11 rounded-full border border-line bg-surface px-4 font-bold">{p.name}</button>)}</div>}</div>
        <div><label className="label" htmlFor="ride">Vehicle number, or who you're with</label>
          <input id="ride" className="field" value={ride} onChange={(e) => setRide(e.target.value)} placeholder="Auto, TN 38 AB 1234" /></div>
        <fieldset><legend className="label">Alert them after</legend>
          <div className="grid grid-cols-4 gap-2">
            {presets.map((m) => <button type="button" key={m} aria-pressed={minutes === m} onClick={() => setMinutes(m)}
              className={`${minutes === m ? "btn-main" : "btn-quiet"} px-1`}>{m < 60 ? `${m} min` : `${m / 60} hr`}</button>)}
          </div>
          <label className="mt-3 flex items-center gap-3">Or minutes: <input className="field !w-28" type="number" inputMode="numeric" min={1} max={720} value={minutes || ""} onChange={(e) => setMinutes(Number(e.target.value))} /></label>
        </fieldset>
        <p role="alert" className="font-bold text-sos empty:hidden dark:text-lamp">{error}</p>
        <button className="btn-main w-full py-5 text-lg">Start timer</button>
        {!isNative && <p className="text-sm text-muted">In a browser this page must stay open. The Android app keeps timing with the screen off.</p>}
      </form>
    </Screen>
  );
}
