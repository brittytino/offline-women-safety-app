import { Capacitor, registerPlugin } from "@capacitor/core";

/** Bridge to android/app/src/main/java/app/she/safety/SafetyPlugin.java */
export type SendState = "sending" | "sent" | "failed";
export interface Fix { lat: number; lng: number; accuracy: number; at: number }
export interface SessionStatus {
  mode: "none" | "sos" | "checkin";
  startedAt?: number;
  /** check-in only: when the alert goes out if she has not checked in */
  deadline?: number;
  /** check-in only: true once the deadline passed and the alert was sent */
  fired?: boolean;
  fix?: Fix;
  sends?: { number: string; state: SendState; at: number; attempts: number }[];
}
export interface Permissions { sms: boolean; location: boolean; notifications: boolean }

interface SafetyPlugin {
  permissions(): Promise<Permissions>;
  requestPermissions2(o: { which: "sms" | "location" | "notifications" }): Promise<Permissions>;
  openAppSettings(): Promise<void>;
  startSos(o: { numbers: string[]; text: string; updateMinutes: number }): Promise<void>;
  startCheckin(o: { numbers: string[]; text: string; deadline: number; updateMinutes: number }): Promise<void>;
  extendCheckin(o: { deadline: number }): Promise<void>;
  stopSession(o: { safeText?: string }): Promise<void>;
  status(): Promise<SessionStatus>;
  sendTest(o: { number: string; text: string }): Promise<{ ok: boolean; error?: string }>;
  getLocation(o: { timeout: number }): Promise<Partial<Fix>>;
  pickContact(): Promise<{ name?: string; phone?: string }>;
  setDisguise(o: { on: boolean }): Promise<void>;
  setSecureScreen(o: { on: boolean }): Promise<void>;
  boostVolume(): Promise<void>;
  /** Asks Android to add the SOS quick-settings tile (Android 13+). */
  addTile(): Promise<{ asked: boolean }>;
  /** ok: false after 3D crashed on this phone. */
  graphics(): Promise<{ ok: boolean }>;
  /** "sos" when opened from the launcher shortcut; clears after reading */
  launchAction(): Promise<{ action: string }>;
  exit(): Promise<void>;
}

export const isNative = Capacitor.isNativePlatform();
export const Safety = registerPlugin<SafetyPlugin>("Safety");

let ok3d: Promise<boolean> | undefined;
export const can3D = () => (ok3d ??= isNative ? Safety.graphics().then((r) => r.ok, () => false) : Promise.resolve(true));
