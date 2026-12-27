import { useSyncExternalStore } from "react";
import src from "@/assets/siren.wav";
import { isNative, Safety } from "./native";

let audio: HTMLAudioElement | null = null;
let on = false;
const subs = new Set<() => void>();
const set = (v: boolean) => { on = v; subs.forEach((f) => f()); };

export async function sirenOn() {
  if (isNative) await Safety.boostVolume().catch(() => {});
  audio ??= Object.assign(new Audio(src), { loop: true });
  try {
    await audio.play();
    set(true);
  } catch {
    set(false); // The browser wants a tap first; the button stays available.
  }
}
export function sirenOff() {
  audio?.pause();
  if (audio) audio.currentTime = 0;
  set(false);
}
export const useSiren = () =>
  useSyncExternalStore((f) => (subs.add(f), () => void subs.delete(f)), () => on);
