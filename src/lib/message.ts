import type { Fix } from "./native";

export const mapLink = (f: Pick<Fix, "lat" | "lng">) =>
  `https://www.openstreetmap.org/?mlat=${f.lat.toFixed(5)}&mlon=${f.lng.toFixed(5)}&zoom=17`;

export const sosText = (name: string, note: string) =>
  `SOS from ${name.trim() || "me"}. ${note.trim() || "I need help now. Please call me, and call the police if I don't answer."}`;

export const checkinText = (name: string, trip: { to: string; ride: string; minutes: number }) =>
  [
    `ALERT: ${name.trim() || "I"} did not check in after ${trip.minutes} min.`,
    trip.to.trim() && `Going to: ${trip.to.trim()}.`,
    trip.ride.trim() && `Vehicle/with: ${trip.ride.trim()}.`,
    "Please call now, and call the police if there is no answer.",
  ].filter(Boolean).join(" ");

export const safeText = (name: string) => `${name.trim() || "I"}: I am safe now. Thank you.`;

/** Used where the app can't send SMS itself: opens the phone's own SMS app, filled in. */
export function smsHref(numbers: string[], body: string, ua = navigator.userAgent): string {
  const text = encodeURIComponent(body);
  if (/iPhone|iPad|iPod/.test(ua)) return `sms:/open?addresses=${numbers.join(",")}&body=${text}`;
  return `sms:${numbers.join(",")}?body=${text}`;
}

export const withFix = (text: string, fix: Fix | null) =>
  fix ? `${text} Location: ${mapLink(fix)}` : text;
