import { useState } from "react";
import { calculate } from "@/lib/calc";
import { unlock, validPin } from "@/lib/vault";

const keys = ["C", "⌫", "÷", "×", "7", "8", "9", "-", "4", "5", "6", "+", "1", "2", "3", "=", "0", "."];

/** A real calculator. PIN then "=" opens the app; the emergency number then "=" sends SOS. */
export function Calculator({ emergency, onUnlock, onSos }: { emergency: string; onUnlock: () => void; onSos: () => void }) {
  const [expr, setExpr] = useState("");
  const press = async (k: string) => {
    if (k === "C") return setExpr("");
    if (k === "⌫") return setExpr((e) => e.slice(0, -1));
    if (k === "=") {
      if (expr === emergency) onSos();
      else if (validPin(expr) && (await unlock(expr))) return onUnlock();
      const r = calculate(expr);
      return setExpr(r === null ? "" : String(r));
    }
    setExpr((e) => (e + k).slice(0, 24));
  };
  return (
    <main className="mx-auto flex h-dvh max-w-md flex-col justify-end gap-6 bg-[#20262d] p-4 font-sans text-white">
      <h1 className="sr-only">Calculator</h1>
      <output className="block min-h-16 break-all px-2 text-right text-5xl tabular-nums">{expr || "0"}</output>
      <div className="grid grid-cols-4 gap-3">
        {keys.map((k) => (
          <button key={k} onClick={() => press(k)} aria-label={k === "⌫" ? "Delete" : undefined}
            className={`min-h-[4.5rem] rounded-2xl text-2xl active:brightness-125 ${k === "=" ? "row-span-2 bg-[#ffbe5a] text-black" : k === "0" ? "col-span-2 bg-[#36404b]" : /[\d.]/.test(k) ? "bg-[#36404b]" : "bg-[#4a5664]"}`}>{k}</button>
        ))}
      </div>
    </main>
  );
}
