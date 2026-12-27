import * as THREE from "three";

/** Mini, the firefly. Built in code: no model file to download, so she works offline. */
export type Mood = "hello" | "calm" | "alert" | "sleep";

/** Colour and outfit earned in training. */
export interface Look { glow?: string; hat?: "none" | "scarf" | "helmet" | "crown" }

export function buildMini(outfit: Look = {}) {
  const glowColor = new THREE.Color(outfit.glow ?? "#ffa726");
  const root = new THREE.Group();
  const mat = (color: number, extra: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.35, ...extra });
  const add = (g: THREE.BufferGeometry, m: THREE.Material, p: [number, number, number], s: [number, number, number] = [1, 1, 1], parent: THREE.Object3D = root) => {
    const x = new THREE.Mesh(g, m);
    x.position.set(...p);
    x.scale.set(...s);
    parent.add(x);
    return x;
  };
  const ball = new THREE.SphereGeometry(1, 40, 28);
  const shell = mat(0x1f6472), belly = mat(0x2c7f8c), ink = mat(0x0b1f26, { roughness: 0.15, clearcoat: 1 }), blush = mat(0xf08a6b, { clearcoat: 0 });
  const tailMat = new THREE.MeshStandardMaterial({ color: glowColor.clone().lerp(new THREE.Color(0xffffff), 0.4), emissive: glowColor, emissiveIntensity: 1.3, roughness: 0.5 });

  const tail = add(ball, tailMat, [0, -0.92, -0.12], [0.56, 0.66, 0.54]);
  for (const y of [-0.72, -0.98]) {
    const band = add(new THREE.TorusGeometry(0.53, 0.035, 10, 48), shell, [0, y, -0.11]);
    band.rotation.x = Math.PI / 2;
    if (y === -0.98) band.scale.setScalar(1.03);
  }
  add(ball, shell, [0, -0.32, -0.04], [0.58, 0.5, 0.52]);

  const head = new THREE.Group();
  head.position.y = 0.5;
  root.add(head);
  add(ball, shell, [0, 0, 0], [0.84, 0.76, 0.76], head);
  add(ball, belly, [0, -0.07, 0.2], [0.7, 0.58, 0.63], head);
  const eyes = [-1, 1].map((s) => {
    const g = new THREE.Group();
    g.position.set(s * 0.3, 0.03, 0.69);
    g.rotation.y = s * 0.32;
    head.add(g);
    add(ball, new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.2, clearcoat: 1 }), [0, 0, 0], [0.215, 0.25, 0.1], g);
    const pupil = new THREE.Group();
    g.add(pupil);
    add(ball, ink, [-s * 0.02, 0, 0.055], [0.145, 0.175, 0.07], pupil);
    add(ball, new THREE.MeshBasicMaterial({ color: 0xffffff }), [0.045 - s * 0.02, 0.07, 0.115], [0.045, 0.05, 0.02], pupil);
    return { g, pupil };
  });
  for (const s of [-1, 1]) add(ball, blush, [s * 0.5, -0.24, 0.6], [0.105, 0.065, 0.04], head).rotation.y = s * 0.6;
  const smile = add(new THREE.TorusGeometry(0.13, 0.026, 10, 24, Math.PI), ink, [0, -0.24, 0.8], [1, 1, 1], head);
  smile.rotation.set(-0.15, 0, Math.PI);
  const gasp = add(ball, ink, [0, -0.32, 0.77], [0.075, 0.1, 0.04], head);

  const feelers = [-1, 1].map((s) => {
    const g = new THREE.Group();
    g.position.set(s * 0.26, 0.64, 0.12);
    head.add(g);
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(s * 0.08, 0.26, 0.02), new THREE.Vector3(s * 0.26, 0.46, 0.08)]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 16, 0.032, 8), shell));
    add(ball, tailMat, [s * 0.26, 0.48, 0.08], [0.095, 0.095, 0.095], g);
    return g;
  });

  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.bezierCurveTo(0.35, 0.75, 1.25, 0.95, 1.35, 0.42);
  wingShape.bezierCurveTo(1.4, 0, 0.6, -0.28, 0, 0);
  const wingGeo = new THREE.ShapeGeometry(wingShape, 24);
  const wingMat = new THREE.MeshPhysicalMaterial({ color: 0xcdeef2, transparent: true, opacity: 0.62, side: THREE.DoubleSide, roughness: 0.2, depthWrite: false });
  const wings = [-1, 1].map((s) => {
    const g = new THREE.Group();
    g.position.set(s * 0.26, -0.12, -0.42);
    const w = new THREE.Mesh(wingGeo, wingMat), w2 = new THREE.Mesh(wingGeo, wingMat);
    w.scale.x = s;
    w2.scale.set(s * 0.66, -0.62, 0.7);
    w2.position.z = 0.03;
    g.add(w, w2);
    root.add(g);
    return g;
  });

  const arms = [-1, 1].map((s) => {
    const g = new THREE.Group();
    g.position.set(s * 0.52, -0.26, 0.2);
    root.add(g);
    add(new THREE.CapsuleGeometry(0.085, 0.3, 6, 14), shell, [s * 0.1, -0.2, 0], [1, 1, 1], g).rotation.z = s * 0.4;
    add(ball, belly, [s * 0.19, -0.4, 0], [0.115, 0.115, 0.115], g);
    return g;
  });

  if (outfit.hat === "scarf") {
    const wool = mat(0xd9482f, { roughness: 0.9, clearcoat: 0 });
    const loop = add(new THREE.TorusGeometry(0.43, 0.12, 12, 40), wool, [0, -0.17, 0.02]);
    loop.rotation.x = Math.PI / 2;
    add(new THREE.CapsuleGeometry(0.1, 0.34, 6, 12), wool, [0.2, -0.42, 0.5]).rotation.z = 0.14;
  } else if (outfit.hat === "helmet") {
    const dome = add(new THREE.SphereGeometry(1, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.46), mat(0xf6b24a, { side: THREE.DoubleSide }), [0, 0.1, -0.02], [0.88, 0.76, 0.84], head);
    dome.rotation.x = -0.16;
    add(new THREE.BoxGeometry(0.16, 0.05, 1.3), mat(0x0f2b33), [0, 0.8, -0.08], [1, 1, 0.7], head);
  } else if (outfit.hat === "crown") {
    const gold = mat(0xffc84a, { metalness: 0.75, roughness: 0.25, side: THREE.DoubleSide });
    add(new THREE.CylinderGeometry(0.33, 0.3, 0.14, 32, 1, true), gold, [0, 0.76, 0], [1, 1, 1], head);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      add(new THREE.ConeGeometry(0.085, 0.24, 10), gold, [Math.sin(a) * 0.32, 0.92, Math.cos(a) * 0.32], [1, 1, 1], head);
    }
  }

  /** t in seconds; look is -1..1 on each axis; breath 0..1 overrides the tail glow. */
  function pose(t: number, mood: Mood, look = { x: 0, y: 0 }, breath?: number) {
    root.position.y = Math.sin(t * (mood === "alert" ? 5 : 1.8)) * (mood === "sleep" ? 0.03 : 0.07);
    root.rotation.z = Math.sin(t * 1.1) * 0.035;
    head.rotation.set(look.y * 0.32 + (mood === "sleep" ? 0.28 : 0), look.x * 0.55, mood === "hello" ? 0.1 : 0);
    const flap = mood === "sleep" ? 0.9 + Math.sin(t * 1.4) * 0.04 : 0.25 + Math.sin(t * (mood === "calm" ? 7 : 24)) * 0.32;
    wings[0].rotation.y = -flap; wings[1].rotation.y = flap;
    arms[0].rotation.z = mood === "alert" ? -1.9 : -0.1;
    arms[1].rotation.z = mood === "hello" ? 1.85 + Math.sin(t * 7) * 0.24 : mood === "alert" ? 1.9 : 0.1;
    const blink = mood === "sleep" ? 0.09 : (t % 3.7) < 0.12 ? 0.1 : mood === "alert" ? 1.14 : breath !== undefined ? 0.5 : 1;
    eyes.forEach(({ g, pupil }) => { g.scale.y = blink; pupil.position.set(look.x * 0.05, -look.y * 0.05, 0); });
    smile.visible = mood !== "alert"; gasp.visible = mood === "alert";
    feelers.forEach((f, i) => { f.rotation.z = Math.sin(t * 2.2 + i) * 0.07 + (mood === "sleep" ? (i ? -0.5 : 0.5) : 0); });
    const glow = breath ?? (mood === "sleep" ? 0.15 : mood === "alert" ? 0.5 + Math.sin(t * 9) * 0.5 : 0.55 + Math.sin(t * 2) * 0.15);
    if (mood === "alert") tailMat.emissive.setHex(0xff4a2a); else tailMat.emissive.copy(glowColor);
    tailMat.emissiveIntensity = 0.35 + glow * 1.5;
    if (breath !== undefined) tail.scale.set(0.5 + breath * 0.16, 0.6 + breath * 0.18, 0.48 + breath * 0.16);
    return glow;
  }
  pose(1, "hello");
  return { root, pose };
}

export function lightRig(scene: THREE.Scene) {
  scene.add(new THREE.HemisphereLight(0xd9f3f5, 0x2b4d55, 2.2));
  const key = new THREE.DirectionalLight(0xfff0d8, 3.2);
  key.position.set(3, 5, 6);
  const rim = new THREE.DirectionalLight(0x8fe0ee, 2.6);
  rim.position.set(-5, 3, -4);
  scene.add(key, rim);
}

export function disposeTree(o: THREE.Object3D) {
  o.traverse((x) => {
    const m = x as THREE.Mesh;
    m.geometry?.dispose();
    if (m.material) ([] as THREE.Material[]).concat(m.material).forEach((k) => k.dispose());
  });
}

/** A small live view of Mini on a transparent canvas. */
export function mountMini(canvas: HTMLCanvasElement, opts: { still?: boolean; follow?: boolean; look?: Look }) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  cam.position.set(0, 0.2, 7);
  cam.lookAt(0, 0.02, 0);
  lightRig(scene);
  const mini = buildMini(opts.look);
  scene.add(mini.root);
  let mood: Mood = "hello", breath: number | undefined, raf = 0, on = true, spin = 0;
  const want = { x: 0, y: 0 }, look = { x: 0, y: 0 };

  const draw = (ms: number) => {
    raf = 0;
    if (!on) return;
    look.x += (want.x - look.x) * 0.1; look.y += (want.y - look.y) * 0.1;
    spin *= 0.94;
    mini.pose(opts.still ? 1 : ms / 1000, mood, look, breath);
    mini.root.rotation.y = look.x * 0.35 + spin;
    r.render(scene, cam);
    if (!opts.still) raf = requestAnimationFrame(draw);
  };
  const kick = () => { if (!raf && on) raf = requestAnimationFrame(draw); };
  const move = (e: PointerEvent) => {
    const b = canvas.getBoundingClientRect();
    want.x = THREE.MathUtils.clamp((e.clientX - b.left - b.width / 2) / (innerWidth / 2), -1, 1);
    want.y = THREE.MathUtils.clamp((e.clientY - b.top - b.height / 2) / (innerHeight / 2), -1, 1);
  };
  if (opts.follow && !opts.still) addEventListener("pointermove", move, { passive: true });
  const ro = new ResizeObserver(() => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    r.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    kick();
  });
  ro.observe(canvas);
  const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; kick(); });
  io.observe(canvas);
  return {
    mood(m: Mood) { mood = m; kick(); },
    breathe(v?: number) { breath = v; kick(); },
    twirl() { if (!opts.still) spin = Math.PI * 2; },
    dispose() {
      on = false;
      cancelAnimationFrame(raf);
      removeEventListener("pointermove", move);
      ro.disconnect(); io.disconnect();
      disposeTree(scene);
      r.dispose();
    },
  };
}
export type MiniHandle = ReturnType<typeof mountMini>;
