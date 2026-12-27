// Renders Mini's still pictures from the 3D model. Needs `npx vite --port 5199` running.
const { chromium } = require("playwright");
const fs = require("fs");
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage();
  await p.goto("http://localhost:5199/favicon.png");
  await p.goto("http://localhost:5199/");
  for (const mood of ["hello", "calm", "alert", "sleep"]) {
    const url = await p.evaluate(async (mood) => {
      const { mountMini } = await import("/src/lib/mascot.ts");
      const c = document.createElement("canvas");
      c.style.cssText = "position:fixed;inset:0;width:400px;height:400px;z-index:99";
      document.body.append(c);
      const m = mountMini(c, { still: true });
      m.mood(mood);
      await new Promise((r) => setTimeout(r, 400));
      // The drawing buffer only holds a frame until it is shown, so redraw and read at once.
      const out = await new Promise((r) => { m.mood(mood); requestAnimationFrame(() => r(c.toDataURL("image/webp", 0.9))); });
      m.dispose(); c.remove();
      return out;
    }, mood);
    fs.writeFileSync(`src/assets/mini-${mood}.webp`, Buffer.from(url.split(",")[1], "base64"));
  }
  await b.close();
})();
