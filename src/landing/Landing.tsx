import { Code2, Download, Moon, Plus, Sun } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Mini3D } from "@/components/Mini3D";
import logo from "@/assets/logo.webp";
import hello from "@/assets/mini-hello.webp";
import type { Mood } from "@/lib/mascot";
import { guides } from "@/data/guides";
import { useTheme } from "@/components/theme-provider";
import { across, rise, through } from "./scroll";

const REPO = "https://github.com/brittytino/offline-women-safety-app";
const APK = "/downloads/SHE.apk";
const base = import.meta.env.BASE_URL.replace(/\/$/, "");
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const story = [
  { h: "Get home safe. Even with no internet.", p: "SHE texts your location to people you trust, straight from your phone's own SMS and GPS." },
  { h: "The internet drops. SHE doesn't.", p: "Everything lives on your phone: alerts, helplines, guides and your records. No account, no server." },
  { h: "One tap reaches your people.", p: "Tap SOS and each contact gets a text with a map link. No signal? It tries again every 30 seconds." },
  { h: "Home. Timer off.", p: "Set a check-in before you leave. Don't arrive in time, and your contacts are told where you were." },
];

const screens = [
  { img: "sos", h: "SOS without data", p: "Texts up to five people with your location, then keeps sending new positions until you say you're safe. Runs with the screen off." },
  { img: "trip", h: "A timer that tells someone", p: "Type where you're going and the auto's number. If you don't tap \"I've arrived\", the text goes out by itself." },
  { img: "train", h: "Safety you learn by playing", p: "Light up the road one stop at a time: cab rides, blackmail, your rights at a police station. Practise SOS until your thumb knows it." },
  { img: "walk", h: "Night Walk, a 3D game", p: "Steer through the city and gather lights to keep Mini's lantern glowing until you're home. Every run helps her grow." },
  { img: "near", h: "A real map, with no internet", p: "Save your area once. Streets, police stations, hospitals and pharmacies stay on your phone, with the distance and direction to each. Built on OpenStreetMap." },
  { img: "card", h: "Ask for help without speaking", p: "Hold up a sentence in English, Hindi, Tamil, Telugu, Kannada or Malayalam. Your blood group and allergies are one tap away for a doctor." },
  { img: "guide", h: "What to do next, step by step", p: "Assault, abuse at home, leaked photos, stalking, harassment at work. Medical time limits and your legal rights, readable offline." },
  { img: "report", h: "A complaint letter, written for you", p: "Answer a few questions and get a clear letter for the police, your workplace or the cyber cell. Nothing is saved unless you copy it." },
  { img: "vault", h: "Proof only you can open", p: "Photos, voice notes and dates, locked with your PIN using AES-256 encryption. Nothing is uploaded." },
  { img: "calc", h: "To anyone else, a calculator", p: "Change the icon and name. It does real sums, until you type your PIN. Type 112 and = to send SOS." },
];

const steps = [
  ["Download", "Tap the button on your Android phone. The file is about 5 MB."],
  ["Allow the install", "Your browser asks once if it may install apps. Say yes, then open SHE."],
  ["Add your people", "Pick up to five contacts, allow SMS and location, and send a test text."],
];

const faqs = [
  ["Does it really work with no internet?", "Yes. Texts and calls use your mobile network, and GPS comes from satellites. What it does need is mobile signal. With none at all, SHE keeps retrying until your phone finds some."],
  ["Does it call the police for me?", "No. It texts your contacts and gives you a one-tap call button for the emergency number. Your phone doesn't let apps place emergency calls by themselves."],
  ["What does it cost?", "SHE is free. Texts are charged at your normal SMS rate, so check you have balance."],
  ["Who can see my data?", "Nobody but you. There is no account and no server. Your contacts get only the texts you send. If you forget the vault PIN, we can't recover it."],
  ["Why isn't it on the Play Store?", "Google limits apps that send SMS. For now you download the file here and allow your browser to install it. On newer phones you may also need to choose \"Allow restricted settings\" in the app's info page."],
  ["Does it work on iPhone?", "Not as an app yet. As a stopgap, open this site's /#/app page in Safari, tap Share, then Add to Home Screen. It works offline, but Apple makes you press send on the SOS text yourself."],
];

const team = [
  ["Tino Britty J", "Developer", "https://www.linkedin.com/in/brittytino/"],
  ["Vergina Sharley MS", "Content writer", "https://www.linkedin.com/in/verginasharley18/"],
  ["Udhaysankar", "Idea pitcher", "https://www.linkedin.com/in/udhayasankar1/"],
];

const moods: { mood: Mood; label: string; h: string; p: string }[] = [
  { mood: "hello", label: "Ready", h: "Meet Mini, the light that walks with you", p: "She's a firefly, minmini in Tamil. When she's glowing, your contacts are set and SHE is ready." },
  { mood: "alert", label: "SOS", h: "She turns red when you need help", p: "Your contacts are being texted. One look tells you the alert is on." },
  { mood: "calm", label: "Breathe", h: "She breathes with you afterwards", p: "In for 4, hold for 4, out for 6. Follow her light until your shoulders drop." },
  { mood: "sleep", label: "Hidden", h: "She knows when to disappear", p: "In disguise there is no Mini and no SHE. Only a calculator." },
];

function MeetMini() {
  const [i, setI] = useState(0);
  const m = moods[i];
  return (
    <section id="mini" className="overflow-hidden bg-[#0f2b33] py-16 text-[#e9f1ef] sm:py-24">
      <div className="mx-auto grid max-w-6xl items-center gap-8 px-5 lg:grid-cols-2">
        <div className="relative mx-auto aspect-square w-full max-w-[30rem]">
          <div className={`absolute inset-[12%] rounded-full blur-3xl transition-colors duration-700 ${m.mood === "alert" ? "bg-[#ff5138]/45" : m.mood === "sleep" ? "bg-[#2c7f8c]/30" : "bg-lamp/35"}`} />
          <Mini3D mood={m.mood} follow className="size-full cursor-pointer" />
        </div>
        <div>
          <div className="min-h-[15rem] sm:min-h-[13rem]" aria-live="polite">
            <h2 className="text-4xl font-extrabold leading-tight tracking-tight lg:text-5xl">{m.h}</h2>
            <p className="mt-4 max-w-md text-lg text-[#c5d8d8]">{m.p}</p>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {moods.map((x, k) => <button key={x.label} aria-pressed={i === k} onClick={() => setI(k)} className={`btn px-4 ${i === k ? "bg-lamp text-petrol" : "border border-[#e9f1ef]/35"}`}>{x.label}</button>)}
          </div>
        </div>
      </div>
    </section>
  );
}

function Story() {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const still = reduced();
    let scene: ReturnType<typeof import("./scene").createScene> | undefined;
    let gone = false, last = 0;
    const off = through(wrap.current!, (p, seen) => {
      last = p;
      scene?.set(p);
      scene?.show(seen);
      setStep(p < 0.22 ? 0 : p < 0.48 ? 1 : p < 0.8 ? 2 : 3);
    });
    void import("./scene").then(({ createScene }) => {
      if (gone || !canvas.current) return;
      try {
        scene = createScene(canvas.current, still);
        scene.set(last);
        canvas.current.animate([{ opacity: 0 }, { opacity: 1 }], { duration: still ? 0 : 1200, fill: "forwards" });
      } catch { /* No WebGL: the plain dark backdrop stays, and the text still tells it. */ }
    }).catch(() => {});
    return () => { gone = true; off(); scene?.dispose(); };
  }, []);

  return (
    <div ref={wrap} className="relative h-[460vh] bg-[#0f2b33] text-[#e9f1ef]">
      <div className="sticky top-0 h-svh overflow-hidden">
        <canvas ref={canvas} className="absolute inset-0 size-full opacity-0" aria-hidden />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0f2b33] via-[#0f2b33]/60 to-transparent to-65% lg:bg-gradient-to-r lg:via-[#0f2b33]/75 lg:to-70%" />
        <div className="relative mx-auto flex h-full max-w-6xl flex-col justify-end px-5 pb-10 lg:justify-center lg:pb-0">
          <div className="grid lg:max-w-xl">
            {story.map((s, i) => {
              const T = i === 0 ? "h1" : "h2";
              return (
                <div key={s.h} aria-hidden={step !== i}
                  className={`col-start-1 row-start-1 self-end transition-all duration-500 motion-reduce:transition-none lg:self-center ${step === i ? "opacity-100" : `pointer-events-none invisible opacity-0 ${step > i ? "-translate-y-8" : "translate-y-8"}`}`}>
                  <T className="font-display text-[2.6rem] font-extrabold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">{s.h}</T>
                  <p className="mt-4 max-w-md text-lg text-[#c5d8d8]">{s.p}</p>
                </div>
              );
            })}
          </div>
          <div className="mt-7 flex flex-wrap gap-3">
            <a href={base + APK} download className="btn-main"><Download size={20} />Get the Android app</a>
            <a href="#features" className="btn border border-[#e9f1ef]/40">See what it does</a>
          </div>
        </div>
      </div>
    </div>
  );
}

const Phone = ({ img, alt }: { img: string; alt: string }) => (
  <div className="phone rounded-[2.4rem] border-[7px] border-[#0a1c22] bg-[#0a1c22] shadow-2xl shadow-black/30 will-change-transform">
    <img src={`${base}/screens/${img}.webp`} alt={alt} width={390} height={800} loading="lazy" className="block w-full rounded-[1.9rem]" />
  </div>
);

export default function Landing() {
  const root = useRef<HTMLDivElement>(null);
  const guide = useRef<HTMLImageElement>(null);
  const { theme, setTheme } = useTheme();
  const isDark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);

  useLayoutEffect(() => {
    if (reduced()) return;
    const el = root.current!;
    const offs = [
      rise(el),
      across([...el.querySelectorAll<HTMLElement>(".feature")], (f, p, i) => {
        const side = i % 2 ? -1 : 1, phone = f.querySelector<HTMLElement>(".phone")!;
        phone.style.transform = `translateY(${110 - 170 * p}px) rotateY(${(42 - 58 * p) * side}deg) rotateX(${16 - 22 * p}deg)`;
      }),
      // Mini flies from side to side beside the features, leaning into each turn.
      across([el.querySelector<HTMLElement>("#features")!], (_f, p) => {
        const fly = guide.current!, a = p * Math.PI * screens.length;
        fly.style.opacity = p > 0.05 && p < 0.95 ? "1" : "0";
        fly.style.transform = `translate(${Math.cos(a) * 44}vw, ${Math.sin(a * 2) * 9}vh) rotate(${Math.sin(a) * 18}deg)`;
      }),
    ];
    return () => offs.forEach((f) => f());
  }, []);

  return (
    <div ref={root}>
      <a href="#features" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-xl focus:bg-lamp focus:p-3 focus:text-petrol">Skip to features</a>
      <header className="fixed inset-x-0 top-0 z-40 text-[#e9f1ef]">
        <div className="mx-auto mt-3 flex max-w-6xl items-center justify-between px-3">
          <a href="#" aria-label="SHE, back to top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0 }); }} className="flex min-h-12 items-center gap-3 rounded-xl bg-[#0f2b33]/90 px-4">
            <img src={logo} alt="" width={40} height={40} className="size-9" /><b className="font-display text-xl">SHE</b><span className="hidden text-sm sm:inline">Secure in Her Environment</span></a>
          <nav aria-label="Main" className="flex items-center gap-1 rounded-xl bg-[#0f2b33]/90 px-1 text-sm font-bold">
            {[["Features", "#features"], ["Guides", "#guides"], ["Install", "#install"], ["FAQ", "#faq"], ["Source", REPO]].map(([l, h]) => <a key={h} href={h} className="hidden min-h-12 items-center px-3 hover:text-lamp sm:flex">{l}</a>)}
            <button aria-label={isDark ? "Use light colours" : "Use dark colours"} onClick={() => setTheme(isDark ? "light" : "dark")} className="grid size-12 place-items-center">{isDark ? <Sun size={20} /> : <Moon size={20} />}</button>
          </nav>
        </div>
      </header>

      <main>
        <Story />

        <MeetMini />

        <img ref={guide} src={hello} alt="" aria-hidden className="pointer-events-none fixed left-1/2 top-1/2 z-0 -ml-14 -mt-14 hidden size-28 opacity-0 transition-opacity duration-500 motion-reduce:hidden xl:block" />
        <section id="features" className="overflow-hidden py-10 sm:py-20">
          <h2 className="sr-only">Features</h2>
          {screens.map((f, i) => (
            <article key={f.img} className="feature relative z-10 mx-auto grid max-w-5xl items-center gap-10 px-5 py-14 sm:grid-cols-2 sm:gap-20 sm:py-20">
              <div data-rise className={i % 2 ? "sm:order-2" : ""}>
                <h3 className="text-4xl font-extrabold leading-tight tracking-tight lg:text-5xl">{f.h}</h3>
                <p className="mt-4 max-w-md text-lg text-muted">{f.p}</p>
              </div>
              <div className="mx-auto w-60 [perspective:1100px] sm:w-72"><Phone img={f.img} alt={`SHE app: ${f.h}`} /></div>
            </article>
          ))}
        </section>

        <section id="guides" className="bg-lamp py-20 text-petrol sm:py-28">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 lg:grid-cols-[2fr_3fr]">
            <div>
              <h2 className="text-4xl font-extrabold leading-tight tracking-tight lg:text-5xl">If something has happened, start here</h2>
              <p className="mt-4 max-w-md text-lg">Plain steps you can read now, without installing anything. It was not your fault.</p>
            </div>
            <ul data-rise className="border-t border-petrol/30">
              {guides.map((g) => (
                <li key={g.id} className="border-b border-petrol/30">
                  <a href={`#/app/help/${g.id}`} className="group flex min-h-16 flex-wrap items-baseline justify-between gap-x-6 py-4">
                    <span className="font-display text-2xl font-bold transition-transform group-hover:translate-x-2">{g.title}</span><span>{g.when}</span></a>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="install" className="mx-auto max-w-5xl px-5 py-20 sm:py-28">
          <h2 className="max-w-2xl text-4xl font-extrabold leading-tight tracking-tight lg:text-5xl">On your phone in two minutes</h2>
          <ol data-rise className="mt-10 grid gap-8 sm:grid-cols-3">
            {steps.map(([h, p], i) => <li key={h} className="border-t-4 border-lamp pt-4"><span className="font-display text-5xl font-extrabold text-lamp-ink">{i + 1}</span><h3 className="mt-2 text-2xl font-bold">{h}</h3><p className="mt-2 text-muted">{p}</p></li>)}
          </ol>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a href={base + APK} download className="btn-main"><Download size={20} />Download for Android</a>
            <span className="text-muted">Android 7 or newer</span>
          </div>
        </section>

        <section id="open" className="overflow-hidden bg-[#0f2b33] py-20 text-[#e9f1ef] sm:py-28">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 lg:grid-cols-[1fr_auto]">
            <div data-rise>
              <h2 className="text-4xl font-extrabold leading-tight tracking-tight lg:text-5xl">Don't take our word for it. Read the code.</h2>
              <p className="mt-4 max-w-xl text-lg text-[#c5d8d8]">A safety app should have nothing to hide. SHE is open source under the MIT licence, and so is everything it's made with: the map, the 3D, the fonts, even the siren.</p>
              <div className="mt-7 flex flex-wrap gap-3"><a href={REPO} className="btn-main"><Code2 size={20} />See the source code</a><a href="#/app/licences" className="btn border border-[#e9f1ef]/40">What it's built with</a></div>
            </div>
            <div className="relative mx-auto grid size-64 place-items-center lg:size-80">
              {[0, 1, 2].map((i) => <span key={i} className="orbit absolute rounded-full border border-lamp/40" style={{ inset: `${i * 13}%`, animationDuration: `${9 + i * 5}s`, animationDirection: i % 2 ? "reverse" : undefined }} />)}
              <img src={logo} alt="" width={192} height={192} className="bob size-28 lg:size-36" />
            </div>
          </div>
        </section>

        <section id="faq" className="mx-auto max-w-3xl px-5 pb-20 sm:pb-28">
          <h2 className="mb-6 text-4xl font-extrabold tracking-tight">Before you rely on it</h2>
          {faqs.map(([q, a]) => (
            <details key={q} className="group border-b border-line">
              <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-4 text-lg font-bold [&::-webkit-details-marker]:hidden">{q}<Plus className="shrink-0 transition-transform group-open:rotate-45" /></summary>
              <p className="max-w-[62ch] pb-5 text-muted">{a}</p>
            </details>
          ))}
        </section>
      </main>

      <footer className="bg-[#0f2b33] py-14 text-[#e9f1ef]">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 sm:grid-cols-2">
          <div>
            <p className="font-display text-2xl font-bold">In danger now? <a className="underline decoration-lamp underline-offset-4" href="tel:112">Call 112</a></p>
            <p className="mt-2 text-[#c5d8d8]">Women Helpline (India): <a className="underline" href="tel:181">181</a></p>
          </div>
          <div>
            <p className="font-bold">Made by</p>
            <ul className="mt-2 space-y-1 text-[#c5d8d8]">{team.map(([n, r, u]) => <li key={n}><a className="underline" href={u} target="_blank" rel="noreferrer">{n}</a>, {r}</li>)}</ul>
          </div>
        </div>
      </footer>
    </div>
  );
}
