import { BookUser, Trash2 } from "lucide-react";
import { useState } from "react";
import { expectAway } from "@/lib/guard";
import { isNative, Safety } from "@/lib/native";
import { normalizePhone } from "@/lib/phone";
import { setSettings, useSettings } from "@/lib/store";

const MAX = 5;

export function Contacts() {
  const { contacts } = useSettings();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const p = normalizePhone(phone);
    if (!p) return setError("That phone number doesn't look right. Use digits, with +91 or your country code.");
    if (contacts.some((c) => c.phone === p)) return setError("This number is already on your list.");
    setSettings({ contacts: [...contacts, { id: crypto.randomUUID(), name: name.trim() || p, phone: p }] });
    setName(""); setPhone(""); setError("");
  };
  const pick = async () => {
    expectAway();
    const c = await Safety.pickContact().catch(() => ({ name: "", phone: "" }));
    if (c.phone) { setName(c.name ?? ""); setPhone(c.phone); setError(""); }
  };

  return (
    <div className="space-y-3">
      {contacts.length > 0 && (
        <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
          {contacts.map((c) => (
            <li key={c.id} className="flex items-center gap-3 py-2 pl-4 pr-2">
              <span className="min-w-0 flex-1"><b className="block truncate">{c.name}</b><span className="text-sm text-muted">{c.phone}</span></span>
              <button type="button" aria-label={`Remove ${c.name}`} className="grid size-12 place-items-center text-muted"
                onClick={() => setSettings({ contacts: contacts.filter((x) => x.id !== c.id) })}><Trash2 size={20} /></button>
            </li>
          ))}
        </ul>
      )}
      {contacts.length < MAX ? (
        <form onSubmit={add} className="panel space-y-3">
          <div><label className="label" htmlFor="c-name">Name</label>
            <input id="c-name" className="field" autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} placeholder="Amma" /></div>
          <div><label className="label" htmlFor="c-phone">Phone</label>
            <input id="c-phone" className="field" type="tel" autoComplete="off" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" aria-describedby="c-err" /></div>
          <p id="c-err" role="alert" className="font-bold text-sos empty:hidden dark:text-lamp">{error}</p>
          <div className="flex flex-wrap gap-2">
            <button className="btn-main flex-1">Add contact</button>
            {isNative && <button type="button" onClick={pick} className="btn-quiet"><BookUser size={20} />From phone</button>}
          </div>
        </form>
      ) : <p className="text-muted">That's the most you can add. Fewer people act faster.</p>}
    </div>
  );
}
