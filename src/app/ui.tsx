import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";
import { expectAway } from "@/lib/guard";

export const Screen = ({ title, back, wide, children }: { title: string; back?: string; wide?: boolean; children: ReactNode }) => (
  <div className={`screen-in w-full space-y-5 px-4 pb-8 pt-2 ${wide ? "" : "max-w-2xl"}`}>
    <div className="flex items-center gap-1">
      {back && (
        <a href={back} aria-label="Back" className="-ml-3 grid size-12 place-items-center rounded-xl"><ChevronLeft /></a>
      )}
      <h1 className="text-3xl font-bold">{title}</h1>
    </div>
    {children}
  </div>
);

export const CallLink = ({ number, className, children }: { number: string; className?: string; children: ReactNode }) => (
  <a href={`tel:${number}`} onClick={() => expectAway()} className={className}>{children}</a>
);

export const Switch = ({ on, onChange, label, hint, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; hint?: string; disabled?: boolean }) => (
  <button type="button" role="switch" aria-checked={on} disabled={disabled} onClick={() => onChange(!on)}
    className="flex w-full items-center justify-between gap-4 py-2 text-left disabled:opacity-60">
    <span><span className="block font-bold">{label}</span>{hint && <span className="block text-sm text-muted">{hint}</span>}</span>
    <span className={`relative h-8 w-14 shrink-0 rounded-full border border-line transition-colors ${on ? "bg-lamp" : "bg-bg"}`}>
      <span className={`absolute left-0.5 top-0.5 size-[26px] rounded-full transition-transform ${on ? "translate-x-6 bg-petrol" : "bg-muted"}`} />
    </span>
  </button>
);

export const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const two = (n: number) => String(n).padStart(2, "0");
  const h = Math.floor(s / 3600);
  return `${h ? `${h}:` : ""}${two(Math.floor((s % 3600) / 60))}:${two(s % 60)}`;
};
