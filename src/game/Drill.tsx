import { useEffect, useState } from "react";
import { Mini3D } from "@/components/Mini3D";
import { play } from "./fx";
import { Result } from "./Result";
import { award } from "./state";

/** Practises the real SOS steps. Never touches the SOS code, so nothing can be sent. */
export function Drill() {
  const [step, setStep] = useState<"intro" | "wait" | "go" | "count" | "done">("intro");
  const [from, setFrom] = useState(0);
  const [took, setTook] = useState(0);
  const [n, setN] = useState(3);
  const [early, setEarly] = useState(false);
  const [gained, setGained] = useState(0);

  useEffect(() => {
    if (step !== "wait") return;
    const t = setTimeout(() => { setFrom(performance.now()); navigator.vibrate?.(200); setStep("go"); }, 1500 + Math.random() * 2500);
    return () => clearTimeout(t);
  }, [step]);
  useEffect(() => {
    if (step !== "count") return;
    if (n === 0) {
      setGained(award("drill", took < 1500 ? 3 : took < 3000 ? 2 : 1));
      return setStep("done");
    }
    const t = setTimeout(() => setN(n - 1), 700);
    return () => clearTimeout(t);
  }, [step, n, took]);

  if (step === "done")
    return <Result title={`${(took / 1000).toFixed(2)} seconds`} stars={took < 1500 ? 3 : took < 3000 ? 2 : 1} gained={gained} onAgain={() => { setN(3); setStep("intro"); }}
      text="For real, your contacts would now have your text and location. This time nothing was sent." />;
  return (
    <div className={`flex flex-1 flex-col items-center justify-between gap-5 px-5 pb-6 text-center transition-colors duration-200 ${step === "go" ? "bg-lamp/40" : ""}`}>
      <p className="rounded-full bg-lamp px-4 py-2 font-bold text-petrol">Practice. Nothing will be sent.</p>
      <Mini3D mood={step === "go" ? "alert" : step === "wait" ? "calm" : "hello"} className="size-48" />
      <div className="min-h-28" aria-live="assertive">
        <h1 className="text-4xl font-extrabold">{step === "intro" ? "How fast is your thumb?" : step === "wait" ? "Wait for Mini…" : step === "go" ? "Now! Tap SOS" : `Sending in ${n}`}</h1>
        <p className="mt-2 text-lg text-muted">{early ? "Too soon. Wait until she turns red." : step === "intro" ? "When Mini turns red, tap SOS. Practise until it's a habit." : step === "count" ? "In real life you can still cancel here." : ""}</p>
      </div>
      <div className="size-44">
        {step === "intro" ? <button className="btn-main size-full rounded-full text-2xl" onClick={() => { setEarly(false); setStep("wait"); }}>Ready</button>
          : <button className="sos-btn size-full rounded-full font-display text-5xl font-extrabold text-white" onClick={() => {
            if (step === "wait") { setEarly(true); setStep("intro"); play("bad"); }
            if (step === "go") { setTook(performance.now() - from); play("good"); setN(3); setStep("count"); }
          }}>SOS</button>}
      </div>
      <a href="#/app/train" className="btn">Leave practice</a>
    </div>
  );
}
