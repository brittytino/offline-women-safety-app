// Draws the app icon and logo from Mini's 3D model. Needs `npx vite --port 5199` running, then:
//   node scripts/render-logo.cjs
const { chromium } = require("playwright");
const fs = require("fs");
const res = "android/app/src/main/res";
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage();
  await p.goto("http://localhost:5199/");
  const jobs = [
    // file, px, share of the picture the head fills, corner radius (0.5 = circle, 0 = square), background
    ["public/icon-512.png", 512, 0.6, 0, true], ["public/icon-192.png", 192, 0.6, 0, true], ["public/favicon.png", 64, 0.74, 0.26, true],
    ["src/assets/logo.webp", 192, 0.72, 0.5, true],
    ...[["mdpi", 48], ["hdpi", 72], ["xhdpi", 96], ["xxhdpi", 144], ["xxxhdpi", 192]].flatMap(([d, n]) => [
      [`${res}/mipmap-${d}/ic_launcher.png`, n, 0.7, 0.24, true],
      [`${res}/mipmap-${d}/ic_launcher_foreground.png`, (n * 108) / 48, 0.43, 0, false],
    ]),
  ];
  const out = await p.evaluate(async (jobs) => {
    const THREE = await import("/node_modules/three/build/three.module.js");
    const { buildMini, lightRig } = await import("/src/lib/mascot.ts");
    const big = 1024, c = document.createElement("canvas");
    const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setSize(big, big, false);
    const scene = new THREE.Scene(), mini = buildMini();
    lightRig(scene);
    mini.pose(1, "hello");
    mini.root.rotation.set(0.06, 0, 0);
    mini.root.position.y = 0;
    mini.root.children.find((g) => g.position.y === 0.5).rotation.set(0.02, -0.1, 0.07);
    scene.add(mini.root);
    return jobs.map(([file, px, fill, radius, bg]) => {
      const half = 0.86 / fill; // the head is 1.72 wide
      const cam = new THREE.OrthographicCamera(-half, half, half, -half, 0.1, 50);
      cam.position.set(0, 0.68, 8);
      r.render(scene, cam);
      const o = document.createElement("canvas");
      o.width = o.height = px;
      const g = o.getContext("2d");
      g.imageSmoothingQuality = "high";
      if (bg) {
        g.beginPath(); g.roundRect(0, 0, px, px, px * radius); g.clip();
        const f = g.createRadialGradient(px / 2, px * 0.42, 0, px / 2, px * 0.5, px * 0.72);
        f.addColorStop(0, "#ffd48a"); f.addColorStop(0.45, "#f6b24a"); f.addColorStop(1, "#d98a24");
        g.fillStyle = f; g.fillRect(0, 0, px, px);
      }
      // Halve step by step: one big jump leaves jagged edges on small icons.
      let from = c, n = big;
      while (n / 2 >= px) { const h = document.createElement("canvas"); h.width = h.height = n / 2; const k = h.getContext("2d"); k.imageSmoothingQuality = "high"; k.drawImage(from, 0, 0, n / 2, n / 2); from = h; n /= 2; }
      g.drawImage(from, 0, 0, px, px);
      return [file, o.toDataURL(file.endsWith("webp") ? "image/webp" : "image/png", 0.92)];
    });
  }, jobs);
  for (const [f, u] of out) fs.writeFileSync(f, Buffer.from(u.split(",")[1], "base64"));
  await b.close();
})();
