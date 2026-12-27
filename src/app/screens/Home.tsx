import { BellRing, FileText, HandHeart, Map, PhoneCall, PhoneIncoming, Timer, Wind } from "lucide-react";
import { Mini3D } from "@/components/Mini3D";
import { regionOf } from "@/data/helplines";
import { isNative } from "@/lib/native";
import { sirenOff, sirenOn, useSiren } from "@/lib/siren";
import { useSession } from "@/lib/session";
import { useSettings } from "@/lib/store";
import { Fireflies } from "../Intro";
import { CallLink } from "../ui";

const part = (h: number) => (h < 5 ? "Hello" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening");

export function Home({ onSos }: { onSos: () => void }) {
  const s = useSettings();
  const siren = useSiren();
  const live = useSession();
  const { emergency } = regionOf(s.region);
  const names = s.contacts.map((c) => c.name);
  const hour = new Date().getHours();
  const timing = live.mode === "checkin";
  const tile = "group flex flex-col items-center gap-2 rounded-2xl py-2 text-center text-sm font-bold leading-tight transition-transform active:scale-90";
  const dot = (tone: string, on = false) => `tile-dot grid size-14 place-items-center rounded-[1.15rem] md:size-16 ${on ? "bg-lamp text-petrol" : tone}`;
  return (
    <div className="screen-in relative isolate grid flex-1 content-center items-center gap-6 px-4 pb-6 lg:grid-cols-2 lg:gap-14">
      <Fireflies />
      <div className="flex flex-col items-center gap-8">
        <div className="flex w-full max-w-md items-center gap-1">
          <Mini3D mood={names.length ? "hello" : "sleep"} follow className="size-28 shrink-0 cursor-pointer md:size-36 [@media(max-height:640px)]:size-20" />
          <div className="bubble panel relative flex-1 !p-3.5">
            <p className="font-display text-lg font-bold">{part(hour)}{s.name && `, ${s.name}`}</p>
            <p>{names.length ? <>Tap SOS and I'll {isNative ? "text" : "write a text to"} <b>{names.join(", ")}</b>.</> : <>I don't know who to text yet. <a className="font-bold underline" href="#/app/settings">Choose contacts</a></>}</p>
            {names.length > 0 && !timing && (hour >= 19 || hour < 5) && <a className="mt-1 inline-block font-bold text-lamp-ink underline" href="#/app/trip">Heading out? Start a timer</a>}
          </div>
        </div>
        <div className="relative grid size-52 place-items-center md:size-72 [@media(max-height:700px)]:size-40">
          <span className="sos-ring absolute inset-0 rounded-full bg-sos" />
          <span className="sos-ring absolute inset-0 rounded-full bg-sos" />
          <button onClick={onSos} aria-label="Send SOS" className="sos-btn relative size-full rounded-full font-display text-6xl font-extrabold text-white md:text-7xl">SOS</button>
        </div>
      </div>
      <div className="stagger mt-2 grid grid-cols-4 gap-x-1 gap-y-3 lg:rounded-3xl lg:border lg:border-line lg:bg-surface lg:p-6">
        <CallLink number={emergency} className={tile}><span className={dot("bg-sos text-white")}><PhoneCall /></span>Call {emergency}</CallLink>
        <button className={tile} aria-pressed={siren} onClick={() => (siren ? sirenOff() : void sirenOn())}><span className={`${dot("bg-surface border border-line", siren)} ${siren ? "ringing" : ""}`}><BellRing /></span>{siren ? "Stop siren" : "Loud siren"}</button>
        <a href="#/app/near" className={tile}><span className={dot("bg-surface border border-line")}><Map /></span>Map</a>
        <a href="#/app/trip" className={tile}><span className={dot("bg-surface border border-line", timing)}><Timer /></span>{timing ? "Timer is on" : "Check-in timer"}</a>
        <a href="#/app/card" className={tile}><span className={dot("bg-surface border border-line")}><HandHeart /></span>Show for help</a>
        <a href="#/app/call" className={tile}><span className={dot("bg-surface border border-line")}><PhoneIncoming /></span>Fake a call</a>
        <a href="#/app/report" className={tile}><span className={dot("bg-surface border border-line")}><FileText /></span>Write a complaint</a>
        <a href="#/app/calm" className={tile}><span className={dot("bg-surface border border-line")}><Wind /></span>Breathe</a>
      </div>
    </div>
  );
}
