import { useEffect, useRef, useState } from "react";
import { useGame, glows } from "@/game/state";
import type { MiniHandle, Mood } from "@/lib/mascot";
import { can3D } from "@/lib/native";
import { MiniImage } from "./MiniImage";

/** Live 3D Mini. Falls back to her picture while loading, or for good if WebGL is missing. */
export function Mini3D({ mood, breath, follow, className = "" }: { mood: Mood; breath?: number; follow?: boolean; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const mini = useRef<MiniHandle>();
  const now = useRef({ mood, breath });
  now.current = { mood, breath };
  const [live, setLive] = useState(false);
  const { glow, hat } = useGame();
  const color = glows.find((g) => g.id === glow)?.hex;

  useEffect(() => {
    let gone = false;
    can3D().then((ok) => (ok ? import("@/lib/mascot") : null)).then((m) => {
      if (!m || gone || !canvas.current) return;
      mini.current = m.mountMini(canvas.current, { follow, look: { glow: color, hat }, still: matchMedia("(prefers-reduced-motion: reduce)").matches });
      mini.current.mood(now.current.mood);
      mini.current.breathe(now.current.breath);
      setLive(true);
    }).catch(() => {});
    return () => { gone = true; mini.current?.dispose(); mini.current = undefined; };
  }, [follow, color, hat]);
  useEffect(() => mini.current?.mood(mood), [mood]);
  useEffect(() => mini.current?.breathe(breath), [breath]);

  return (
    <div className={`relative ${className}`} onClick={() => mini.current?.twirl()}>
      {!live && <MiniImage mood={mood} className="absolute inset-0 size-full" />}
      <canvas ref={canvas} aria-hidden className={`size-full ${live ? "" : "opacity-0"}`} />
    </div>
  );
}
