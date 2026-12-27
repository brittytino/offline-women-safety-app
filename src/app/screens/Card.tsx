import { Maximize2, X } from "lucide-react";
import { useState } from "react";
import { languages, phrases, type Lang } from "@/data/phrases";
import { setSettings, useSettings, type Medical } from "@/lib/store";
import { CallLink, Screen } from "../ui";

const fields: [keyof Medical, string, string][] = [
  ["blood", "Blood group", "O positive"], ["allergies", "Allergies", "Penicillin"],
  ["medicines", "Medicines you take", "Inhaler"], ["conditions", "Health conditions, or pregnancy", "Asthma"],
];

export function Card() {
  const s = useSettings();
  const [lang, setLang] = useState<Lang>("en");
  const [big, setBig] = useState<number | "me" | null>(null);
  const [edit, setEdit] = useState(false);
  const filled = fields.filter(([k]) => s.medical[k].trim());

  if (big !== null) return (
    <div role="dialog" aria-label="Card to show" className="card-in fixed inset-0 z-50 flex flex-col bg-lamp p-6 text-petrol">
      <button autoFocus aria-label="Close" onClick={() => setBig(null)} className="grid size-14 shrink-0 place-items-center self-end rounded-2xl bg-petrol text-lamp"><X size={28} /></button>
      <div className="flex min-h-0 flex-1 flex-col justify-center overflow-y-auto">
        {big === "me" ? <dl className="space-y-4">
          {s.name && <div><dt className="font-bold">Name</dt><dd className="font-display text-4xl font-extrabold">{s.name}</dd></div>}
          {filled.map(([k, l]) => <div key={k}><dt className="font-bold">{l}</dt><dd className="break-words font-display text-3xl font-extrabold">{s.medical[k]}</dd></div>)}
          {s.contacts.map((c) => <div key={c.id}><dt className="font-bold">Call {c.name}</dt><dd><CallLink number={c.phone} className="font-display text-3xl font-extrabold underline">{c.phone}</CallLink></dd></div>)}
        </dl> : <><p lang={lang} className="text-balance font-display text-[clamp(2.2rem,11vw,5rem)] font-extrabold leading-[1.15]">{phrases[big][lang]}</p>
          {lang !== "en" && <p className="mt-6 text-xl">{phrases[big].en}</p>}</>}
      </div>
    </div>
  );

  return (
    <Screen title="Show for help" back="#/app">
      <p className="text-muted">Can't speak, or don't share a language? Tap a sentence and hold up your phone.</p>
      <div role="group" aria-label="Language" className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
        {languages.map((l) => <button key={l.id} lang={l.id} aria-pressed={lang === l.id} onClick={() => setLang(l.id)} className={`min-h-12 shrink-0 rounded-full border px-4 font-bold ${lang === l.id ? "border-transparent bg-ink text-bg" : "border-line bg-surface"}`}>{l.name}</button>)}
      </div>
      <ul key={lang} className="stagger space-y-3">
        {phrases.map((p, i) => <li key={i}><button className="chunky w-full justify-between" onClick={() => setBig(i)}><span lang={lang}>{p[lang]}{lang !== "en" && <span lang="en" className="block text-sm font-normal text-muted">{p.en}</span>}</span><Maximize2 size={20} className="shrink-0 text-muted" /></button></li>)}
      </ul>
      <section>
        <h2 className="mb-2 text-xl font-bold">My medical card</h2>
        {edit || !filled.length ? <form className="panel space-y-3" onSubmit={(e) => { e.preventDefault(); setEdit(false); }}>
          {fields.map(([k, l, eg]) => <div key={k}><label className="label" htmlFor={`m-${k}`}>{l}</label><input id={`m-${k}`} className="field" autoComplete="off" maxLength={120} placeholder={eg} value={s.medical[k]} onFocus={() => setEdit(true)} onChange={(e) => setSettings({ medical: { ...s.medical, [k]: e.target.value } })} /></div>)}
          <button className="btn-main w-full">Done</button>
          <p className="text-sm text-muted">Stays on this phone. It isn't added to SOS texts.</p>
        </form> : <div className="panel space-y-3">
          <dl className="grid grid-cols-2 gap-3">{filled.map(([k, l]) => <div key={k}><dt className="text-sm text-muted">{l}</dt><dd className="break-words font-bold">{s.medical[k]}</dd></div>)}</dl>
          <div className="flex gap-2"><button className="btn-main flex-1" onClick={() => setBig("me")}><Maximize2 size={18} />Show it</button><button className="btn-quiet" onClick={() => setEdit(true)}>Edit</button></div>
        </div>}
      </section>
    </Screen>
  );
}
