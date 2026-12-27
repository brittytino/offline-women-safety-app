import { useSyncExternalStore } from "react";
import { guessRegion } from "./geo";

export interface Contact { id: string; name: string; phone: string }
export interface Place { id: string; name: string; lat: number; lng: number; /** Marked as somewhere to stay away from. */ avoid?: boolean }
/** Shown to a doctor or helper. Kept on the phone, never texted. */
export interface Medical { blood: string; allergies: string; medicines: string; conditions: string }
export interface Settings {
  places: Place[];
  onboarded: boolean;
  name: string;
  note: string;
  contacts: Contact[];
  region: string;
  sirenOnSos: boolean;
  updateMinutes: number;
  disguise: boolean;
  shakeSos: boolean;
  medical: Medical;
}

const KEY = "she.settings.v1";
const defaults: Settings = {
  onboarded: false, name: "", note: "", contacts: [], region: guessRegion(), places: [],
  sirenOnSos: false, updateMinutes: 5, disguise: false, shakeSos: false, medical: { blood: "", allergies: "", medicines: "", conditions: "" },
};

function read(): Settings {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return defaults;
  }
}

let state = read();
const subs = new Set<() => void>();

export const getSettings = () => state;
export function setSettings(patch: Partial<Settings>) {
  state = { ...state, ...patch };
  localStorage.setItem(KEY, JSON.stringify(state));
  subs.forEach((f) => f());
}
export const useSettings = () =>
  useSyncExternalStore((f) => (subs.add(f), () => void subs.delete(f)), getSettings);
