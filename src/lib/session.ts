import { useSyncExternalStore } from "react";
import { isNative, Safety, type Fix, type SessionStatus } from "./native";
import { checkinText, safeText, sosText } from "./message";
import { getSettings } from "./store";
import { sirenOff, sirenOn } from "./siren";

/**
 * One SOS or check-in at a time.
 * With SMS permission on Android the native service owns it and texts by itself.
 * Everywhere else ("manual") we keep it here and hand the text to the phone's SMS app.
 */
export type Live = SessionStatus & { manual?: boolean; text?: string };

const KEY = "she.session.v1";
let live: Live = { mode: "none" };
const subs = new Set<() => void>();
const publish = (s: Live) => {
  if (JSON.stringify(s) === JSON.stringify(live)) return;
  live = s;
  subs.forEach((f) => f());
};
const setManual = (s: Live) => {
  if (s.mode === "none") localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, JSON.stringify(s));
  publish(s);
};

export const useSession = () =>
  useSyncExternalStore((f) => (subs.add(f), () => void subs.delete(f)), () => live);

export const alerting = (s: SessionStatus) => s.mode === "sos" || (s.mode === "checkin" && !!s.fired);

export async function refresh() {
  if (live.manual) {
    if (live.mode === "checkin" && !live.fired && Date.now() >= live.deadline!) {
      setManual({ ...live, fired: true });
      navigator.vibrate?.([400, 200, 400]);
      void sirenOn();
      void locate().then((fix) => fix && live.manual && setManual({ ...live, fix }));
    }
  } else if (isNative) {
    publish(await Safety.status());
  }
}

export function startPolling() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (saved) publish(saved);
  } catch { /* unreadable: start clean */ }
  void refresh();
  const t = setInterval(refresh, 1500);
  document.addEventListener("visibilitychange", refresh);
  return () => {
    clearInterval(t);
    document.removeEventListener("visibilitychange", refresh);
  };
}

export async function canAutoSend() {
  if (!isNative || getSettings().contacts.length === 0) return false;
  return (await Safety.permissions()).sms;
}

export async function locate(timeout = 10_000, maxAge = 30_000): Promise<Fix | null> {
  try {
    if (isNative) {
      const f = await Safety.getLocation({ timeout });
      return f.lat === undefined ? null : (f as Fix);
    }
    return await new Promise((res) =>
      navigator.geolocation.getCurrentPosition(
        (p) => res({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: Math.round(p.coords.accuracy), at: p.timestamp }),
        () => res(null),
        { enableHighAccuracy: true, timeout, maximumAge: maxAge },
      ));
  } catch {
    return null;
  }
}

const numbers = () => getSettings().contacts.map((c) => c.phone);

export async function startSos({ silent = false } = {}) {
  const s = getSettings();
  const text = sosText(s.name, s.note);
  let sent = false;
  if (await canAutoSend()) {
    try {
      await Safety.startSos({ numbers: numbers(), text, updateMinutes: s.updateMinutes });
      sent = true;
    } catch { /* fall through to the SMS app */ }
  }
  if (sent) {
    localStorage.removeItem(KEY);
    live = { mode: "none" };
    await refresh();
  } else {
    setManual({ mode: "sos", manual: true, startedAt: Date.now(), text });
    void locate().then((fix) => fix && live.manual && live.mode === "sos" && setManual({ ...live, fix }));
  }
  if (!silent && s.sirenOnSos) void sirenOn();
  return sent;
}

export interface Trip { to: string; ride: string; minutes: number }
export async function startCheckin(trip: Trip) {
  const s = getSettings();
  const text = checkinText(s.name, trip);
  const deadline = Date.now() + trip.minutes * 60_000;
  if (await canAutoSend()) {
    await Safety.startCheckin({ numbers: numbers(), text, deadline, updateMinutes: s.updateMinutes });
    await refresh();
  } else {
    setManual({ mode: "checkin", manual: true, startedAt: Date.now(), deadline, text });
  }
}

export async function extend(minutes: number) {
  const deadline = Math.max(Date.now(), live.deadline ?? 0) + minutes * 60_000;
  if (live.manual) setManual({ ...live, deadline });
  else await Safety.extendCheckin({ deadline }).then(refresh);
}

export async function stop({ tellContacts }: { tellContacts: boolean }) {
  sirenOff();
  if (live.manual) return setManual({ mode: "none" });
  await Safety.stopSession(tellContacts ? { safeText: safeText(getSettings().name) } : {});
  publish({ mode: "none" });
}
