import { Check } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { expectAway } from "@/lib/guard";
import { isNative, Safety, type Permissions as P } from "@/lib/native";

const rows = [
  { id: "sms", label: "Send SMS", why: "So alerts go out by themselves, without internet." },
  { id: "location", label: "Location", why: "So your contacts know where you are. Used only during an alert or check-in." },
  { id: "notifications", label: "Notifications", why: "Shows that a timer is running." },
] as const;

export function Permissions() {
  const [p, setP] = useState<P | null>(null);
  const [refused, setRefused] = useState<string[]>([]);
  const load = useCallback(() => { if (isNative && !document.hidden) void Safety.permissions().then(setP); }, []);
  useEffect(() => {
    load();
    document.addEventListener("visibilitychange", load);
    return () => document.removeEventListener("visibilitychange", load);
  }, [load]);

  if (!isNative)
    return (
      <p className="panel">In a browser, SHE can't send texts by itself. SOS opens your messages app with everything written, and you press send. For automatic alerts, install the Android app.</p>
    );
  if (!p) return null;
  const ask = async (which: (typeof rows)[number]["id"]) => {
    expectAway();
    const r = await Safety.requestPermissions2({ which });
    setP(r);
    if (!r[which]) setRefused((x) => [...x, which]);
  };
  return (
    <div className="space-y-3">
      <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
        {rows.map(({ id, label, why }) => (
          <li key={id} className="flex items-center gap-3 p-4">
            <span className="flex-1"><b className="block">{label}</b><span className="text-sm text-muted">{why}</span></span>
            {p[id] ? <span className="flex items-center gap-1 font-bold"><Check size={20} />On</span>
              : <button type="button" className="btn-main px-4" onClick={() => ask(id)}>Allow</button>}
          </li>
        ))}
      </ul>
      {refused.length > 0 && refused.some((r) => !p[r as keyof P]) && (
        <div className="panel space-y-3">
          <p>Still off? Open app info and turn it on under Permissions. If Android says <b>Restricted setting</b>, tap the ⋮ menu there and choose <b>Allow restricted settings</b> first.</p>
          <button type="button" className="btn-quiet w-full" onClick={() => { expectAway(); void Safety.openAppSettings(); }}>Open app info</button>
        </div>
      )}
    </div>
  );
}
