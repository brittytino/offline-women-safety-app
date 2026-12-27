/** Four hard jolts within 1.2 seconds. Walking, running and a bumpy bus stay well below this. */
export function shakeDetector(onShake: () => void, now = () => Date.now()) {
  let hits: number[] = [], up = false;
  return (force: number) => {
    const high = force > 24;
    if (high && !up) {
      const t = now();
      hits = [...hits.filter((h) => t - h < 1200), t];
      if (hits.length >= 4) { hits = []; onShake(); }
    }
    up = high ? true : force < 14 ? false : up;
  };
}
export function watchShake(onShake: () => void) {
  const feel = shakeDetector(onShake);
  const f = (e: DeviceMotionEvent) => {
    const a = e.acceleration;
    if (a?.x != null) feel(Math.hypot(a.x, a.y ?? 0, a.z ?? 0));
  };
  window.addEventListener("devicemotion", f);
  return () => window.removeEventListener("devicemotion", f);
}
