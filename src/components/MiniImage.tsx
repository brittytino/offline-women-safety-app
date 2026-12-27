import alert from "@/assets/mini-alert.webp";
import calm from "@/assets/mini-calm.webp";
import hello from "@/assets/mini-hello.webp";
import sleep from "@/assets/mini-sleep.webp";
import type { Mood } from "@/lib/mascot";

const src: Record<Mood, string> = { alert, calm, hello, sleep };
/** Pictures rendered from the 3D model by scripts/render-mini.cjs. Decorative. */
export const MiniImage = ({ mood, className = "" }: { mood: Mood; className?: string }) => (
  <img src={src[mood]} alt="" width={400} height={400} className={`object-contain ${className}`} />
);
