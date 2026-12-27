import { Star } from "lucide-react";
import { useEffect } from "react";
import { Mini3D } from "@/components/Mini3D";
import { play, Sparks } from "./fx";
import { glows, hats, levelOf, setGame, titleOf, useGame } from "./state";

export function Result({ title, text, stars, gained, onAgain }: { title: string; text: string; stars?: number; gained: number; onAgain: () => void }) {
  const g = useGame();
  const level = levelOf(g.points);
  const before = levelOf(g.points - gained);
  const up = level > before;
  const unlocked = up ? [...glows, ...hats].filter((x) => x.level > before && x.level <= level).map((x) => x.name) : [];
  useEffect(() => { play("win"); if (level !== g.seen) setGame({ seen: level }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="stagger relative flex flex-1 flex-col items-center justify-center gap-4 px-5 py-8 text-center">
      <Sparks />
      <Mini3D mood="hello" className="size-52" />
      {stars !== undefined && (
        <div className="flex gap-2" role="img" aria-label={`${stars} of 3 stars`}>
          {[0, 1, 2].map((i) => <Star key={i} size={44} className={`star ${i < stars ? "fill-lamp text-lamp" : "text-line"}`} style={{ animationDelay: `${0.25 + i * 0.16}s` }} />)}
        </div>
      )}
      <h1 className="text-4xl font-extrabold">{title}</h1>
      <p className="max-w-sm text-lg text-muted">{text}</p>
      <p className="font-display text-2xl font-bold text-lamp-ink">{gained > 0 ? `+${gained} light` : "Best score kept"}</p>
      {up && <p className="panel font-bold">Mini grew into a {titleOf(level)}!{unlocked.length > 0 && ` New for her: ${unlocked.join(", ")}.`}</p>}
      <div className="flex w-full max-w-sm gap-3">
        <button className="btn-quiet flex-1" onClick={onAgain}>Play again</button>
        <a className="btn-main flex-1" href="#/app/train">Continue</a>
      </div>
    </div>
  );
}
