import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { complaint, type Incident, type To } from "@/lib/complaint";
import { useSettings } from "@/lib/store";
import { Screen } from "../ui";

const tos: [To, string][] = [["police", "Police"], ["work", "Work or college"], ["cyber", "Cyber crime"]];

export function Report() {
  const s = useSettings();
  const [i, setI] = useState<Incident>({ to: "police", name: s.name, phone: "", what: "", when: "", where: "", who: "", proof: "" });
  const [copied, setCopied] = useState<"" | "yes" | "no">("");
  const set = (p: Partial<Incident>) => { setI({ ...i, ...p }); setCopied(""); };
  const text = complaint(i);
  const row = (k: keyof Incident, label: string, eg: string, big?: boolean) => (
    <div><label className="label" htmlFor={`r-${k}`}>{label}</label>
      {big ? <textarea id={`r-${k}`} rows={5} className="field" placeholder={eg} value={i[k]} onChange={(e) => set({ [k]: e.target.value })} />
        : <input id={`r-${k}`} className="field" autoComplete="off" placeholder={eg} value={i[k]} onChange={(e) => set({ [k]: e.target.value })} />}</div>
  );
  const copy = async () => { try { await navigator.clipboard.writeText(text); setCopied("yes"); } catch { setCopied("no"); } };
  return (
    <Screen title="Write a complaint" back="#/app" wide>
      <p className="max-w-[62ch] text-muted">Answer what you can and SHE writes the letter. You can stop at any point. Only you decide whether to send it.</p>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div role="group" aria-label="Who is it for?" className="grid grid-cols-3 gap-2">
            {tos.map(([t, l]) => <button key={t} aria-pressed={i.to === t} onClick={() => set({ to: t })} className={`${i.to === t ? "btn-main" : "btn-quiet"} !px-2 leading-tight`}>{l}</button>)}
          </div>
          {row("what", "What happened?", "In your own words, in any order", true)}
          {row("when", "When?", "24 December, about 9 pm")}
          {row("where", "Where?", "Bus 5A near Gandhipuram, or Instagram")}
          {row("who", "Who did it, if you know?", "Name, description, username or vehicle")}
          {row("proof", "Proof or witnesses", "Screenshots, photos, a friend who saw")}
          {row("name", "Your name", "")}
          {row("phone", "Your phone number", "")}
        </div>
        <section className="space-y-3 lg:sticky lg:top-4">
          <h2 className="text-xl font-bold">Your letter</h2>
          <pre className="panel max-h-[60dvh] overflow-y-auto whitespace-pre-wrap break-words !p-5 font-sans leading-relaxed">{text}</pre>
          <button className="btn-main w-full" onClick={copy}>{copied === "yes" ? <Check size={18} /> : <Copy size={18} />}{copied === "yes" ? "Copied" : "Copy the letter"}</button>
          <p role="status" className="font-bold empty:hidden">{copied === "no" && "Couldn't copy. Press and hold the text to select it."}</p>
          <p className="text-sm text-muted">Nothing here is saved, so copy it before you leave. Paste it into an email or message, or print it, sign it and keep a copy. {s.region === "IN" ? "The letter is written for India. Online complaints also go to cybercrime.gov.in." : "The letter is written for India, so change the legal lines for your country."} It isn't legal advice.</p>
        </section>
      </div>
    </Screen>
  );
}
