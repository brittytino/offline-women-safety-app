import { useMemo } from "react";

let ctx: AudioContext | null = null;
let on = localStorage.getItem("she.sound") === "1"; // Off at first: phones get opened in quiet places.
export const soundOn = () => on;
export const setSound = (v: boolean) => { on = v; localStorage.setItem("she.sound", v ? "1" : "0"); };

/** Short tones made in code. */
export function play(kind: "pick" | "good" | "bad" | "win") {
  if (kind === "bad") navigator.vibrate?.(90);
  else if (kind !== "pick") navigator.vibrate?.(25);
  if (!on) return;
  ctx ??= new AudioContext();
  const notes = { pick: [880], good: [660, 990], bad: [200], win: [523, 659, 784, 1047] }[kind];
  notes.forEach((f, i) => {
    const o = ctx!.createOscillator(), g = ctx!.createGain(), t = ctx!.currentTime + i * 0.09;
    o.type = kind === "bad" ? "sawtooth" : "triangle";
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.14, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(g).connect(ctx!.destination);
    o.start(t); o.stop(t + 0.24);
  });
}

/** Sparks flying out from the centre of the parent. */
export function Sparks() {
  const bits = useMemo(() => Array.from({ length: 34 }, (_, i) => {
    const a = (i / 34) * Math.PI * 2 + Math.random() * 0.4, d = 110 + Math.random() * 190;
    return { x: Math.cos(a) * d, y: Math.sin(a) * d + 60, s: 6 + Math.random() * 10, t: Math.random() * 0.25, c: ["#f6b24a", "#ffdf9e", "#2fd6c3", "#ff7a59"][i % 4] };
  }), []);
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center overflow-hidden">
      {bits.map((b, i) => <span key={i} className="spark absolute rounded-full" style={{ "--x": `${b.x}px`, "--y": `${b.y}px`, width: b.s, height: b.s, background: b.c, animationDelay: `${b.t}s` } as React.CSSProperties} />)}
    </div>
  );
}
