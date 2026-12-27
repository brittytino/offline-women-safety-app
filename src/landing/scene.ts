import * as THREE from "three";
import { buildMini } from "@/lib/mascot";

/**
 * The walk home: one lit street through a night city, told by scroll progress (0 to 1).
 *   0.00-0.25  she sets off, the city is lit
 *   0.25-0.50  the network drops: every window goes dark, the street lamps stay on
 *   0.50-0.80  SOS: a pulse leaves her and reaches three homes
 *   0.80-1.00  home, door open
 */
const PETROL = 0x0f2b33, LAMP = 0xf6b24a, SOS = 0xff5138;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const span = (p: number, a: number, b: number) => { const t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t); };

function rng(seed: number) {
  return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
}

function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(0.25, "rgba(255,255,255,.45)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function createScene(canvas: HTMLCanvasElement, still: boolean) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PETROL);
  scene.fog = new THREE.Fog(PETROL, 16, 52);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  const rand = rng(41);

  const path = new THREE.CatmullRomCurve3(
    [[-3, 22], [1, 14], [6, 8], [2, 1], [-5, -5], [-3, -13], [4, -19], [3, -25]].map(([x, z]) => new THREE.Vector3(x, 0, z)),
  );
  const samples = path.getSpacedPoints(160);
  const distToPath = (x: number, z: number) => Math.min(...samples.map((p) => Math.hypot(p.x - x, p.z - z)));

  scene.add(new THREE.HemisphereLight(0x8fc4cf, 0x0a1c22, 1.5));
  const moon = new THREE.DirectionalLight(0xbfe3ea, 1.5);
  moon.position.set(-8, 14, 6);
  scene.add(moon);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshLambertMaterial({ color: 0x17404b }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // City blocks, kept clear of the street.
  type Block = { x: number; z: number; w: number; d: number; h: number };
  const blocks: Block[] = [];
  for (let x = -26; x <= 26; x += 3.1)
    for (let z = -34; z <= 28; z += 3.1) {
      const bx = x + (rand() - 0.5) * 0.7, bz = z + (rand() - 0.5) * 0.7;
      const d = distToPath(bx, bz);
      if (d < 2.7) continue;
      blocks.push({ x: bx, z: bz, w: 1.6 + rand() * 0.9, d: 1.6 + rand() * 0.9, h: 0.9 + rand() * (d < 5 ? 1.5 : 4) });
    }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const box = new THREE.BoxGeometry(1, 1, 1);
  const city = new THREE.InstancedMesh(box, new THREE.MeshLambertMaterial(), blocks.length);
  const tint = new THREE.Color();
  blocks.forEach((b, i) => {
    city.setMatrixAt(i, m.compose(new THREE.Vector3(b.x, b.h / 2, b.z), q.identity(), new THREE.Vector3(b.w, b.h, b.d)));
    city.setColorAt(i, tint.setHSL(0.53, 0.32, 0.2 + rand() * 0.1));
  });
  scene.add(city);

  // Windows on the two faces the camera sees most.
  const wins: THREE.Matrix4[] = [];
  for (const b of blocks)
    for (let y = 0.5; y < b.h - 0.2; y += 0.52)
      for (let k = -1; k <= 1; k++) {
        if (rand() < 0.45) wins.push(new THREE.Matrix4().compose(new THREE.Vector3(b.x + k * b.w * 0.28, y, b.z + b.d / 2 + 0.01), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)));
        if (rand() < 0.3) wins.push(new THREE.Matrix4().compose(new THREE.Vector3(b.x + (b.x > 0 ? -1 : 1) * (b.w / 2 + 0.01), y, b.z + k * b.d * 0.28), new THREE.Quaternion().setFromAxisAngle(up, (b.x > 0 ? -1 : 1) * Math.PI / 2), new THREE.Vector3(1, 1, 1)));
      }
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffdf9e, transparent: true });
  const windows = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.2, 0.26), winMat, wins.length);
  wins.forEach((w, i) => windows.setMatrixAt(i, w));
  scene.add(windows);

  // Street: a flat ribbon following the path, and the part already walked, lit.
  const ribbon = (width: number, y: number, mat: THREE.Material) => {
    const n = 200, pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const p = path.getPointAt(i / n), t = path.getTangentAt(i / n);
      pos.push(p.x - t.z * width, y, p.z + t.x * width, p.x + t.z * width, y, p.z - t.x * width);
      if (i < n) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, mat);
    scene.add(mesh);
    return mesh;
  };
  ribbon(1.15, 0.01, new THREE.MeshLambertMaterial({ color: 0x24555f, side: THREE.DoubleSide }));
  const trail = ribbon(0.09, 0.03, new THREE.MeshBasicMaterial({ color: LAMP, side: THREE.DoubleSide }));
  const trailCount = trail.geometry.index!.count;

  const glow = glowTexture();
  const sprite = (color: number, size: number, overlay = false) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: !overlay, transparent: true }));
    s.scale.setScalar(size);
    scene.add(s);
    return s;
  };

  // Street lamps.
  const poleMat = new THREE.MeshLambertMaterial({ color: 0x3c6a74 });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffe0a6 });
  for (let i = 0; i < 11; i++) {
    const u = 0.04 + i * 0.092, p = path.getPointAt(u), t = path.getTangentAt(u), side = i % 2 ? 1 : -1;
    const x = p.x + t.z * 1.45 * side, z = p.z - t.x * 1.45 * side;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 1.7, 6), poleMat);
    pole.position.set(x, 0.85, z);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), lampMat);
    bulb.position.set(x, 1.74, z);
    scene.add(pole, bulb);
    sprite(LAMP, 1.9, true).position.copy(bulb.position);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(1.5, 24), new THREE.MeshBasicMaterial({ map: glow, color: LAMP, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending }));
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(x, 0.025 + i * 0.0005, z);
    scene.add(pool);
  }

  // Her.
  const her = new THREE.Group();
  const coat = new THREE.MeshLambertMaterial({ color: LAMP, emissive: 0x7a4a08 });
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.72, 16), coat);
  body.position.y = 0.42;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), new THREE.MeshLambertMaterial({ color: 0x8a5637, emissive: 0x2a1408 }));
  head.position.y = 0.88;
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshLambertMaterial({ color: 0x120d0c }));
  hair.position.set(0, 0.9, -0.02);
  her.add(body, head, hair);
  scene.add(her);
  const aura = sprite(LAMP, 2.6, true);

  // Mini lights the way.
  const mini = buildMini();
  const miniSpot = new THREE.Group();
  mini.root.traverse((o) => { o.renderOrder = 2; });
  miniSpot.add(mini.root);
  miniSpot.scale.setScalar(0.3);
  scene.add(miniSpot);
  const miniGlow = sprite(LAMP, 1.5, true);
  const miniAt = new THREE.Vector3();

  // Homes that receive the SOS, and hers at the end.
  const house = (x: number, z: number, ry: number, s = 1) => {
    const g = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.1, 1.3), new THREE.MeshLambertMaterial({ color: 0x3e7883 }));
    wall.position.y = 0.55;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.25, 0.7, 4), new THREE.MeshLambertMaterial({ color: 0xb5522d }));
    roof.position.y = 1.45;
    roof.rotation.y = Math.PI / 4;
    const doorMat = new THREE.MeshBasicMaterial({ color: 0x1b3c45 });
    const door = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.72), doorMat);
    door.position.set(0, 0.36, 0.66);
    g.add(wall, roof, door);
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    g.scale.setScalar(s);
    scene.add(g);
    return { g, doorMat };
  };
  const clear = (x: number, z: number) => {
    // Take away any block standing where a house goes.
    blocks.forEach((b, i) => { if (Math.hypot(b.x - x, b.z - z) < 2.4) city.setMatrixAt(i, m.makeScale(0, 0, 0)); });
    wins.forEach((w, i) => { const e = w.elements; if (Math.hypot(e[12] - x, e[14] - z) < 3.3) windows.setMatrixAt(i, m.makeScale(0, 0, 0)); });
  };
  const sosAt = path.getPointAt(0.6);
  const targets = [[-9.5, -3], [4.5, -7], [-10, -13]].map(([x, z], i) => {
    clear(x, z);
    const h = house(x, z, [0.7, -0.5, 0.6][i], 1.1);
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(sosAt.x, 0.9, sosAt.z), new THREE.Vector3((x + sosAt.x) / 2, 5.2, (z + sosAt.z) / 2), new THREE.Vector3(x, 1.7, z));
    const arc = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.045, 6), new THREE.MeshBasicMaterial({ color: SOS }));
    scene.add(arc);
    const halo = sprite(LAMP, 0.01, true);
    halo.position.set(x, 1, z);
    return { ...h, arc, halo, n: arc.geometry.index!.count };
  });
  const end = path.getPointAt(1);
  clear(end.x, end.z - 1.8);
  const home = house(end.x, end.z - 1.6, 0, 1.5);
  const homeGlow = sprite(0xffca7a, 0.01, true);
  homeGlow.position.set(end.x, 0.8, end.z - 0.2);

  const rings = [0, 1, 2].map(() => {
    const r = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 72), new THREE.MeshBasicMaterial({ color: SOS, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    r.rotation.x = -Math.PI / 2;
    r.position.set(sosAt.x, 0.06, sosAt.z);
    scene.add(r);
    return r;
  });

  const lit = new THREE.Color(0xffd28a), dark = new THREE.Color(0x1b3c45);
  const look = new THREE.Vector3(), lookAt = new THREE.Vector3(), eye = new THREE.Vector3();
  let p = 0, target = 0, first = true, raf = 0, visible = true;

  function frame(time: number) {
    p = still || first ? target : p + (target - p) * 0.09;
    const t = still ? 0 : time / 1000;
    // She stops while the SOS goes out, then walks on.
    const u = clamp(0.1 + span(p, 0, 0.5) * 0.5 + span(p, 0.76, 1) * 0.395);
    const pos = path.getPointAt(u), dir = path.getTangentAt(u);
    her.position.set(pos.x, still ? 0 : Math.abs(Math.sin(t * 5)) * 0.04, pos.z);
    her.rotation.y = Math.atan2(dir.x, dir.z);
    trail.geometry.setDrawRange(0, Math.floor((trailCount * u) / 6) * 6);

    const net = 1 - span(p, 0.24, 0.36);
    winMat.opacity = net * 0.95 + span(p, 0.86, 1) * 0.5;
    const sos = span(p, 0.5, 0.54) * (1 - span(p, 0.78, 0.84));
    aura.position.set(pos.x, 0.6, pos.z);
    (aura.material as THREE.SpriteMaterial).color.setHex(sos > 0.5 ? SOS : LAMP);
    aura.scale.setScalar(2.6 + sos * 2 + Math.sin(t * 3) * 0.15);

    rings.forEach((r, i) => {
      const k = (t * 0.4 + i / 3) % 1;
      r.scale.setScalar(0.4 + k * 8);
      (r.material as THREE.MeshBasicMaterial).opacity = sos * (1 - k) * 0.8;
      r.visible = sos > 0.01;
    });
    targets.forEach((h, i) => {
      const k = span(p, 0.54 + i * 0.05, 0.63 + i * 0.05);
      h.arc.geometry.setDrawRange(0, Math.floor((h.n * k) / 6) * 6);
      h.arc.visible = k > 0 && p < 0.86;
      const on = clamp((k - 0.85) / 0.15);
      h.doorMat.color.lerpColors(dark, lit, on);
      h.halo.scale.setScalar(0.01 + on * 5);
    });
    const arrive = span(p, 0.88, 0.99);
    home.doorMat.color.lerpColors(dark, lit, arrive);
    homeGlow.scale.setScalar(0.01 + arrive * 6);

    miniAt.set(pos.x + dir.x * 0.5 + 0.75, 1.55 + Math.sin(t * 1.7) * 0.12 + sos * 0.35, pos.z + dir.z * 0.5 + Math.cos(t * 1.3) * 0.12);
    if (first || still) miniSpot.position.copy(miniAt); else miniSpot.position.lerp(miniAt, 0.07);
    mini.pose(still ? 1 : t, sos > 0.5 ? "alert" : "hello");
    miniSpot.lookAt(camera.position.x, miniSpot.position.y + 0.6, camera.position.z);
    miniGlow.position.copy(miniSpot.position).y -= 0.28;
    (miniGlow.material as THREE.SpriteMaterial).color.setHex(sos > 0.5 ? SOS : LAMP);

    // Camera: over the city, down beside her, up to see the pulse, low at the door.
    const near = span(p, 0.02, 0.24), high = span(p, 0.46, 0.58) * (1 - span(p, 0.78, 0.92)), door = span(p, 0.8, 0.98);
    const wide = camera.aspect < 0.9 ? 1.25 : 1;
    eye.set(
      pos.x + (7 - near * 2.5 - door * 3.4) * wide,
      (9.5 - near * 4.4 + high * 5.5 - door * 2.6) * wide,
      pos.z + (12 - near * 4.5 + high * 3.5 - door * 1.2) * wide,
    );
    look.set(pos.x - high * 2, 0.8, pos.z - 2.4 + door * 1.2);
    if (first || still) { camera.position.copy(eye); lookAt.copy(look); }
    else { camera.position.lerp(eye, 0.08); lookAt.lerp(look, 0.08); }
    camera.lookAt(lookAt);
    first = false;
    renderer.render(scene, camera);
  }

  const loop = (time: number) => { raf = 0; if (!visible) return; frame(time); if (!still) raf = requestAnimationFrame(loop); };
  const kick = () => { if (!raf && visible) raf = requestAnimationFrame(loop); };

  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // On wide screens she sits right of the text; on phones, above it.
    if (camera.aspect > 1.2) camera.setViewOffset(w, h, -w * 0.17, 0, w, h);
    else camera.setViewOffset(w, h, 0, h * 0.15, w, h);
    camera.updateProjectionMatrix();
    kick();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  return {
    set(v: number) { target = clamp(v); if (still) kick(); },
    show(v: boolean) { visible = v; kick(); },
    dispose() {
      cancelAnimationFrame(raf);
      raf = 0; visible = false;
      ro.disconnect();
      scene.traverse((o) => {
        const x = o as THREE.Mesh;
        x.geometry?.dispose();
        if (x.material) ([] as THREE.Material[]).concat(x.material).forEach((k) => k.dispose());
      });
      glow.dispose();
      renderer.dispose();
    },
  };
}
