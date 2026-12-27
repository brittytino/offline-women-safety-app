import { BellRing, Check, Loader2, MapPin, PhoneCall, RotateCw, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { regionOf } from "@/data/helplines";
import { expectAway } from "@/lib/guard";
import { mapLink, smsHref, withFix } from "@/lib/message";
import { stop, useSession } from "@/lib/session";
import { sirenOff, sirenOn, useSiren } from "@/lib/siren";
import { useSettings } from "@/lib/store";
import { MiniImage } from "@/components/MiniImage";
import { CallLink } from "../ui";

export function Countdown({ onFire, onCancel }: { onFire: () => void; onCancel: () => void }) {
  const [n, setN] = useState(3);
  const fire = useRef(onFire);
  fire.current = onFire;
  useEffect(() => {
    navigator.vibrate?.(120);
    if (n === 0) return fire.current();
    const t = setTimeout(() => setN(n - 1), 1000);
    return () => clearTimeout(t);
  }, [n]);
  return (
    <div role="alertdialog" aria-label="Sending SOS" className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-sos p-6 text-white">
      <p className="pt-8 text-xl font-bold">Sending SOS in</p>
      <p aria-live="assertive" className="font-display text-[11rem] font-extrabold leading-none">{n}</p>
      <div className="w-full max-w-md space-y-3">
        <button autoFocus className="btn w-full bg-white py-6 text-xl text-petrol" onClick={onCancel}>Cancel</button>
        <button className="btn w-full border border-white/60" onClick={() => fire.current()}>Send now</button>
      </div>
    </div>
  );
}

export function SosActive() {
  const live = useSession();
  const s = useSettings();
  const siren = useSiren();
  const [ending, setEnding] = useState(false);
  const { emergency } = regionOf(s.region);
  const phones = s.contacts.map((c) => c.phone);
  const nameOf = (n: string) => s.contacts.find((c) => c.phone === n)?.name ?? n;
  const sends = live.sends ?? [];
  const sent = sends.filter((x) => x.state === "sent").length;

  const heading = live.manual ? (phones.length ? "Send your message" : "Get help")
    : sent === sends.length && sent > 0 ? "Your contacts have been texted"
    : sent > 0 ? "Some contacts have been texted" : "Sending to your contacts";

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg relative flex-col gap-4 px-4 py-6">
      <MiniImage mood="alert" className="absolute right-3 top-2 size-20" />
      <p className="font-bold text-sos dark:text-lamp">{live.mode === "checkin" ? "You didn't check in" : "SOS is on"}</p>
      <h1 className="pr-20 text-4xl font-bold" aria-live="polite">{heading}</h1>

      {live.manual && phones.length > 0 && (
        <div className="panel space-y-3">
          <p>Your text is ready. Open it and press send. It needs mobile signal, not internet.</p>
          <a className="btn-sos w-full py-5 text-lg" onClick={() => expectAway()} href={smsHref(phones, withFix(live.text ?? "SOS", live.fix ?? null))}><Send size={22} />Open text message</a>
        </div>
      )}
      {live.manual && phones.length === 0 && <p className="panel">You haven't added any contacts, so nobody has been texted. Call {emergency} now if you're in danger.</p>}

      {!live.manual && (
        <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
          {sends.map((x) => (
            <li key={x.number} className="flex items-center gap-3 p-4">
              {x.state === "sent" ? <Check /> : x.state === "failed" ? <RotateCw /> : <Loader2 className="animate-spin" />}
              <span><b className="block">{nameOf(x.number)}</b>
                <span className="text-sm text-muted">{x.state === "sent" ? "Text sent" : x.state === "failed" ? "No signal or credit. Trying again every 30 seconds." : "Sending"}</span></span>
            </li>
          ))}
        </ul>
      )}

      <p className="flex items-start gap-2 text-muted"><MapPin className="shrink-0" size={20} />
        {live.fix ? <span>Location found, within {live.fix.accuracy} m. <a className="underline" href={mapLink(live.fix)} target="_blank" rel="noreferrer" onClick={() => expectAway()}>{live.fix.lat.toFixed(5)}, {live.fix.lng.toFixed(5)}</a></span>
          : <span>Looking for your location. Near a window or outside is faster.</span>}
      </p>

      <CallLink number={emergency} className="btn-sos w-full py-5 text-lg"><PhoneCall />Call {emergency}</CallLink>
      <button className={siren ? "btn-main w-full" : "btn-quiet w-full"} aria-pressed={siren} onClick={() => (siren ? sirenOff() : void sirenOn())}><BellRing />{siren ? "Stop siren" : "Loud siren"}</button>

      <div className="mt-auto pt-4">
        {!ending ? <button className="btn-quiet w-full" onClick={() => setEnding(true)}>I'm safe, end this</button> : (
          <div className="panel space-y-3">
            <p className="font-bold">End the alert?</p>
            {!live.manual && <button className="btn-main w-full" onClick={() => stop({ tellContacts: true })}>End and text "I am safe now"</button>}
            <button className="btn-quiet w-full" onClick={() => stop({ tellContacts: false })}>{live.manual ? "End" : "End without texting"}</button>
            <button className="btn w-full" onClick={() => setEnding(false)}>Keep it on</button>
          </div>
        )}
      </div>
    </main>
  );
}
