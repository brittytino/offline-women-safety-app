import React, { lazy, Suspense } from "react";
import ReactDOM from "react-dom/client";
import { ThemeProvider } from "@/components/theme-provider";
import { isNative } from "@/lib/native";
import { usePath } from "@/lib/router";
import "./index.css";

const SafetyApp = lazy(() => import("./app/App"));
// The Android build never shows the landing page, so it isn't bundled there.
const Landing = __NATIVE__ ? SafetyApp : lazy(() => import("./landing/Landing"));

function Root() {
  const path = usePath();
  return <Suspense fallback={null}>{isNative || path[0] === "app" ? <SafetyApp /> : <Landing />}</Suspense>;
}

if (!__NATIVE__) void import("virtual:pwa-register").then(({ registerSW }) => registerSW({ immediate: true }));

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode><ThemeProvider><Root /></ThemeProvider></React.StrictMode>,
);
