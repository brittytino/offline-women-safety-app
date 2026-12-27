import { lock } from "./vault";

/** Opening the camera, dialer or SMS app hides us for a moment; that must not lock the vault. */
let allowUntil = 0;
export const expectAway = (minutes = 3) => { allowUntil = Date.now() + minutes * 60_000; };

export function lockWhenHidden(onLock: () => void) {
  const f = () => {
    if (document.hidden && Date.now() > allowUntil) { lock(); onLock(); }
    if (!document.hidden) allowUntil = 0;
  };
  document.addEventListener("visibilitychange", f);
  return () => document.removeEventListener("visibilitychange", f);
}
