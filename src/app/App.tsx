import { App as Native } from "@capacitor/app";
import { BookOpen, LogOut, Settings as Cog, Shield, Sparkles, Timer, Vault as VaultIcon } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { regionOf } from "@/data/helplines";
import { Train } from "@/game/Train";
import logo from "@/assets/logo.webp";
import { lockWhenHidden } from "@/lib/guard";
import { isNative, Safety } from "@/lib/native";
import { usePath } from "@/lib/router";
import { alerting, canAutoSend, startPolling, startSos, useSession } from "@/lib/session";
import { watchShake } from "@/lib/shake";
import { getSettings, useSettings } from "@/lib/store";
import { Intro } from "./Intro";
import { Licences } from "./screens/Licences";
import { Card } from "./screens/Card";
import { Report } from "./screens/Report";
import { Calculator } from "./screens/Calculator";
import { FakeCall } from "./screens/FakeCall";
import { Help } from "./screens/Help";
import { Home } from "./screens/Home";
import { Onboarding } from "./screens/Onboarding";
import { Settings } from "./screens/Settings";
import { Calm } from "./screens/Calm";
import { Near } from "./screens/Near";
import { Countdown, SosActive } from "./screens/Sos";
import { Trip } from "./screens/Trip";
import { Vault } from "./screens/Vault";

const tabs = [
  { id: "", label: "SOS", icon: Shield },
  { id: "trip", label: "Check-in", icon: Timer },
  { id: "train", label: "Train", icon: Sparkles },
  { id: "help", label: "Help", icon: BookOpen },
  { id: "vault", label: "Vault", icon: VaultIcon },
];

export default function SafetyApp() {
  const [, tab = "", id] = usePath();
  const s = useSettings();
  const live = useSession();
  const [hidden, setHidden] = useState(s.disguise);
  const [cover, setCover] = useState(false);
  const [counting, setCounting] = useState(false);
  const [lockedAt, setLockedAt] = useState(0);

  useEffect(startPolling, []);
  useEffect(() => lockWhenHidden(() => {
    setLockedAt(Date.now());
    if (getSettings().disguise) setHidden(true);
  }), []);
  useEffect(() => { window.scrollTo(0, 0); }, [tab, id]);
  useEffect(() => { document.title = s.disguise || cover ? "Calculator" : "SHE"; }, [s.disguise, cover]);

  useEffect(() => {
    if (!isNative) return;
    void Safety.setSecureScreen({ on: getSettings().disguise });
    // The launcher shortcut must work on both a cold and a warm start.
    const check = () => void Safety.launchAction().then((r) => r.action === "sos" && setCounting(true));
    check();
    const onShow = () => { if (!document.hidden) check(); };
    document.addEventListener("visibilitychange", onShow);
    window.addEventListener("focus", check);
    const back = Native.addListener("backButton", ({ canGoBack }) => (canGoBack ? window.history.back() : void Native.exitApp()));
    return () => {
      document.removeEventListener("visibilitychange", onShow);
      window.removeEventListener("focus", check);
      void back.then((h) => h.remove());
    };
  }, []);

  // Only while SHE itself is showing: in disguise a red countdown would give it away.
  const canShake = s.shakeSos && s.onboarded && !hidden && !cover && !alerting(live);
  useEffect(() => (canShake ? watchShake(() => setCounting(true)) : undefined), [canShake]);

  const quickExit = useCallback(() => {
    if (isNative) return void Safety.exit();
    if (navigator.onLine) window.location.replace("https://en.wikipedia.org/wiki/Main_Page");
    else setCover(true);
  }, []);

  const quietSos = async () => {
    if (await canAutoSend()) {
      if (await startSos({ silent: true })) navigator.vibrate?.([80, 120, 80]);
    } else {
      setHidden(false); // A person has to press send, so the message screen must show.
      setCounting(true);
    }
  };

  if (counting) return <Countdown onCancel={() => setCounting(false)} onFire={() => { setCounting(false); void startSos(); }} />;
  if (hidden || cover)
    return <Calculator emergency={regionOf(s.region).emergency} onSos={quietSos} onUnlock={() => { setHidden(false); setCover(false); setLockedAt(Date.now()); }} />;
  if (alerting(live)) return <SosActive />;
  if (!s.onboarded) return <Onboarding />;

  // Levels fill the screen; their own header keeps SOS in reach.
  const here = tabs.findIndex((t) => t.id === tab);
  const playing = tab === "train" && !!id;

  return (
    <div className={`flex min-h-dvh flex-col ${playing ? "" : "md:pl-28"}`}>
      <Intro />
      {!playing && <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 pt-3 md:px-8">
        <a href="#/app" className="flex min-h-12 items-center gap-2 font-display text-xl font-extrabold"><img src={logo} alt="" width={36} height={36} className="size-9" />SHE</a>
        <div className="flex items-center">
          <button onClick={quickExit} className="flex min-h-12 items-center gap-2 px-2 font-bold text-muted"><LogOut size={18} />Quick exit</button>
          <a href="#/app/settings" aria-label="Settings" aria-current={tab === "settings" ? "page" : undefined} className="-mr-3 grid size-12 place-items-center rounded-xl text-muted"><Cog size={22} /></a>
        </div>
      </header>}
      <main key={tab} className={`mx-auto flex w-full max-w-5xl flex-1 flex-col md:px-4 md:pb-6 ${playing ? "pt-4" : "pb-20"}`}>
        {tab === "trip" ? <Trip /> : tab === "help" ? <Help id={id} /> : tab === "vault" ? <Vault lockedAt={lockedAt} />
          : tab === "settings" ? <Settings /> : tab === "call" ? <FakeCall /> : tab === "train" ? <Train id={id} onSos={() => setCounting(true)} /> : tab === "near" ? <Near /> : tab === "calm" ? <Calm /> : tab === "card" ? <Card /> : tab === "report" ? <Report /> : tab === "licences" ? <Licences /> : <Home onSos={() => setCounting(true)} />}
      </main>
      {!playing && <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:inset-y-0 md:right-auto md:w-28 md:border-r md:border-t-0">
        <ul className="relative mx-auto grid max-w-lg grid-cols-5 md:h-full md:grid-cols-1 md:content-center">
          {here >= 0 && <li aria-hidden className="nav-light" style={{ "--i": here } as React.CSSProperties} />}
          {tabs.map(({ id: t, label, icon: Icon }) => {
            const on = tab === t;
            return <li key={label}><a href={`#/app${t && `/${t}`}`} aria-current={on ? "page" : undefined}
              className={`relative flex h-[4.25rem] flex-col items-center justify-center gap-1 text-xs font-bold md:h-20 ${on ? "text-ink" : "text-muted"}`}>
              <span className={`grid h-8 w-14 place-items-center transition-transform duration-300 ${on ? "-translate-y-0.5 text-petrol" : ""}`}><Icon size={21} /></span>{label}</a></li>;
          })}
        </ul>
      </nav>}
    </div>
  );
}
