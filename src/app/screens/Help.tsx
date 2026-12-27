import { ChevronRight, FileText, Map, Phone } from "lucide-react";
import { useState } from "react";
import { guides } from "@/data/guides";
import { CHECKED, regionOf } from "@/data/helplines";
import { useSettings } from "@/lib/store";
import { CallLink, Screen } from "../ui";

export function Help({ id }: { id?: string }) {
  const { region: rid } = useSettings();
  const region = regionOf(rid);
  const [q, setQ] = useState("");
  const g = guides.find((x) => x.id === id);

  if (g) {
    const sections = g.sections.filter((s) => !s.india || rid === "IN");
    return (
      <Screen title={g.title} back="#/app/help">
        <div className="flex gap-2">
          <CallLink number={region.emergency} className="btn-sos flex-1"><Phone size={18} />Call {region.emergency}</CallLink>
          {region.lines[0] && <CallLink number={region.lines[0].number} className="btn-quiet flex-1">Talk to someone</CallLink>}
        </div>
        {sections.map((s) => (
          <section key={s.title}>
            <h2 className="mb-2 text-xl font-bold">{s.title}</h2>
            <ul className="space-y-3 border-l-4 border-lamp pl-4">{s.points.map((p) => <li key={p}>{p}</li>)}</ul>
          </section>
        ))}
        {g.id === "mind" && <a href="#/app/calm" className="btn-main w-full">Breathe with Mini</a>}
        {rid !== "IN" && g.sections.some((s) => s.india) && <p className="panel text-sm">Laws differ by country, so the legal section written for India is hidden. A helpline can tell you your rights.</p>}
        <p className="text-sm text-muted">Checked {CHECKED}. General information, not legal or medical advice.</p>
      </Screen>
    );
  }

  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const found = guides.filter((x) => { const t = JSON.stringify(x).toLowerCase(); return words.every((w) => t.includes(w)); });
  return (
    <Screen title="Help" wide>
      <div className="grid gap-3 sm:grid-cols-2">
        <a href="#/app/report" className="panel flex items-center gap-3 font-bold"><span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-lamp text-petrol"><FileText /></span>Write a complaint letter<ChevronRight className="ml-auto text-muted" /></a>
        <a href="#/app/near" className="panel flex items-center gap-3 font-bold"><span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-lamp text-petrol"><Map /></span>Police and hospitals near me<ChevronRight className="ml-auto text-muted" /></a>
      </div>
      <input className="field" type="search" aria-label="Search guides" placeholder="Search: police, pregnant, blackmail" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="grid items-start gap-6 lg:grid-cols-2">
      <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
        {found.map((x) => (
          <li key={x.id}><a href={`#/app/help/${x.id}`} className="flex items-center gap-3 p-4 transition-colors active:bg-bg">
            <span className="flex-1"><b className="block text-lg">{x.title}</b><span className="text-sm text-muted">{x.when}</span></span><ChevronRight className="text-muted" /></a></li>
        ))}
        {!found.length && <li className="p-4">Nothing matches "{q}". Try one word, or call a helpline below.</li>}
      </ul>
      <section>
        <h2 className="mb-2 text-xl font-bold">Call someone · {region.name}</h2>
        <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
          {[{ name: "Emergency", number: region.emergency, what: "Police, fire, ambulance" }, ...region.lines].map((l) => (
            <li key={l.number}><CallLink number={l.number} className="flex items-center gap-3 p-4">
              <span className="flex-1"><b className="block">{l.name}</b><span className="text-sm text-muted">{l.what}</span></span>
              <span className="font-display text-lg font-bold text-lamp-ink">{l.number}</span></CallLink></li>
          ))}
        </ul>
        <p className="mt-2 text-sm text-muted">Calls need mobile signal, not internet. Your call log will show them.</p>
      </section>
      </div>
    </Screen>
  );
}
