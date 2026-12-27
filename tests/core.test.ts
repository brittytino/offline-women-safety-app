import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { calculate } from "../src/lib/calc";
import { bearing, compassName, distance, guessRegion, prettyDistance } from "../src/lib/geo";
import { checkinText, smsHref, withFix } from "../src/lib/message";
import { normalizePhone } from "../src/lib/phone";
import * as vault from "../src/lib/vault";
import { complaint } from "../src/lib/complaint";
import { areaTiles, spotsIn, tileOf } from "../src/lib/osm";
import { shakeDetector } from "../src/lib/shake";
import { languages, phrases } from "../src/data/phrases";
import { regions } from "../src/data/helplines";
import { guides } from "../src/data/guides";

describe("phone", () => {
  it("cleans real numbers", () => {
    expect(normalizePhone("+91 98765 43210")).toBe("+919876543210");
    expect(normalizePhone("(044) 2345-6789")).toBe("04423456789");
  });
  it("rejects junk", () => {
    for (const s of ["", "112", "call me", "98765abc10"]) expect(normalizePhone(s)).toBeNull();
  });
});

describe("messages", () => {
  const fix = { lat: 11.016844, lng: 76.955832, accuracy: 9, at: 0 };
  it("adds a map link only when there is a fix", () => {
    expect(withFix("SOS", fix)).toBe("SOS Location: https://www.openstreetmap.org/?mlat=11.01684&mlon=76.95583&zoom=17");
    expect(withFix("SOS", null)).toBe("SOS");
  });
  it("addresses every contact on both platforms", () => {
    expect(smsHref(["+911", "+912"], "a b&c", "Android")).toBe("sms:+911,+912?body=a%20b%26c");
    expect(smsHref(["+911", "+912"], "x", "iPhone")).toBe("sms:/open?addresses=+911,+912&body=x");
  });
  it("leaves out empty trip details", () => {
    expect(checkinText("Asha", { to: "", ride: "", minutes: 30 })).not.toMatch(/Going to|Vehicle/);
  });
});

describe("location", () => {
  const kovai = { lat: 11.0168, lng: 76.9558 }, chennai = { lat: 13.0827, lng: 80.2707 };
  it("measures distance and direction without a network", () => {
    expect(distance(kovai, chennai) / 1000).toBeCloseTo(427, -1);
    expect(compassName(bearing(kovai, chennai))).toBe("north-east");
    expect(compassName(bearing(chennai, kovai))).toBe("south-west");
    expect(prettyDistance(346)).toBe("350 m");
    expect(prettyDistance(2340)).toBe("2.3 km");
  });
  it("picks helplines from the phone's time zone", () => {
    expect(["Asia/Kolkata", "Asia/Calcutta", "Europe/London", "Australia/Perth", "America/New_York", "America/Toronto", ""].map((z) => guessRegion(z)))
      .toEqual(["IN", "IN", "GB", "AU", "US", "XX", "XX"]);
  });
});

describe("calculator", () => {
  it("does sums properly", () => {
    expect(calculate("2+3×4")).toBe(14);
    expect(calculate("-5+8÷2")).toBe(-1);
    expect(calculate("0.1+0.2")).toBe(0.3);
    expect(calculate("7-2-1")).toBe(4);
  });
  it("rejects malformed sums", () => {
    for (const s of ["", "5+", "1÷0", "×3", "1++2"]) expect(calculate(s)).toBeNull();
  });
});

describe("vault", () => {
  beforeEach(() => vault.destroy());
  const entry = {
    id: "1", at: 5, createdAt: 5, title: "Bus stop", notes: "blue shirt",
    files: [{ name: "a.jpg", type: "image/jpeg", data: new Blob([new Uint8Array([1, 2, 3])]) }],
  };

  it("round-trips a record, attachments included, after re-unlocking", async () => {
    await vault.createPin("123456");
    await vault.saveEntry(entry);
    vault.lock();
    await expect(vault.listEntries()).rejects.toThrow("locked");
    expect(await vault.unlock("654321")).toBe(false);
    expect(await vault.unlock("123456")).toBe(true);
    const [e] = await vault.listEntries();
    expect(e.title).toBe("Bus stop");
    expect(new Uint8Array(await e.files[0].data.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]));
  });
  it("stores nothing readable", async () => {
    await vault.createPin("123456");
    await vault.saveEntry(entry);
    const db = await new Promise<IDBDatabase>((r) => { const q = indexedDB.open("she-vault"); q.onsuccess = () => r(q.result); });
    const rows = await new Promise<{ data: ArrayBuffer }[]>((r) => { const q = db.transaction("entries").objectStore("entries").getAll(); q.onsuccess = () => r(q.result); });
    db.close();
    expect(new TextDecoder().decode(rows[0].data)).not.toMatch(/Bus|blue/);
  });
  it("keeps records when the PIN changes", async () => {
    await vault.createPin("123456");
    await vault.saveEntry(entry);
    expect(await vault.changePin("000000", "999999")).toBe(false);
    expect(await vault.changePin("123456", "999999")).toBe(true);
    vault.lock();
    expect(await vault.unlock("123456")).toBe(false);
    expect(await vault.unlock("999999")).toBe(true);
    expect(await vault.listEntries()).toHaveLength(1);
  });
  it("refuses short PINs", async () => {
    await expect(vault.createPin("1234")).rejects.toThrow();
  });
});

describe("offline content", () => {
  it("has a dialable emergency number per region", () => {
    for (const r of regions) {
      expect(r.emergency).toMatch(/^\d{3}$/);
      for (const l of r.lines) expect(l.number).toMatch(/^\+?\d{3,13}$/);
    }
  });
  it("has unique guide ids with content", () => {
    expect(new Set(guides.map((g) => g.id)).size).toBe(guides.length);
    for (const g of guides) expect(g.sections.every((s) => s.points.length > 0)).toBe(true);
  });
});

describe("training", () => {
  it("has valid questions and unique level ids", async () => {
    const { allLevels } = await import("../src/game/levels");
    expect(new Set(allLevels.map((l) => l.id)).size).toBe(allLevels.length);
    for (const l of allLevels) if (l.kind === "quiz") for (const q of l.questions) expect(q.a[q.right]).toBeTruthy();
  });
  it("levels rise with light and replays can't be farmed", async () => {
    const mem = new Map<string, string>();
    (globalThis as any).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) }; // eslint-disable-line @typescript-eslint/no-explicit-any
    const g = await import("../src/game/state");
    expect([0, 59, 60, 179, 180].map(g.levelOf)).toEqual([1, 1, 2, 2, 3]);
    expect(g.award("x", 2)).toBe(40);
    expect(g.award("x", 1)).toBe(0);
    expect(g.award("x", 3)).toBe(20);
    expect(g.getGame()).toMatchObject({ points: 60, stars: { x: 3 } });
  });
});

describe("map", () => {
  const here = { lat: 11.01684, lng: 76.95583 };
  it("finds the right tile", () => expect(tileOf(here)).toEqual({ x: 11694, y: 7687 }));
  it("saves about 7 km around, with every zoom level above it", () => {
    const t = areaTiles(here);
    expect(t.filter((x) => x.startsWith("14/"))).toHaveLength(49);
    expect(t).toContain("0/0/0");
    expect(t.length).toBeLessThan(90);
  });
  it("copes at the date line and near the poles", () => {
    for (const p of [{ lat: -17.7, lng: 179.99 }, { lat: 85, lng: -179.99 }])
      for (const t of areaTiles(p)) { const [z, x, y] = t.split("/").map(Number); expect(x >= 0 && y >= 0 && x < 2 ** z && y < 2 ** z).toBe(true); }
  });
  it("treats an empty tile as no places", () => expect(spotsIn(new ArrayBuffer(0), "14/1/1")).toEqual([]));
});

describe("shake", () => {
  const feel = (forces: number[], gap: number) => { let t = 0, n = 0; const f = shakeDetector(() => n++, () => t); for (const x of forces) { f(x); t += gap; } return n; };
  it("fires once for a hard shake", () => expect(feel([30, 2, 30, 2, 30, 2, 30, 2], 100)).toBe(1));
  it("ignores running, one drop and slow bumps", () => {
    expect(feel(Array.from({ length: 200 }, (_, i) => (i % 2 ? 18 : 3)), 150)).toBe(0);
    expect(feel([60, 55, 50, 2, 2], 20)).toBe(0);
    expect(feel([30, 2, 30, 2, 30, 2, 30, 2], 500)).toBe(0);
  });
});

describe("complaint letter", () => {
  const blank = { name: "", phone: "", what: "", when: "", where: "", who: "", proof: "" };
  it("leaves visible blanks instead of inventing facts", () => {
    const t = complaint({ to: "police", ...blank }, new Date(2026, 11, 26));
    expect(t).toContain("[your name]"); expect(t).toContain("[date and time]"); expect(t).toContain("26 December 2026"); expect(t).not.toContain("Evidence");
  });
  it("addresses the right office", () => expect(complaint({ to: "work", ...blank })).toContain("Internal Committee"));
});

it("every help card is translated", () => {
  for (const p of phrases) for (const l of languages) expect(p[l.id].trim().length).toBeGreaterThan(5);
});
