import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "app.she.safety",
  appName: "SHE",
  webDir: "dist-native",
  android: { adjustMarginsForEdgeToEdge: "force", backgroundColor: "#0f2b33" },
};

export default config;
