import { useEffect, useState } from "react";
import { regionOf, regions } from "@/data/helplines";
import { isNative, Safety } from "@/lib/native";
import { setSettings, useSettings } from "@/lib/store";
import { forgetMaps } from "@/lib/osm";
import * as vault from "@/lib/vault";
import { useTheme } from "@/components/theme-provider";
import logo from "@/assets/logo.webp";
import { Contacts } from "../Contacts";
import { Permissions } from "../Permissions";
import { Screen, Switch } from "../ui";

const H = ({ children }: { children: string }) => <h2 className="mb-2 text-xl font-bold">{children}</h2>;

export function Settings() {
  const s = useSettings();
  const { theme, setTheme } = useTheme();
  const [pinSet, setPinSet] = useState(false);
  const [test, setTest] = useState("");
  const [tile, setTile] = useState("");
  const [wipe, setWipe] = useState(false);
  useEffect(() => { void vault.hasPin().then(setPinSet); }, []);

  const disguise = async (on: boolean) => {
    setSettings({ disguise: on });
    if (isNative) { await Safety.setSecureScreen({ on }); await Safety.setDisguise({ on }); }
  };
  const sendTest = async () => {
    const results = await Promise.all(s.contacts.map((c) => Safety.sendTest({
      number: c.phone, text: `Hi, this is a test from ${s.name || "my"} safety app. I added you as an emergency contact. No action needed.`,
    })));
    setTest(results.every((r) => r.ok) ? "Test handed to your phone. Ask your contacts if it arrived." : "Your phone refused the text. Check SMS permission, signal and SIM.");
  };
  const wipeAll = async () => {
    if (s.disguise) await disguise(false);
    await vault.destroy();
    await forgetMaps();
    localStorage.clear();
    window.location.hash = "/app";
    window.location.reload();
  };

  return (
    <Screen title="Settings">
      <section><H>Emergency contacts</H><Contacts />
        {isNative && s.contacts.length > 0 && <div className="mt-3 space-y-2"><button className="btn-quiet w-full" onClick={sendTest}>Send everyone a test text</button><p role="status">{test}</p></div>}
      </section>
      <section><H>Your SOS message</H>
        <div className="panel space-y-3">
          <div><label className="label" htmlFor="s-name">Your name</label><input id="s-name" className="field" value={s.name} onChange={(e) => setSettings({ name: e.target.value })} /></div>
          <div><label className="label" htmlFor="s-note">What it should say</label><textarea id="s-note" rows={3} maxLength={200} className="field" value={s.note} placeholder="I need help now. Please call me, and call the police if I don't answer." onChange={(e) => setSettings({ note: e.target.value })} />
            <p className="mt-1 text-sm text-muted">Your location is added automatically.</p></div>
          {isNative && <label className="block"><span className="label">Text a new location</span>
            <select className="field" value={s.updateMinutes} onChange={(e) => setSettings({ updateMinutes: Number(e.target.value) })}>
              <option value={2}>Every 2 minutes</option><option value={5}>Every 5 minutes</option><option value={15}>Every 15 minutes</option><option value={0}>Only once</option></select>
            <span className="mt-1 block text-sm text-muted">Up to 24 updates. Your SMS charges apply.</span></label>}
          <Switch label="Shake to send SOS" hint="Shake hard while SHE is open. You get 3 seconds to cancel. Off while disguised." on={s.shakeSos} onChange={(v) => setSettings({ shakeSos: v })} />
          <Switch label="Siren with SOS" hint="Leave off if noise could put you in more danger." on={s.sirenOnSos} onChange={(v) => setSettings({ sirenOnSos: v })} />
        </div>
      </section>
      <section><H>Hide this app</H>
        <div className="panel space-y-3">
          <Switch label="Disguise as a calculator" disabled={!pinSet && !s.disguise} on={s.disguise} onChange={disguise}
            hint={isNative ? "Changes the icon and name, and opens as a working calculator." : "Opens as a working calculator."} />
          {pinSet ? (
            <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
              <li>To get in: type your vault PIN, then =</li>
              <li>To send SOS from the calculator: type {regionOf(s.region).emergency}, then ={isNative && ". It sends silently and your phone buzzes twice"}</li>
              <li>If you forget the PIN, you'd have to erase the app's data to get back in</li>
            </ul>
          ) : <p>First <a href="#/app/vault" className="font-bold underline">create a PIN in the Vault</a>.</p>}
        </div>
      </section>
      <section><H>Phone access</H><Permissions /></section>
      {isNative && <section><H>Faster SOS</H>
        <div className="panel space-y-3">
          <p>Add an SOS button to the panel you swipe down from the top of your screen. You can also press and hold the app icon.</p>
          <button className="btn-quiet w-full" onClick={async () => { const r = await Safety.addTile(); if (!r.asked) setTile("Swipe down twice, tap the pencil, and drag SOS into your tiles."); }}>Add SOS button</button>
          <p role="status" className="empty:hidden">{tile}</p>
          {s.disguise && <p className="text-sm text-muted">Turned off while the app is disguised, because it would show.</p>}
        </div>
      </section>}
      <section><H>General</H>
        <div className="panel space-y-3">
          <label className="block"><span className="label">Country for helplines</span>
            <select className="field" value={s.region} onChange={(e) => setSettings({ region: e.target.value })}>{regions.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
          <label className="block"><span className="label">Colours</span>
            <select className="field" value={theme} onChange={(e) => setTheme(e.target.value as typeof theme)}><option value="system">Same as phone</option><option value="light">Light</option><option value="dark">Dark</option></select></label>
        </div>
      </section>
      <section><H>Erase</H>
        {!wipe ? <button className="btn-quiet w-full" onClick={() => setWipe(true)}>Erase everything in this app</button> : (
          <div className="panel space-y-3"><p>This deletes your contacts, settings, saved maps and every vault record. It can't be undone.</p>
            <button className="btn-quiet w-full" onClick={wipeAll}>Erase everything</button><button className="btn-main w-full" onClick={() => setWipe(false)}>Keep my data</button></div>
        )}
      </section>
      <section><H>About</H>
        <div className="panel space-y-3">
          <div className="flex items-center gap-3"><img src={logo} alt="" width={56} height={56} className="size-14" /><p><b className="block">SHE {__VERSION__}</b><span className="text-muted">Free and open source, MIT licence. No ads, no tracking, no account.</span></p></div>
          <a className="btn-quiet w-full" href="https://github.com/brittytino/offline-women-safety-app" target="_blank" rel="noreferrer">See the source code</a>
          <a className="btn-quiet w-full" href="#/app/licences">Open source licences</a>
        </div>
      </section>
      {!isNative && <a className="block py-2 text-center font-bold underline" href="#">About SHE</a>}
    </Screen>
  );
}
