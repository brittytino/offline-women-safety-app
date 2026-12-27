import { Check, X } from "lucide-react";
import { useState } from "react";
import { Mini3D } from "@/components/Mini3D";
import { play } from "./fx";
import type { Level } from "./levels";
import { Result } from "./Result";
import { award } from "./state";

export function Quiz({ level, onSos }: { level: Extract<Level, { kind: "quiz" }>; onSos: () => void }) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [wrong, setWrong] = useState(0);
  const [end, setEnd] = useState<{ stars: number; gained: number } | null>(null);
  const total = level.questions.length;

  if (end)
    return <Result stars={end.stars} gained={end.gained} title={level.title} onAgain={() => { setEnd(null); setI(0); setPicked(null); setWrong(0); }}
      text={wrong === 0 ? "Every answer right. You could teach this." : `${total - wrong} of ${total} right. The ones you missed will stick better now.`} />;

  const q = level.questions[i];
  const right = picked === q.right;
  const pick = (k: number) => {
    if (picked !== null) return;
    setPicked(k);
    play(k === q.right ? "good" : "bad");
    if (k !== q.right) setWrong(wrong + 1);
  };
  const next = () => {
    if (i + 1 < total) { setI(i + 1); setPicked(null); return; }
    const stars = Math.max(1, 3 - wrong);
    setEnd({ stars, gained: award(level.id, stars) });
  };
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 pb-5">
      <div className="flex items-center gap-3">
        <a href="#/app/train" aria-label="Leave level" className="-ml-2 grid size-12 place-items-center"><X /></a>
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-line" role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={total} aria-valuenow={i + (picked !== null ? 1 : 0)}>
          <div className="h-full rounded-full bg-lamp transition-[width] duration-500" style={{ width: `${((i + (picked !== null ? 1 : 0)) / total) * 100}%` }} /></div>
        <button className="btn-sos !min-h-11 px-4 py-2" onClick={onSos}>SOS</button>
      </div>
      <div key={i} className="stagger flex flex-1 flex-col gap-4">
        <div className="flex items-center gap-3">
          <Mini3D mood={picked === null ? "calm" : right ? "hello" : "alert"} className="size-28 shrink-0 sm:size-36" />
          <h1 className="panel flex-1 rounded-bl-sm text-xl font-bold leading-snug sm:text-2xl">{q.q}</h1>
        </div>
        <div className="grid gap-3">
          {q.a.map((a, k) => (
            <button key={a} onClick={() => pick(k)} aria-disabled={picked !== null}
              className={`chunky ${picked === null ? "" : k === q.right ? "chunky-right" : k === picked ? "chunky-wrong" : "opacity-50"}`}>
              <span className="flex-1">{a}</span>{picked !== null && k === q.right && <Check aria-label="Right answer" />}{picked === k && !right && <X aria-label="Your answer" />}</button>
          ))}
        </div>
        <div aria-live="polite" className="mt-auto">
          {picked !== null && (
            <div className="screen-in space-y-3">
              <p className="text-lg"><b>{right ? "Yes. " : "Not quite. "}</b>{q.why}</p>
              <button autoFocus className="btn-main w-full py-4 text-lg" onClick={next}>{i + 1 < total ? "Next" : "Finish"}</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
