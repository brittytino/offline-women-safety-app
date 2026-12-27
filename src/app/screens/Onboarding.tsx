import { useState } from "react";
import { regions } from "@/data/helplines";
import { setSettings, useSettings } from "@/lib/store";
import { Mini3D } from "@/components/Mini3D";
import { Contacts } from "../Contacts";
import { Permissions } from "../Permissions";

export function Onboarding() {
  const s = useSettings();
  const [step, setStep] = useState(0);
  const done = () => setSettings({ onboarded: true });
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col px-4 py-6">
      <div className="mb-6 flex items-center justify-between">
        <div className="flex gap-1.5" role="img" aria-label={`Step ${step + 1} of 3`}>
          {[0, 1, 2].map((i) => <span key={i} className={`h-1.5 w-10 rounded-full ${i <= step ? "bg-lamp" : "bg-line"}`} />)}
        </div>
        <button className="min-h-12 px-2 font-bold text-muted" onClick={done}>Skip setup</button>
      </div>
      <div key={step} className="screen-in flex-1 space-y-5">
        {step === 0 && <>
          <Mini3D mood="hello" follow className="mx-auto h-48 w-48" />
          <h1 className="text-4xl font-bold">Hi, I'm Mini. Let's set you up.</h1>
          <p className="text-muted">I work without internet. No account, no server: what you type stays on this phone.</p>
          <div><label className="label" htmlFor="name">Your name, as your contacts know you</label>
            <input id="name" className="field" autoComplete="off" value={s.name} onChange={(e) => setSettings({ name: e.target.value })} /></div>
          <div><label className="label" htmlFor="region">Where you live</label>
            <select id="region" className="field" value={s.region} onChange={(e) => setSettings({ region: e.target.value })}>
              {regions.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select></div>
        </>}
        {step === 1 && <>
          <h1 className="text-4xl font-bold">Who should we text?</h1>
          <p className="text-muted">Pick people who answer their phone and would come. Tell them you've added them.</p>
          <Contacts />
        </>}
        {step === 2 && <>
          <h1 className="text-4xl font-bold">Let SOS do its job</h1>
          <Permissions />
        </>}
      </div>
      <div className="mt-6 flex gap-2">
        {step > 0 && <button className="btn-quiet" onClick={() => setStep(step - 1)}>Back</button>}
        <button className="btn-main flex-1" onClick={() => (step < 2 ? setStep(step + 1) : done())}>{step < 2 ? "Next" : "Finish"}</button>
      </div>
    </main>
  );
}
