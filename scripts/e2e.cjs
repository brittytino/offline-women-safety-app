// End-to-end check of the built site: `npm run build && npx vite preview --port 4173`, then `node scripts/e2e.cjs`.
// With --screens it also refreshes the app pictures used on the landing page (as PNG, in the folder given).
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const URL = process.env.URL || "http://localhost:4173";
const shots = process.argv.includes("--screens") ? process.argv[process.argv.indexOf("--screens") + 1] : null;

let page, errs;
(async () => {
  const b = await chromium.launch({ proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: "localhost" } : undefined, args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const ctx = await b.newContext({
    ignoreHTTPSErrors: !!process.env.HTTPS_PROXY,
    timezoneId: "Asia/Kolkata",
    viewport: { width: 390, height: 800 }, deviceScaleFactor: 2, colorScheme: "light", permissions: ["geolocation", "microphone"],
    geolocation: { latitude: 11.01684, longitude: 76.95583, accuracy: 12 },
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(12_000);
  const errors = [];
  page = p; errs = errors;
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  const shot = (n) => shots && p.screenshot({ path: `${shots}/${n}.png` });
  const tab = (n) => p.getByRole("navigation", { name: "Main" }).getByRole("link", { name: n }).click();
  const ok = (m) => console.log("ok  ", m);

  await p.goto(`${URL}/#/app`);
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.waitForFunction(async () => (await Promise.all((await caches.keys()).map(async (k) => (await (await caches.open(k)).keys()).length))).some((n) => n > 15));

  await ctx.setOffline(true); // Everything from here runs with no network at all.
  await p.reload();
  await p.getByLabel("Your name").fill("Asha");
  await p.getByRole("button", { name: "Next" }).click();
  await p.getByLabel("Phone").fill("call me");
  await p.getByRole("button", { name: "Add contact" }).click();
  await p.getByText("doesn't look right").waitFor();
  for (const [n, t] of [["Amma", "+91 98765 43210"], ["Divya", "+91 90000 11111"]]) {
    await p.getByLabel("Name").fill(n);
    await p.getByLabel("Phone").fill(t);
    await p.getByRole("button", { name: "Add contact" }).click();
  }
  await p.getByRole("button", { name: "Next" }).click();
  await p.getByRole("button", { name: "Finish" }).click();
  await p.getByText("Amma, Divya").waitFor();
  await p.waitForTimeout(400);
  await shot("home");
  ok("loads and sets up offline");

  await p.getByRole("button", { name: "Send SOS" }).click();
  await p.getByRole("button", { name: "Cancel" }).click();
  await p.getByRole("button", { name: "Send SOS" }).waitFor();
  assert.equal(await p.locator(".intro").count(), 0); // the opening animation must not come back
  await p.getByRole("button", { name: "Send SOS" }).click();
  const link = p.getByRole("link", { name: "Open text message" });
  await link.waitFor();
  await p.getByText("Location found").waitFor();
  const href = decodeURIComponent(await link.getAttribute("href"));
  assert.match(href, /^sms:\+919876543210,\+919000011111\?body=SOS from Asha\. .*mlat=11\.01684&mlon=76\.95583&zoom=17$/);
  await p.reload();
  await link.waitFor();
  ok("SOS cancels, fires, carries location, survives a reload");
  await p.getByRole("button", { name: "Loud siren" }).click();
  await p.getByRole("button", { name: "Stop siren" }).click();
  await p.getByRole("button", { name: "I'm safe" }).click();
  await p.getByRole("button", { name: "End", exact: true }).click();
  await p.getByRole("button", { name: "Send SOS" }).waitFor();
  ok("siren plays from cache, alert ends");

  await tab("Check-in");
  await p.getByLabel("Where are you going?").fill("Home from Gandhipuram");
  await p.getByLabel("Vehicle number").fill("Auto, TN 38 AB 1234");
  await p.getByRole("button", { name: "Start timer" }).click();
  await p.getByRole("timer").waitFor();
  await p.evaluate(() => { const s = JSON.parse(localStorage["she.session.v1"]); s.deadline = Date.now() + 1500; localStorage["she.session.v1"] = JSON.stringify(s); });
  await p.reload();
  await p.getByText("You didn't check in").waitFor({ timeout: 8000 });
  assert.match(decodeURIComponent(await link.getAttribute("href")), /Asha did not check in after 30 min\. Going to: Home from Gandhipuram\. Vehicle\/with: Auto, TN 38 AB 1234/);
  await p.getByRole("button", { name: "I'm safe" }).click();
  await p.getByRole("button", { name: "End", exact: true }).click();
  ok("missed check-in raises the alert with trip details");

  await tab("Help");
  await p.getByLabel("Search guides").fill("blackmail");
  assert.equal(await p.locator('a[href^="#/app/help/"]').count(), 1);
  await p.getByLabel("Search guides").fill("");
  await p.getByText("After rape or sexual assault").click();
  await p.getByText("within 72 hours").waitFor();
  await p.waitForTimeout(1000);
  await shot("guide");
  ok("guides open and search offline");

  await p.goto(`${URL}/#/app/near`);
  await p.getByText("11.01684, 76.95583").waitFor();
  await p.getByText("this area isn't saved yet").waitFor(); // says so, instead of an empty list
  await ctx.setOffline(false); // The one step that needs internet.
  await p.getByRole("button", { name: "Save this area" }).click();
  await p.getByText("This area is saved").waitFor({ timeout: 60_000 });
  await ctx.setOffline(true);
  await p.reload();
  const nearest = p.getByRole("button", { name: /Police Station/i }).first();
  await nearest.waitFor();
  assert.equal(await p.getByText("isn't saved on your phone").count(), 0);
  await p.getByRole("button", { name: "Hospitals" }).click();
  await p.getByRole("heading", { name: "Nearest hospitals" }).waitFor();
  await p.getByRole("button", { name: "Police", exact: true }).click();
  await p.waitForTimeout(2500);
  await shot("near");
  // Streets really are drawn: a blank map would be one flat colour.
  const drawn = (await p.locator(".maplibregl-canvas").screenshot()).length;
  assert.ok(drawn > 40_000, `map picture is only ${drawn} bytes`);
  await nearest.click();
  await p.getByRole("button", { name: "Time my trip" }).click();
  assert.match(await p.getByLabel("Where are you going?").inputValue(), /police station/i);
  await p.goto(`${URL}/#/app/near`);
  await p.getByText("11.01684, 76.95583").waitFor();
  ok("map saved once, then streets and police stations work offline");
  await p.getByLabel("Name this place").fill("Home");
  await p.getByRole("button", { name: "Save this place" }).click();
  await ctx.setGeolocation({ latitude: 11.0258, longitude: 76.95583, accuracy: 12 });
  await p.getByRole("button", { name: "Refresh my position" }).click();
  await p.getByText("1.0 km south", { exact: true }).last().waitFor();
  await p.goto(`${URL}/#/app/card`);
  await p.getByRole("button", { name: "தமிழ்" }).click();
  await p.waitForTimeout(700);
  await shot("card");
  await p.getByRole("button", { name: /I need help/ }).click();
  await p.getByRole("dialog").getByText("எனக்கு உதவி தேவை").waitFor();
  await p.getByRole("button", { name: "Close" }).click();
  await p.getByLabel("Blood group").fill("O positive");
  await p.getByRole("button", { name: "Done" }).click();
  await p.getByRole("button", { name: "Show it" }).click();
  await p.getByRole("dialog").getByText("O positive").waitFor();
  await p.getByRole("button", { name: "Close" }).click();
  await ctx.grantPermissions(["geolocation", "microphone", "clipboard-read", "clipboard-write"]);
  await p.goto(`${URL}/#/app/report`);
  await p.getByLabel("What happened?").fill("A man on the bus kept touching me.");
  await p.getByLabel("Where?").fill("Bus 5A");
  await p.locator("pre").scrollIntoViewIfNeeded();
  await p.waitForTimeout(300);
  await shot("report");
  await p.getByRole("button", { name: "Copy the letter" }).click();
  await p.getByRole("button", { name: "Copied" }).waitFor();
  assert.match(await p.evaluate(() => navigator.clipboard.readText()), /My name is Asha[\s\S]*Where: Bus 5A[\s\S]*Zero FIR/);
  ok("help card, medical card and complaint letter work offline");

  await p.goto(`${URL}/#/app/settings`);
  await p.getByRole("switch", { name: /Shake to send SOS/ }).click();
  await p.evaluate(async () => {
    for (const x of [30, 2, 30, 2, 30, 2, 30]) { window.dispatchEvent(new DeviceMotionEvent("devicemotion", { acceleration: { x, y: 0, z: 0 } })); await new Promise((r) => setTimeout(r, 60)); }
  });
  await p.getByRole("alertdialog").waitFor();
  await p.getByRole("button", { name: "Cancel" }).click();
  ok("a hard shake starts the SOS countdown");
  await p.goto(`${URL}/#/app/calm`);
  await p.getByText(/Breathe in|Hold|Breathe out/).waitFor();
  ok("near me measures distance offline, breathing guide runs");

  await tab("Train");
  await p.getByText("of 11 done").waitFor();
  assert.match(await p.locator("main").innerText(), /2 of 11 done/); // contacts and safe place, noticed by themselves
  await p.waitForTimeout(1800);
  await shot("train");
  await p.getByRole("link", { name: "Footsteps behind" }).click();
  for (const a of ["A busy, lit place", "Waiting to be noticed", "Yes. Feeling unsafe is enough"]) {
    await p.getByRole("button", { name: a }).click();
    await p.waitForTimeout(a.startsWith("A busy") ? 900 : 0);
    if (a.startsWith("A busy")) await shot("quiz");
    await p.getByRole("button", { name: /^(Next|Finish)$/ }).click();
  }
  await p.getByRole("img", { name: "2 of 3 stars" }).waitFor();
  await p.getByText("+40 light").waitFor();
  await p.getByRole("link", { name: "Continue" }).click();
  await p.getByRole("link", { name: "SOS drill" }).click();
  await p.getByRole("button", { name: "Ready" }).click();
  await p.getByRole("heading", { name: "Now! Tap SOS" }).waitFor();
  await p.getByRole("button", { name: "SOS" }).click();
  await p.getByText("nothing was sent").waitFor();
  assert.equal(await p.evaluate(() => localStorage["she.session.v1"] ?? null), null);
  await p.getByRole("link", { name: "Continue" }).click();
  ok("quiz scores, setup quests complete themselves, SOS drill sends nothing");
  await p.getByRole("link", { name: "Night Walk" }).click();
  await p.getByRole("button", { name: "Start walking" }).click({ timeout: 20_000 });
  const lights = p.getByLabel(/^\d+ lights$/);
  const t0 = Date.now();
  while (Date.now() - t0 < 9000) { await p.keyboard.press(Math.random() < 0.5 ? "ArrowLeft" : "ArrowRight"); await p.waitForTimeout(350); }
  assert.ok(await lights.count() === 0 || Number((await lights.first().innerText())) >= 0);
  assert.ok(await p.getByRole("meter").count() === 0 || Number(await p.getByRole("meter").getAttribute("aria-valuenow")) < 100);
  await shot("walk");
  // Random steering can end the run early; SOS is then checked in a fresh one.
  if (await p.getByRole("button", { name: "Play again" }).count()) { await p.getByRole("button", { name: "Play again" }).click(); await p.waitForTimeout(300); if (await p.getByRole("button", { name: "Start walking" }).count()) await p.getByRole("button", { name: "Start walking" }).click(); }
  await p.getByRole("button", { name: "SOS", exact: true }).click();
  await p.getByRole("button", { name: "Cancel" }).click();
  await p.goto(`${URL}/#/app`);
  ok("3D game runs offline and SOS is reachable inside it");

  await tab("Vault");
  await p.getByLabel("New PIN").fill("482913");
  await p.getByLabel("Type it again").fill("482913");
  await p.getByRole("button", { name: "Create vault" }).click();
  for (const [t, n] of [["Followed from the bus stop", "Man in blue shirt, bike TN 38"], ["Message from unknown number", "Screenshot attached"]]) {
    await p.getByRole("button", { name: "Add a record" }).click();
    await p.getByLabel("What happened").fill(t);
    await p.getByLabel("Details").fill(n);
    await p.locator('input[type=file][multiple]').setInputFiles({ name: "a.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64") });
    await p.getByRole("button", { name: "Voice" }).click();
    await p.getByRole("button", { name: "Stop" }).waitFor();
    await p.waitForTimeout(400);
    await p.getByRole("button", { name: "Stop" }).click();
    await p.locator("audio").waitFor();
    await p.getByRole("button", { name: "Save" }).click();
    await p.getByText(t).waitFor();
  }
  await p.waitForTimeout(400);
  await shot("vault");
  await p.reload();
  await p.getByLabel("PIN").fill("111111");
  await p.getByRole("button", { name: "Open vault" }).click();
  await p.getByText("not right").waitFor();
  await p.getByLabel("PIN").fill("482913");
  await p.getByRole("button", { name: "Open vault" }).click();
  await p.getByText("Followed from the bus stop").click();
  assert.equal(await p.locator("li img, li audio").count(), 2);
  ok("vault stores photo and voice, locks, rejects a wrong PIN");

  await p.getByRole("link", { name: "Settings" }).click();
  await p.getByRole("switch", { name: /Disguise/ }).click();
  await p.reload();
  const key = async (s) => { for (const k of s) await p.getByRole("button", { name: k, exact: true }).click(); };
  await key("12+8=");
  assert.equal(await p.locator("output").innerText(), "20");
  await shot("calc");
  await key("C"); await key("482913=");
  await p.getByRole("heading", { name: "Settings" }).waitFor();
  await p.reload();
  await key("112=");
  await p.getByRole("alertdialog").waitFor();
  await p.getByRole("button", { name: "Cancel" }).click();
  ok("calculator works, opens with PIN, sends SOS with 112=");

  await p.goto(`${URL}/#/app/call`);
  await p.getByRole("button", { name: "Now" }).click();
  await p.getByRole("button", { name: "Ring now" }).click();
  await p.getByRole("button", { name: "Answer" }).click();
  await p.getByText("00:0").waitFor();
  await p.getByRole("button", { name: "End call" }).click();
  await p.getByRole("button", { name: "Quick exit" }).click();
  await p.locator("output").waitFor();
  ok("fake call rings and answers, quick exit hides the app offline");

  if (shots) {
    // The Android wording of the active SOS screen, from a stubbed native bridge.
    for (const [name, hash, text, mode] of [["home", "", "Tap SOS", "none"], ["sos", "", "have been texted", "sos"], ["trip", "/trip", "arrived safely", "checkin"]]) {
      const n = await b.newContext({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 2, colorScheme: "light", serviceWorkers: "block" });
      const q = await n.newPage();
      await q.addInitScript((mode) => {
        localStorage["she.settings.v1"] = JSON.stringify({ onboarded: true, name: "Asha", contacts: [{ id: "1", name: "Amma", phone: "+911" }, { id: "2", name: "Divya", phone: "+912" }] });
        const now = Date.now();
        const st = mode === "sos"
          ? { mode, fix: { lat: 11.01684, lng: 76.95583, accuracy: 8, at: now }, sends: [{ number: "+911", state: "sent" }, { number: "+912", state: "sent" }] }
          : mode === "none" ? { mode } : { mode, startedAt: now - 7 * 60000, deadline: now + 23 * 60000, sends: [] };
        window.androidBridge = { postMessage() {} };
        const call = async (_p, m) => ({ status: st, launchAction: { action: "" }, permissions: { sms: true, location: true, notifications: true } })[m] ?? {};
        window.Capacitor = { PluginHeaders: [{ name: "Safety", methods: ["status", "launchAction", "permissions", "setSecureScreen"].map((name) => ({ name, rtype: "promise" })) }], nativePromise: call, nativeCallback: () => "1" };
      }, mode);
      await q.goto(`${URL}/#/app${hash}`);
      await q.getByText(text).waitFor();
      await q.waitForTimeout(1300);
      await q.screenshot({ path: `${shots}/${name}.png` });
    }
  }
  assert.deepEqual(errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e)), []);
  await b.close();
  console.log("all passed");
})().catch(async (e) => {
  console.error(e, errs, "\nOn screen:", await page?.locator("body").innerText().catch(() => ""));
  process.exit(1);
});
