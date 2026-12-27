import { Camera, Mic, Paperclip, Square, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { expectAway } from "@/lib/guard";
import * as vault from "@/lib/vault";
import { MiniImage } from "@/components/MiniImage";
import { Screen } from "../ui";

type View = "loading" | "create" | "locked" | "list" | { edit: vault.Entry; isNew: boolean };
const LIMIT = 40 * 1024 * 1024;

export function Vault({ lockedAt }: { lockedAt: number }) {
  const [view, setView] = useState<View>("loading");
  const [entries, setEntries] = useState<vault.Entry[]>([]);
  const load = useCallback(async () => { setEntries(await vault.listEntries()); setView("list"); }, []);
  useEffect(() => {
    void (async () => {
      if (!(await vault.hasPin())) setView("create");
      else if (!vault.isUnlocked()) { setEntries([]); setView("locked"); }
      else await load();
    })();
  }, [lockedAt, load]);

  if (view === "loading") return <Screen title="Vault"><p>Opening…</p></Screen>;
  if (view === "create" || view === "locked") return <Pin create={view === "create"} onOpen={load} />;
  if (view === "list")
    return (
      <Screen title="Vault">
        <p className="text-muted">Keep a record of what happened. Encrypted, only on this phone.</p>
        <button className="btn-main w-full" onClick={() => setView({ isNew: true, edit: { id: crypto.randomUUID(), at: Date.now(), createdAt: Date.now(), title: "", notes: "", files: [] } })}>Add a record</button>
        {entries.length === 0 ? <div className="panel flex items-center gap-4"><MiniImage mood="calm" className="size-20" /><p>No records yet. Even one line with a date can help later.</p></div> : (
          <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
            {entries.map((e) => (
              <li key={e.id}><button className="w-full p-4 text-left" onClick={() => setView({ edit: e, isNew: false })}>
                <b className="block">{e.title || "Untitled"}</b>
                <span className="text-sm text-muted">{new Date(e.at).toLocaleString()}{e.files.length > 0 && ` · ${e.files.length} attached`}</span></button></li>
            ))}
          </ul>
        )}
        <button className="btn-quiet w-full" onClick={() => { vault.lock(); setEntries([]); setView("locked"); }}>Lock vault</button>
      </Screen>
    );
  return <Editor entry={view.edit} isNew={view.isNew} onDone={load} />;
}

function Pin({ create, onOpen }: { create: boolean; onOpen: () => void }) {
  const [pin, setPin] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (create && !vault.validPin(pin)) return setError("Use 6 to 12 digits.");
    if (create && pin !== again) return setError("The two PINs don't match.");
    setBusy(true);
    try {
      if (create) await vault.createPin(pin);
      else if (!(await vault.unlock(pin))) { setPin(""); return setError("That PIN is not right."); }
      onOpen();
    } finally { setBusy(false); }
  };
  const field = (id: string, label: string, v: string, set: (s: string) => void) => (
    <div><label className="label" htmlFor={id}>{label}</label>
      <input id={id} className="field text-xl tracking-[.3em]" type="password" inputMode="numeric" autoComplete="off" maxLength={12} value={v} onChange={(e) => set(e.target.value.replace(/\D/g, ""))} /></div>
  );
  return (
    <Screen title="Vault">
      <p className="text-muted">{create ? "Choose a PIN someone close to you couldn't guess." : "Enter your PIN to open your records."}</p>
      <form onSubmit={submit} className="space-y-4">
        {field("pin", create ? "New PIN, 6 to 12 digits" : "PIN", pin, setPin)}
        {create && field("pin2", "Type it again", again, setAgain)}
        <p role="alert" className="font-bold text-sos empty:hidden dark:text-lamp">{error}</p>
        <button className="btn-main w-full" disabled={busy}>{busy ? "Checking…" : create ? "Create vault" : "Open vault"}</button>
      </form>
      {create && <p className="panel">If you forget this PIN, nobody can recover your records. Not even us.</p>}
    </Screen>
  );
}

const localInput = (ms: number) => new Date(ms - new Date(ms).getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

function Editor({ entry, isNew, onDone }: { entry: vault.Entry; isNew: boolean; onDone: () => void }) {
  const [e, setE] = useState(entry);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [rec, setRec] = useState<MediaRecorder | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  useEffect(() => () => { recRef.current?.stream.getTracks().forEach((t) => t.stop()); }, []);

  const addFiles = (files: vault.Attachment[]) => {
    const size = [...e.files, ...files].reduce((n, f) => n + f.data.size, 0);
    if (size > LIMIT) return setError("One record can hold 40 MB. Start another record for the rest.");
    setError("");
    setE((x) => ({ ...x, files: [...x.files, ...files] }));
  };
  const onPick = (ev: React.ChangeEvent<HTMLInputElement>) => {
    addFiles(Array.from(ev.target.files ?? []).map((f) => ({ name: f.name, type: f.type, data: f })));
    ev.target.value = "";
  };
  const record = async () => {
    if (rec) return rec.stop();
    try {
      expectAway();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      r.ondataavailable = (d) => chunks.push(d.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const type = r.mimeType.split(";")[0] || "audio/webm";
        addFiles([{ name: `Voice ${new Date().toLocaleTimeString()}`, type, data: new Blob(chunks, { type }) }]);
        recRef.current = null; setRec(null);
      };
      r.start();
      recRef.current = r; setRec(r);
    } catch { setError("The microphone isn't available. Allow it in your phone's settings."); }
  };
  const save = async () => {
    if (rec) return setError("Stop the recording first.");
    setBusy(true);
    try { await vault.saveEntry(e); onDone(); }
    catch (x) { setError(`Not saved: ${x instanceof Error ? x.message : x}. Your phone may be low on space.`); setBusy(false); }
  };
  const exportText = async () => {
    const body = `${e.title}\nWhen: ${new Date(e.at).toString()}\nWritten: ${new Date(e.createdAt).toString()}\n\n${e.notes}\n\nAttachments: ${e.files.map((f) => f.name).join(", ") || "none"}`;
    const files = [new File([body], "record.txt", { type: "text/plain" }), ...e.files.map((f, i) => new File([f.data], /\.\w+$/.test(f.name) ? f.name : `attachment-${i + 1}.${f.type.split("/")[1] || "bin"}`, { type: f.type }))];
    expectAway();
    try {
      if (navigator.canShare?.({ files })) return await navigator.share({ files });
      if (navigator.share) return await navigator.share({ text: body });
    } catch (x) { if ((x as Error).name === "AbortError") return; }
    for (const f of files) {
      const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(f), download: f.name });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    }
  };

  return (
    <Screen title={isNew ? "New record" : "Record"}>
      <div><label className="label" htmlFor="t">What happened, in a few words</label>
        <input id="t" className="field" value={e.title} onChange={(x) => setE({ ...e, title: x.target.value })} /></div>
      <div><label className="label" htmlFor="w">When</label>
        <input id="w" className="field" type="datetime-local" value={localInput(e.at)} onChange={(x) => x.target.value && setE({ ...e, at: new Date(x.target.value).getTime() })} /></div>
      <div><label className="label" htmlFor="n">Details</label>
        <textarea id="n" rows={6} className="field" placeholder="Where, who, what was said, who saw it" value={e.notes} onChange={(x) => setE({ ...e, notes: x.target.value })} /></div>
      <div className="grid grid-cols-3 gap-2">
        <label className="btn-quiet flex-col !gap-1 px-1 text-sm focus-within:outline focus-within:outline-lamp"><Camera />Photo<input className="sr-only" type="file" accept="image/*" capture="environment" onClick={() => expectAway()} onChange={onPick} /></label>
        <button type="button" className={`${rec ? "btn-main" : "btn-quiet"} flex-col !gap-1 px-1 text-sm`} onClick={record}>{rec ? <Square /> : <Mic />}{rec ? "Stop" : "Voice"}</button>
        <label className="btn-quiet flex-col !gap-1 px-1 text-sm focus-within:outline focus-within:outline-lamp"><Paperclip />File<input className="sr-only" type="file" multiple onClick={() => expectAway()} onChange={onPick} /></label>
      </div>
      {e.files.length > 0 && <ul className="space-y-3">{e.files.map((f, i) => <Preview key={i} file={f} onRemove={() => setE({ ...e, files: e.files.filter((_, j) => j !== i) })} />)}</ul>}
      <p role="alert" className="font-bold text-sos empty:hidden dark:text-lamp">{error}</p>
      <button className="btn-main w-full" disabled={busy} onClick={save}>{busy ? "Saving…" : "Save"}</button>
      <button className="btn-quiet w-full" onClick={onDone}>Close without saving</button>
      {!isNew && <>
        <button className="btn-quiet w-full" onClick={exportText}>Share with police or a lawyer</button>
        {!confirm ? <button className="btn w-full text-muted" onClick={() => setConfirm(true)}>Delete record</button>
          : <button className="btn-quiet w-full" onClick={async () => { await vault.deleteEntry(e.id); onDone(); }}>Delete for good. This can't be undone.</button>}
      </>}
    </Screen>
  );
}

function Preview({ file, onRemove }: { file: vault.Attachment; onRemove: () => void }) {
  const url = useMemo(() => URL.createObjectURL(file.data), [file]);
  useEffect(() => () => URL.revokeObjectURL(url), [url]);
  return (
    <li className="panel space-y-2">
      <div className="flex items-center justify-between gap-2"><span className="truncate text-sm">{file.name}</span>
        <button type="button" aria-label={`Remove ${file.name}`} className="grid size-10 shrink-0 place-items-center" onClick={onRemove}><X size={18} /></button></div>
      {file.type.startsWith("image/") && <img src={url} alt="" className="max-h-72 rounded-lg" />}
      {file.type.startsWith("audio/") && <audio controls src={url} className="w-full" />}
      {file.type.startsWith("video/") && <video controls src={url} className="w-full rounded-lg" />}
    </li>
  );
}
