import { useEffect, useState } from "react";
import { Mini3D } from "@/components/Mini3D";
import { Screen } from "../ui";

const IN = 4, HOLD = 4, OUT = 6, CYCLE = IN + HOLD + OUT;
const ease = (x: number) => (1 - Math.cos(Math.PI * x)) / 2;

export function Calm() {
  const [t, setT] = useState(0);
  useEffect(() => {
    const from = performance.now();
    const i = setInterval(() => setT((performance.now() - from) / 1000), 50);
    return () => clearInterval(i);
  }, []);
  const c = t % CYCLE;
  const [word, left, light] = c < IN ? ["Breathe in", IN - c, ease(c / IN)]
    : c < IN + HOLD ? ["Hold", IN + HOLD - c, 1]
    : ["Breathe out", CYCLE - c, 1 - ease((c - IN - HOLD) / OUT)] as const;
  return (
    <Screen title="Breathe with Mini" back="#/app">
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="relative size-72 sm:size-96">
          <div className="absolute inset-[18%] rounded-full bg-lamp/50 blur-2xl" style={{ transform: `scale(${0.7 + (light as number) * 0.7})`, opacity: 0.3 + (light as number) * 0.7 }} />
          <Mini3D mood="calm" breath={light as number} className="size-full" />
        </div>
        <p className="font-display text-4xl font-bold">{word}</p>
        <p className="font-display text-2xl tabular-nums text-muted" aria-hidden>{Math.ceil(left as number)}</p>
        <p className="max-w-sm">Follow her light. If your thoughts race, name 5 things you can see around you.</p>
        <a href="#/app/help/mind" className="btn-quiet">More ways to cope</a>
      </div>
    </Screen>
  );
}
