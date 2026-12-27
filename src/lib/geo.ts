export interface Point { lat: number; lng: number }
const rad = (d: number) => (d * Math.PI) / 180;

export function distance(a: Point, b: Point) {
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 12_742_000 * Math.asin(Math.sqrt(h));
}
/** Degrees clockwise from north. */
export function bearing(a: Point, b: Point) {
  const y = Math.sin(rad(b.lng - a.lng)) * Math.cos(rad(b.lat));
  const x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lng - a.lng));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}
export const compassName = (deg: number) =>
  ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"][Math.round(deg / 45) % 8];
export const prettyDistance = (m: number) =>
  m < 995 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(m < 10_000 ? 1 : 0)} km`;

const US = /^(America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Juneau|Indiana\/.+|Kentucky\/.+)|Pacific\/Honolulu)$/;
/** Country from the phone's clock settings: no network and no permission needed. */
export function guessRegion(zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "") {
  if (/^Asia\/(Kolkata|Calcutta)$/.test(zone)) return "IN";
  if (/^Australia\//.test(zone)) return "AU";
  if (zone === "Europe/London") return "GB";
  return US.test(zone) ? "US" : "XX";
}
