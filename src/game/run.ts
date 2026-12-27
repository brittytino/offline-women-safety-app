import * as THREE from "three";
import { buildMini, disposeTree, type Look } from "@/lib/mascot";

/**
 * Night Walk: carry Mini's light home along a three-lane street.
 * Lights fill the lantern, puddles and roadworks dim it, and it slowly fades by itself.
 * There are no attackers: the game is about light, not about dodging blame.
 */
export interface RunEvents { hud(h: { lights: number; lantern: number; way: number }): void; end(r: { lights: number; home: boolean }): void; hit(): void; pick(): void }
const LANES = [-1.7, 0, 1.7], LENGTH = 620;

export function createRun(canvas: HTMLCanvasElement, look: Look, ev: RunEvents) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  r.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const scene = new THREE.Scene();
  const night = new THREE.Color(0x0f2b33);
  scene.background = night;
  scene.fog = new THREE.Fog(night, 14, 58);
  const cam = new THREE.PerspectiveCamera(58, 1, 0.1, 90);
  scene.add(new THREE.HemisphereLight(0x9fd3dd, 0x12313a, 2));
  const moon = new THREE.DirectionalLight(0xcdeef5, 1.6);
  moon.position.set(-4, 9, 5);
  scene.add(moon);
  const lamp = new THREE.PointLight(0xffb84d, 30, 14, 1.6);
  scene.add(lamp);

  const flat = (c: number) => new THREE.MeshLambertMaterial({ color: c });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 140), flat(0x24555f));
  road.rotation.x = -Math.PI / 2;
  const land = new THREE.Mesh(new THREE.PlaneGeometry(120, 140), flat(0x17404b));
  land.rotation.x = -Math.PI / 2;
  land.position.y = -0.03;
  scene.add(road, land);

  // Everything below is recycled as it passes, so a run never allocates.
  const dashes = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.09, 1.1), new THREE.MeshBasicMaterial({ color: 0x4f8b96 }), 56);
  const box = new THREE.BoxGeometry(1, 1, 1);
  const houses = new THREE.InstancedMesh(box, new THREE.MeshLambertMaterial(), 44);
  const glass = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.42, 0.52), new THREE.MeshBasicMaterial({ color: 0xffdf9e, side: THREE.DoubleSide }), 44 * 6);
  const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.07, 3.4, 6), flat(0x3c6a74), 20);
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffe0a6 }), 20);
  for (const x of [dashes, houses, glass, poles, bulbs]) { x.frustumCulled = false; scene.add(x); }
  const col = new THREE.Color();
  const size = Array.from({ length: 44 }, () => ({ w: 2.6 + Math.random(), h: 2.4 + Math.random() * 6, lit: Array.from({ length: 6 }, () => Math.random() < 0.6) }));
  size.forEach((_, i) => houses.setColorAt(i, col.setHSL(0.53, 0.32, 0.2 + Math.random() * 0.12)));

  const walker = new THREE.Group();
  const coat = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.15, 20), new THREE.MeshLambertMaterial({ color: 0xf6b24a, emissive: 0x5a3606 }));
  coat.position.y = 0.72;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 20, 14), new THREE.MeshLambertMaterial({ color: 0x8a5637, emissive: 0x24110a }));
  head.position.y = 1.44;
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 14), flat(0x120d0c));
  hair.position.set(0, 1.49, 0.07);
  const braid = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.5, 6, 10), flat(0x120d0c));
  braid.position.set(0, 1.12, 0.31);
  walker.add(coat, head, hair, braid);
  scene.add(walker);
  const mini = buildMini(look);
  const miniAt = new THREE.Group();
  miniAt.scale.setScalar(0.36);
  miniAt.add(mini.root);
  scene.add(miniAt);

  type Thing = { kind: "light" | "puddle" | "works"; lane: number; at: number; mesh: THREE.Object3D; live: boolean };
  const lightGeo = new THREE.IcosahedronGeometry(0.21, 1), lightMat = new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xffa726, emissiveIntensity: 1.4 });
  const puddleGeo = new THREE.CircleGeometry(0.72, 28), puddleMat = new THREE.MeshStandardMaterial({ color: 0x7fc6d6, roughness: 0.12, metalness: 0.4 });
  const make = {
    light: () => new THREE.Mesh(lightGeo, lightMat),
    puddle: () => { const m = new THREE.Mesh(puddleGeo, puddleMat); m.rotation.x = -Math.PI / 2; return m; },
    works: () => {
      const g = new THREE.Group();
      for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(box, flat(i % 2 ? 0xf4efe4 : 0xe0592f)); b.scale.set(0.34, 0.32, 0.1); b.position.set(-0.51 + i * 0.34, 0.72, 0); g.add(b); }
      for (const x of [-0.55, 0.55]) { const l = new THREE.Mesh(box, flat(0x9db4b6)); l.scale.set(0.08, 0.9, 0.08); l.position.set(x, 0.45, 0); g.add(l); }
      return g;
    },
  };
  const pool: Thing[] = [];
  const put = (kind: Thing["kind"], lane: number, at: number) => {
    let t = pool.find((x) => !x.live && x.kind === kind);
    if (!t) { t = { kind, lane, at, live: true, mesh: make[kind]() }; pool.push(t); scene.add(t.mesh); }
    Object.assign(t, { lane, at, live: true });
    t.mesh.visible = true;
    t.mesh.position.x = LANES[lane];
  };

  const home = new THREE.Group();
  const wall = new THREE.Mesh(box, flat(0x3e7883)); wall.scale.set(5.4, 3.6, 3); wall.position.y = 1.8;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 2, 4), flat(0xb5522d)); roof.position.y = 4.6; roof.rotation.y = Math.PI / 4;
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.2), new THREE.MeshBasicMaterial({ color: 0xffdf9e })); door.position.set(0, 1.1, 1.52);
  home.add(wall, roof, door);
  scene.add(home);

  let lane = 1, x = 0, way = 0, lantern = 1, lights = 0, nextRow = 16, state: "ready" | "run" | "over" = "ready", raf = 0, last = 0, bump = 0, hudAt = 0, dead = false;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
  const turned = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), flatQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
  const wrap = (z: number, span: number) => ((z % span) + span) % span;

  function street() {
    for (let i = 0; i < 56; i++) dashes.setMatrixAt(i, m.compose(v.set(i % 2 ? 0.85 : -0.85, 0.01, 8 - wrap((i >> 1) * 3 - way, 84)), flatQ, s.setScalar(1)));
    for (let i = 0; i < 44; i++) {
      const side = i % 2 ? 1 : -1, z = 8 - wrap((i >> 1) * 3.9 - way, 85.8), { w, h, lit } = size[i];
      houses.setMatrixAt(i, m.compose(v.set(side * (5.9 + w / 2), h / 2, z), q, s.set(w, h, 3)));
      for (let k = 0; k < 6; k++) {
        const y = 0.9 + (k >> 1) * 1.15;
        glass.setMatrixAt(i * 6 + k, lit[k] && y < h - 0.4 ? m.compose(v.set(side * 5.88, y, z - 0.65 + (k % 2) * 1.3), turned, s.setScalar(1)) : zero);
      }
    }
    for (let i = 0; i < 20; i++) {
      const side = i % 2 ? 1 : -1, z = 8 - wrap((i >> 1) * 8.6 + (i % 2) * 4.3 - way, 86);
      poles.setMatrixAt(i, m.compose(v.set(side * 3.5, 1.7, z), q, s.setScalar(1)));
      bulbs.setMatrixAt(i, m.compose(v.set(side * 3.5, 3.5, z), q, s.setScalar(1)));
    }
    for (const x of [dashes, houses, glass, poles, bulbs]) x.instanceMatrix.needsUpdate = true;
  }

  function spawn() {
    while (nextRow < way + 62 && nextRow < LENGTH - 14) {
      // At least one lane is always clear.
      const free = Math.floor(Math.random() * 3), hard = way / LENGTH;
      for (let l = 0; l < 3; l++) {
        if (l === free) { for (let k = 0; k < 3; k++) put("light", l, nextRow + k * 1.7); }
        else if (Math.random() < 0.48 + hard * 0.34) put(Math.random() < 0.5 ? "puddle" : "works", l, nextRow + 1.6);
      }
      nextRow += 12 - hard * 2.5;
    }
  }

  function finish(atHome: boolean) { state = "over"; ev.end({ lights, home: atHome }); }

  function frame(ms: number) {
    raf = 0;
    if (dead) return;
    const dt = Math.min(0.05, (ms - last) / 1000 || 0), t = ms / 1000;
    last = ms;
    if (state === "run") {
      way += dt * (9 + (way / LENGTH) * 5.5) * (bump > 0 ? 0.55 : 1);
      lantern -= dt * 0.028;
      bump = Math.max(0, bump - dt);
      spawn();
    }
    x += (LANES[lane] - x) * Math.min(1, dt * 11);
    for (const o of pool) {
      if (!o.live) continue;
      const z = way - o.at;
      o.mesh.position.z = z;
      if (o.kind === "light") { o.mesh.position.y = 0.85 + Math.sin(t * 3 + o.at) * 0.1; o.mesh.rotation.y = t * 2; }
      else o.mesh.position.y = o.kind === "puddle" ? 0.015 : 0;
      if (z > 7) { o.live = false; o.mesh.visible = false; continue; }
      if (state === "run" && Math.abs(z) < 0.55 && Math.abs(x - LANES[o.lane]) < 0.85) {
        if (o.kind === "light") { o.live = false; o.mesh.visible = false; lights++; lantern = Math.min(1, lantern + 0.045); ev.pick(); }
        else if (bump <= 0) { bump = 0.9; lantern -= 0.2; ev.hit(); }
      }
    }
    if (state === "run") {
      if (way >= LENGTH - 5) finish(true);
      else if (lantern <= 0) { lantern = 0; finish(false); }
      if (ms - hudAt > 90) { hudAt = ms; ev.hud({ lights, lantern: Math.max(0, lantern), way: way / LENGTH }); }
    }
    street();
    home.position.z = way - LENGTH - 1;
    home.visible = home.position.z > -70;
    const step = state === "run" ? Math.abs(Math.sin(t * 9)) * 0.1 : 0;
    walker.position.set(x, step, 0);
    walker.rotation.z = (x - LANES[lane]) * 0.16 + (bump > 0 ? Math.sin(t * 30) * 0.1 : 0);
    braid.rotation.x = -0.15 - step * 2;
    miniAt.position.set(x + 0.78, 1.85 + Math.sin(t * 2) * 0.1, -0.3);
    miniAt.rotation.y = 0.35;
    mini.pose(t, bump > 0 ? "alert" : "hello");
    lamp.position.set(x + 0.5, 2, -0.8);
    lamp.intensity = 8 + lantern * 42;
    (scene.fog as THREE.Fog).far = 24 + lantern * 36;
    const tall = cam.aspect < 0.8 ? 1.25 : 1;
    cam.position.set(x * 0.45, 3.7 * tall, 6.1 * tall);
    cam.lookAt(x * 0.3, 1, -5.5);
    r.render(scene, cam);
    raf = requestAnimationFrame(frame);
  }

  const ro = new ResizeObserver(() => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    r.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
  });
  ro.observe(canvas);
  raf = requestAnimationFrame(frame);

  return {
    start() {
      pool.forEach((o) => { o.live = false; o.mesh.visible = false; });
      lane = 1; way = 0; lantern = 1; lights = 0; nextRow = 16; bump = 0; state = "run";
    },
    pause(p: boolean) { if (state !== "over") state = p ? "ready" : "run"; },
    steer(d: -1 | 1) { if (state === "run") lane = Math.max(0, Math.min(2, lane + d)); },
    dispose() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); disposeTree(scene); lightGeo.dispose(); lightMat.dispose(); puddleGeo.dispose(); puddleMat.dispose(); r.dispose(); },
  };
}
export type Run = ReturnType<typeof createRun>;
