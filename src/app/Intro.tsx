import { useEffect, useState } from "react";
import logo from "@/assets/logo.webp";

let played = false;
/** Mini lights up once per launch. No backdrop and taps pass through, so SOS is there from the first frame. */
export function Intro() {
  const [on, setOn] = useState(!played);
  useEffect(() => { played = true; const t = setTimeout(() => setOn(false), 950); return () => clearTimeout(t); }, []);
  if (!on) return null;
  return (
    <div aria-hidden className="intro pointer-events-none fixed inset-0 z-50 grid place-items-center motion-reduce:hidden">
      <span className="intro-ring absolute size-40 rounded-full bg-lamp" /><span className="intro-ring absolute size-40 rounded-full bg-lamp [animation-delay:.18s]" />
      <img src={logo} alt="" width={144} height={144} className="intro-face relative size-36" />
    </div>
  );
}

const spots = [[6, 12, 9], [88, 8, 12], [76, 34, 10], [14, 46, 13], [92, 58, 11], [30, 78, 14], [64, 88, 9.5], [48, 22, 15]];
/** Fireflies drifting behind the home screen. */
export const Fireflies = () => (
  <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
    {spots.map(([x, y, t], i) => <span key={i} className="fly" style={{ left: `${x}%`, top: `${y}%`, animationDuration: `${t}s, ${t / 3.7}s`, animationDelay: `${-i * 1.7}s` }} />)}
  </div>
);
