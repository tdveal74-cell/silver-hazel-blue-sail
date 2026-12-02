import * as THREE from "three";
import { createAudio } from "@/game/audio";
import {
  CELL_SIZE,
  PLAYER_RADIUS,
  cellCenter,
  circleHitsWall,
  generateMaze,
  isWall,
  type MazeData,
} from "@/game/maze";
import { loadBest, saveBest, useHud, type Phase } from "@/game/store";

export type GameHandle = {
  dispose: () => void;
  enter: () => void;
  pause: () => void;
  restart: (mode: "same" | "new") => void;
  setTouchMove: (x: number, y: number) => void;
  addTouchLook: (dx: number, dy: number) => void;
  setSprint: (on: boolean) => void;
};

type Probe = {
  getYaw: () => number;
  getSpeed: () => number;
  getPos: () => { x: number; z: number };
  setKeys: (codes: string[]) => void;
  resetPose: (x: number, z: number, yaw: number) => void;
  setNoclip: (on: boolean) => void;
  setLook: (mx: number, my: number) => void;
  placeAgainstWall: () => void;
  overlapsWall: () => boolean;
  getCellSize: () => number;
  getRadius: () => number;
  gotoExit: () => void;
};

declare global {
  interface Window {
    __controlsTest?: Probe;
  }
}

const STEP = 1 / 60;
const WALK = 4.7;
const SPRINT = 7.3;
const EYE = 1.62;
const LOOK_SENS = 0.0022;
const PITCH_LIMIT = 1.35;

const noopHandle: GameHandle = {
  dispose: () => {},
  enter: () => {},
  pause: () => {},
  restart: () => {},
  setTouchMove: () => {},
  addTouchLook: () => {},
  setSprint: () => {},
};

export function mountGame(canvas: HTMLCanvasElement, map: HTMLCanvasElement): GameHandle {
  try {
    return start(canvas, map);
  } catch (err) {
    useHud.getState().patch({
      glError: err instanceof Error ? err.message : "The maze failed to start.",
    });
    return noopHandle;
  }
}

function start(canvas: HTMLCanvasElement, map: HTMLCanvasElement): GameHandle {
  const audio = createAudio();
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mobileQuery = window.matchMedia("(pointer: coarse)");
  let mobile = mobileQuery.matches || window.innerWidth < 820;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
  } catch {
    useHud.getState().patch({ glError: "This browser couldn't start the 3D maze." });
    return noopHandle;
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0xb7e3f5, 1);
  if (!mobile) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xb7e3f5);
  scene.fog = new THREE.Fog(0xb7e3f5, 18, 58);

  const camera = new THREE.PerspectiveCamera(75, 1, 0.08, 140);
  camera.rotation.order = "YXZ";

  scene.add(new THREE.HemisphereLight(0xfff6ea, 0xa7c48e, 1.15));
  scene.add(new THREE.AmbientLight(0xfff8ef, 0.42));

  const sun = new THREE.DirectionalLight(0xfff3dc, 1.5);
  sun.position.set(20, 28, 12);
  if (!mobile) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    const span = 17 * CELL_SIZE * 0.62;
    sun.shadow.camera.near = 4;
    sun.shadow.camera.far = 80;
    sun.shadow.camera.left = -span;
    sun.shadow.camera.right = span;
    sun.shadow.camera.top = span;
    sun.shadow.camera.bottom = -span;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.04;
  }
  const sunTarget = new THREE.Object3D();
  sunTarget.position.set((17 * CELL_SIZE) / 2, 0, (17 * CELL_SIZE) / 2);
  sun.target = sunTarget;
  scene.add(sun, sunTarget);

  const fill = new THREE.DirectionalLight(0xeaf6fb, 0.72);
  fill.position.set(-8, 16, 10);
  scene.add(fill);

  const sunMesh = new THREE.Mesh(
    new THREE.SphereGeometry(2.4, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xfff1c4, fog: false }),
  );
  scene.add(sunMesh);

  const cloudGeo = new THREE.SphereGeometry(1, 6, 5);
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xfffaf4, flatShading: true });
  const clouds: THREE.Group[] = [];

  function addCloud(x: number, y: number, z: number, scale: number) {
    const group = new THREE.Group();
    const puffs: Array<[number, number, number, number]> = [
      [0, 0, 0, 1],
      [1.15, 0.12, 0.1, 0.7],
      [-1, 0.05, -0.1, 0.64],
      [0.4, 0.32, 0.2, 0.48],
    ];
    for (const [ox, oy, oz, s] of puffs) {
      const puff = new THREE.Mesh(cloudGeo, cloudMat);
      puff.position.set(ox, oy, oz);
      puff.scale.setScalar(s);
      group.add(puff);
    }
    group.position.set(x, y, z);
    group.scale.setScalar(scale);
    scene.add(group);
    clouds.push(group);
  }

  const cx = (17 * CELL_SIZE) / 2;
  const cz = (17 * CELL_SIZE) / 2;
  addCloud(cx - 8, 11.5, cz - 6, 1.45);
  addCloud(cx + 7, 13, cz + 1, 1.15);
  addCloud(cx - 1, 12.2, cz + 9, 0.95);

  let maze: MazeData = generateMaze();
  let world: THREE.Group | null = null;
  let gemMesh: THREE.InstancedMesh | null = null;
  let ring: THREE.Mesh | null = null;
  let gate: THREE.Group | null = null;
  let lamp: THREE.PointLight | null = null;
  let gemState: Array<{ c: number; r: number; taken: boolean }> = [];
  const explored = new Uint8Array(17 * 17);
  const dummy = new THREE.Object3D();

  const pos = { x: 0, z: 0 };
  const vel = { x: 0, z: 0 };
  let yaw = 0;
  let pitch = 0;
  let phase: Phase = "menu";
  let time = 0;
  let gemsGot = 0;
  let best = loadBest();
  let freshBest = false;
  let noclip = false;
  let bobPhase = 0;
  let stepAcc = 0;
  let punch = 0;
  let lastBump = -10;
  let animT = 0;
  let touchX = 0;
  let touchY = 0;
  let lookDX = 0;
  let lookDY = 0;
  let sprintTouch = false;
  let ignoreUnlock = false;
  let wasLocked = false;
  let probeKeys: Set<string> | null = null;
  const keys = new Set<string>();
  let dragging = false;

  function held(code: string) {
    if (probeKeys) return probeKeys.has(code);
    return keys.has(code);
  }

  function pushHud(force = false) {
    const hud = useHud.getState();
    const timeChanged = Math.abs(hud.time - time) >= 0.05;
    if (
      !force &&
      hud.phase === phase &&
      hud.gems === gemsGot &&
      hud.gemTotal === gemState.length &&
      hud.best === best &&
      hud.freshBest === freshBest &&
      !timeChanged
    ) {
      return;
    }
    hud.patch({
      phase,
      time,
      gems: gemsGot,
      gemTotal: gemState.length,
      best,
      freshBest,
    });
  }

  function reveal(c: number, r: number) {
    const spots: Array<[number, number]> = [
      [c, r],
      [c + 1, r],
      [c - 1, r],
      [c, r + 1],
      [c, r - 1],
    ];
    for (const [nc, nr] of spots) {
      if (nc < 0 || nr < 0 || nc >= maze.cols || nr >= maze.rows) continue;
      if (maze.cells[nr * maze.cols + nc] === 1) continue;
      explored[nr * maze.cols + nc] = 1;
    }
  }

  function halt() {
    vel.x = 0;
    vel.z = 0;
    touchX = 0;
    touchY = 0;
    lookDX = 0;
    lookDY = 0;
    sprintTouch = false;
  }

  function resetPlayer() {
    const start = cellCenter(maze.start);
    pos.x = start.x;
    pos.z = start.z;
    vel.x = 0;
    vel.z = 0;
    yaw = maze.spawnYaw;
    pitch = 0;
    bobPhase = 0;
    stepAcc = 0;
    punch = 0;
    time = 0;
    gemsGot = 0;
    freshBest = false;
    explored.fill(0);
    reveal(maze.start.c, maze.start.r);
    for (const gem of gemState) gem.taken = false;
  }

  function placeSun() {
    const start = cellCenter(maze.start);
    const fx = -Math.sin(maze.spawnYaw);
    const fz = -Math.cos(maze.spawnYaw);
    sunMesh.position.set(start.x + fx * 16 + 6, 14.5, start.z + fz * 12);
  }

  function disposeObject(root: THREE.Object3D) {
    const geos = new Set<THREE.BufferGeometry>();
    const mats = new Set<THREE.Material>();
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) geos.add(mesh.geometry);
      const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((m) => mats.add(m));
      else if (mat) mats.add(mat);
    });
    geos.forEach((geo) => geo.dispose());
    mats.forEach((mat) => mat.dispose());
  }

  function hash01(n: number) {
    let x = n | 0;
    x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
    x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  }

  function buildWorld() {
    if (world) {
      scene.remove(world);
      disposeObject(world);
    }
    gemMesh = null;
    ring = null;
    gate = null;
    lamp = null;
    gemState = maze.gems.map((gem) => ({ c: gem.c, r: gem.r, taken: false }));

    world = new THREE.Group();
    const wallMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
    const capMat = new THREE.MeshLambertMaterial({ color: 0xb5dc8d, flatShading: true });
    const floorMat = new THREE.MeshLambertMaterial({ color: 0xf0e2c8, flatShading: true });
    const mossA = new THREE.Color("#3e9468");
    const mossB = new THREE.Color("#5aaf7c");
    const tint = new THREE.Color();

    let wallCount = 0;
    let floorCount = 0;
    for (let i = 0; i < maze.cells.length; i++) {
      if (maze.cells[i] === 1) wallCount++;
      else floorCount++;
    }

    const walls = new THREE.InstancedMesh(new THREE.BoxGeometry(CELL_SIZE, 1, CELL_SIZE), wallMat, wallCount);
    const caps = new THREE.InstancedMesh(
      new THREE.BoxGeometry(CELL_SIZE * 0.74, 0.2, CELL_SIZE * 0.74),
      capMat,
      wallCount,
    );
    const floors = new THREE.InstancedMesh(
      new THREE.BoxGeometry(CELL_SIZE * 0.96, 0.12, CELL_SIZE * 0.96),
      floorMat,
      floorCount,
    );
    walls.castShadow = !mobile;
    walls.receiveShadow = !mobile;
    caps.castShadow = !mobile;
    floors.receiveShadow = !mobile;
    walls.frustumCulled = false;
    caps.frustumCulled = false;
    floors.frustumCulled = false;

    let wi = 0;
    let fi = 0;
    for (let r = 0; r < maze.rows; r++) {
      for (let c = 0; c < maze.cols; c++) {
        const x = (c + 0.5) * CELL_SIZE;
        const z = (r + 0.5) * CELL_SIZE;
        if (maze.cells[r * maze.cols + c] === 1) {
          const height = 2.5 + hash01(c * 19 + r * 131) * 0.5;
          dummy.position.set(x, height / 2, z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, height, 1);
          dummy.updateMatrix();
          walls.setMatrixAt(wi, dummy.matrix);
          tint.copy(mossA).lerp(mossB, hash01(c * 7 + r * 53));
          walls.setColorAt(wi, tint);
          dummy.position.set(x, height + 0.08, z);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          caps.setMatrixAt(wi, dummy.matrix);
          wi++;
        } else {
          dummy.position.set(x, 0.06, z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          floors.setMatrixAt(fi, dummy.matrix);
          fi++;
        }
      }
    }
    walls.instanceMatrix.needsUpdate = true;
    caps.instanceMatrix.needsUpdate = true;
    floors.instanceMatrix.needsUpdate = true;
    if (walls.instanceColor) walls.instanceColor.needsUpdate = true;

    const groundGeo = new THREE.PlaneGeometry(maze.cols * CELL_SIZE + 50, maze.rows * CELL_SIZE + 50);
    groundGeo.rotateX(-Math.PI / 2);
    const ground = new THREE.Mesh(groundGeo, new THREE.MeshLambertMaterial({ color: 0xd5e4c6 }));
    ground.receiveShadow = !mobile;
    world.add(ground, floors, walls, caps);

    if (gemState.length > 0) {
      gemMesh = new THREE.InstancedMesh(
        new THREE.OctahedronGeometry(0.24, 0),
        new THREE.MeshStandardMaterial({
          color: 0xd96b52,
          emissive: 0xa84832,
          emissiveIntensity: 0.55,
          roughness: 0.32,
          metalness: 0.04,
          flatShading: true,
        }),
        gemState.length,
      );
      gemMesh.frustumCulled = false;
      world.add(gemMesh);
    }

    const exit = cellCenter(maze.exit);
    gate = new THREE.Group();
    gate.position.set(exit.x, 0, exit.z);
    let lookX = exit.x;
    let lookZ = exit.z - CELL_SIZE;
    for (const [dc, dr] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      if (!isWall(maze, maze.exit.c + dc, maze.exit.r + dr)) {
        const neighbor = cellCenter({ c: maze.exit.c + dc, r: maze.exit.r + dr });
        lookX = neighbor.x;
        lookZ = neighbor.z;
        break;
      }
    }
    gate.lookAt(lookX, 0, lookZ);

    const gold = new THREE.MeshStandardMaterial({
      color: 0xf2c56a,
      emissive: 0xe6a23c,
      emissiveIntensity: 0.62,
      roughness: 0.38,
      metalness: 0.06,
      flatShading: true,
    });
    const postGeo = new THREE.BoxGeometry(0.18, 2.2, 0.18);
    const left = new THREE.Mesh(postGeo, gold);
    left.position.set(-0.98, 1.08, 0);
    const right = new THREE.Mesh(postGeo, gold);
    right.position.set(0.98, 1.08, 0);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.16, 0.16), gold);
    lintel.position.set(0, 2.2, 0);
    ring = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.055, 6, 16), gold);
    ring.position.y = 1.22;
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(0.6, 14),
      new THREE.MeshBasicMaterial({
        color: 0xffd98a,
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    disc.position.set(0, 1.22, 0);
    left.castShadow = !mobile;
    right.castShadow = !mobile;
    gate.add(left, right, lintel, ring, disc);
    world.add(gate);

    lamp = new THREE.PointLight(0xffc46b, 2, 9, 2);
    lamp.position.set(exit.x, 1.5, exit.z);
    world.add(lamp);
    scene.add(world);
  }

  function tryLock() {
    if (mobile || phase !== "play") return;
    const target = canvas as HTMLCanvasElement & {
      requestPointerLock: (options?: { unadjustedMovement?: boolean }) => Promise<void> | void;
    };
    let pending: Promise<void> | void;
    try {
      pending = target.requestPointerLock({ unadjustedMovement: true });
    } catch {
      pending = undefined;
    }
    const fallback = () => {
      try {
        canvas.requestPointerLock();
      } catch {
        /* drag to look still works */
      }
    };
    if (pending && typeof (pending as Promise<void>).then === "function") {
      void (pending as Promise<void>).catch(fallback);
    }
  }

  function enter() {
    audio.unlock();
    if (phase === "won") return;
    phase = "play";
    pushHud(true);
    tryLock();
  }

  function pause() {
    if (phase !== "play") return;
    phase = "pause";
    halt();
    if (document.pointerLockElement === canvas) {
      ignoreUnlock = true;
      document.exitPointerLock();
    }
    pushHud(true);
  }

  function win() {
    if (phase === "won") return;
    phase = "won";
    halt();
    freshBest = best === null || time < best;
    if (freshBest) {
      best = time;
      saveBest(time);
    }
    audio.win();
    if (document.pointerLockElement === canvas) {
      ignoreUnlock = true;
      document.exitPointerLock();
    }
    pushHud(true);
  }

  function restart(mode: "same" | "new") {
    audio.unlock();
    if (mode === "new") {
      maze = generateMaze();
      buildWorld();
      placeSun();
    }
    resetPlayer();
    phase = "play";
    pushHud(true);
    tryLock();
  }

  function moveAxis(axis: "x" | "z", delta: number) {
    if (delta === 0) return false;
    const next = pos[axis] + delta;
    const blockedAt = (value: number) =>
      axis === "x"
        ? circleHitsWall(maze, value, pos.z, PLAYER_RADIUS)
        : circleHitsWall(maze, pos.x, value, PLAYER_RADIUS);
    if (!blockedAt(next)) {
      pos[axis] = next;
      return false;
    }
    let lo = pos[axis];
    let hi = next;
    for (let i = 0; i < 10; i++) {
      const mid = (lo + hi) * 0.5;
      if (blockedAt(mid)) hi = mid;
      else lo = mid;
    }
    pos[axis] = lo;
    if (axis === "x") vel.x = 0;
    else vel.z = 0;
    return true;
  }

  function step(dt: number) {
    if (phase !== "play") {
      vel.x = 0;
      vel.z = 0;
      return;
    }

    let forwardAmt = 0;
    let strafeAmt = 0;
    if (held("KeyW") || held("ArrowUp")) forwardAmt += 1;
    if (held("KeyS") || held("ArrowDown")) forwardAmt -= 1;
    if (held("KeyD") || held("ArrowRight")) strafeAmt += 1;
    if (held("KeyA") || held("ArrowLeft")) strafeAmt -= 1;
    forwardAmt += touchY;
    strafeAmt += touchX;
    const mag = Math.hypot(forwardAmt, strafeAmt);
    if (mag > 1) {
      forwardAmt /= mag;
      strafeAmt /= mag;
    }

    // yaw 0 faces world -Z. A strafes -right, D strafes +right.
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);
    const rx = Math.cos(yaw);
    const rz = -Math.sin(yaw);
    const wishX = fx * forwardAmt + rx * strafeAmt;
    const wishZ = fz * forwardAmt + rz * strafeAmt;
    const sprinting = sprintTouch || held("ShiftLeft") || held("ShiftRight");
    const speed = sprinting ? SPRINT : WALK;
    const rate = mag > 0.04 ? 16 : 20;
    const k = 1 - Math.exp(-rate * dt);
    vel.x += (wishX * speed - vel.x) * k;
    vel.z += (wishZ * speed - vel.z) * k;

    const beforeX = pos.x;
    const beforeZ = pos.z;
    if (noclip) {
      pos.x += vel.x * dt;
      pos.z += vel.z * dt;
    } else {
      const incoming = Math.hypot(vel.x, vel.z);
      const hitX = moveAxis("x", vel.x * dt);
      const hitZ = moveAxis("z", vel.z * dt);
      if ((hitX || hitZ) && incoming > 2.4 && animT - lastBump > 0.28) {
        lastBump = animT;
        punch = Math.min(0.08, incoming * 0.012);
        audio.bump();
      }
    }

    const moved = Math.hypot(pos.x - beforeX, pos.z - beforeZ);
    if (moved > 0.012) {
      bobPhase += moved * 2.15;
      stepAcc += moved;
      if (stepAcc > 1.45) {
        stepAcc = 0;
        audio.step();
      }
    }

    time += dt;
    const cellC = Math.floor(pos.x / CELL_SIZE);
    const cellR = Math.floor(pos.z / CELL_SIZE);
    reveal(cellC, cellR);

    if (noclip) return;

    for (const gem of gemState) {
      if (gem.taken) continue;
      const spot = cellCenter(gem);
      const dx = pos.x - spot.x;
      const dz = pos.z - spot.z;
      if (dx * dx + dz * dz < 0.7 * 0.7) {
        gem.taken = true;
        gemsGot++;
        audio.pickup();
        pushHud(true);
      }
    }

    const exit = cellCenter(maze.exit);
    const dx = pos.x - exit.x;
    const dz = pos.z - exit.z;
    if (dx * dx + dz * dz < 0.72 * 0.72) win();
  }

  function drawMap() {
    const cssW = map.clientWidth;
    const cssH = map.clientHeight;
    if (cssW < 2 || cssH < 2) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const bufW = Math.floor(cssW * dpr);
    const bufH = Math.floor(cssH * dpr);
    if (map.width !== bufW || map.height !== bufH) {
      map.width = bufW;
      map.height = bufH;
    }
    const ctx = map.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);
    const pad = 8;
    const cw = (cssW - pad * 2) / maze.cols;
    const ch = (cssH - pad * 2) / maze.rows;
    ctx.fillStyle = "#f3eadc";
    for (let r = 0; r < maze.rows; r++) {
      for (let c = 0; c < maze.cols; c++) {
        const i = r * maze.cols + c;
        if (!explored[i] || maze.cells[i] === 1) continue;
        ctx.fillRect(pad + c * cw + 0.4, pad + r * ch + 0.4, Math.max(0.5, cw - 0.8), Math.max(0.5, ch - 0.8));
      }
    }
    for (const gem of gemState) {
      if (gem.taken) continue;
      const i = gem.r * maze.cols + gem.c;
      if (!explored[i]) continue;
      ctx.fillStyle = "#d96b52";
      ctx.beginPath();
      ctx.arc(pad + (gem.c + 0.5) * cw, pad + (gem.r + 0.5) * ch, Math.max(1.6, cw * 0.22), 0, Math.PI * 2);
      ctx.fill();
    }
    const exitI = maze.exit.r * maze.cols + maze.exit.c;
    if (explored[exitI]) {
      ctx.fillStyle = "#e6a23c";
      const x = pad + (maze.exit.c + 0.5) * cw;
      const y = pad + (maze.exit.r + 0.5) * ch;
      ctx.fillRect(x - cw * 0.26, y - ch * 0.26, cw * 0.52, ch * 0.52);
    }
    const px = pad + (pos.x / CELL_SIZE) * cw;
    const py = pad + (pos.z / CELL_SIZE) * ch;
    const faceX = -Math.sin(yaw);
    const faceZ = -Math.cos(yaw);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(Math.atan2(faceZ, faceX));
    ctx.fillStyle = "#243028";
    ctx.beginPath();
    ctx.moveTo(cw * 0.62, 0);
    ctx.lineTo(-cw * 0.36, cw * 0.34);
    ctx.lineTo(-cw * 0.36, -cw * 0.34);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function render(frameDt: number) {
    if (phase === "play") {
      yaw -= lookDX * 0.0048;
      pitch -= lookDY * 0.0048;
      pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, pitch));
    }
    lookDX = 0;
    lookDY = 0;

    const viewYaw = phase === "menu" ? maze.spawnYaw + Math.sin(animT * 0.32) * 0.12 : yaw;
    const viewPitch = phase === "menu" ? 0.02 : pitch;
    const fx = -Math.sin(viewYaw);
    const fz = -Math.cos(viewYaw);
    const rx = Math.cos(viewYaw);
    const rz = -Math.sin(viewYaw);
    const speedNow = Math.hypot(vel.x, vel.z);
    const bob = reduceMotion ? 0 : Math.sin(bobPhase) * 0.035 * Math.min(1, speedNow / 2);
    const sway = reduceMotion ? 0 : Math.cos(bobPhase * 0.5) * 0.028 * Math.min(1, speedNow / 2);
    punch *= Math.exp(-12 * frameDt);

    camera.position.set(pos.x + rx * sway - fx * punch, EYE + bob, pos.z + rz * sway - fz * punch);
    camera.rotation.y = viewYaw;
    camera.rotation.x = viewPitch;
    camera.rotation.z = reduceMotion ? 0 : -sway * 0.05;

    const sprinting = phase === "play" && (sprintTouch || held("ShiftLeft") || held("ShiftRight"));
    const wantFov = sprinting ? 80 : 75;
    if (Math.abs(camera.fov - wantFov) > 0.04) {
      camera.fov += (wantFov - camera.fov) * (1 - Math.exp(-8 * frameDt));
      camera.updateProjectionMatrix();
    }

    if (gemMesh) {
      for (let i = 0; i < gemState.length; i++) {
        const gem = gemState[i]!;
        const spot = cellCenter(gem);
        dummy.position.set(
          spot.x,
          gem.taken ? -8 : 0.98 + Math.sin(animT * 2 + i * 0.7) * 0.08,
          spot.z,
        );
        dummy.rotation.set(animT * 0.5, animT * 1.15 + i, animT * 0.2);
        dummy.scale.setScalar(gem.taken || reduceMotion ? (gem.taken ? 0.0001 : 1) : 1);
        if (!gem.taken && reduceMotion) dummy.rotation.set(0.4, i, 0);
        dummy.updateMatrix();
        gemMesh.setMatrixAt(i, dummy.matrix);
      }
      gemMesh.instanceMatrix.needsUpdate = true;
    }

    if (gate) {
      const s = 1 + Math.sin(animT * 2.1) * 0.03;
      gate.scale.set(s, s, s);
    }
    if (ring && !reduceMotion) ring.rotation.z = animT * 0.45;
    if (lamp) lamp.intensity = 1.85 + Math.sin(animT * 2.6) * 0.4;
    if (phase !== "menu") drawMap();
    pushHud(false);
    renderer.render(scene, camera);
  }

  function resize() {
    const parent = canvas.parentElement;
    if (!parent) return;
    const w = parent.clientWidth;
    const h = parent.clientHeight;
    if (w < 2 || h < 2) return;
    mobile = mobileQuery.matches || w < 820;
    renderer.setPixelRatio(Math.min(mobile ? 1.35 : 1.75, window.devicePixelRatio || 1));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  const abort = new AbortController();
  const signal = abort.signal;

  window.addEventListener(
    "keydown",
    (event) => {
      if (!event.repeat) keys.add(event.code);
      if (event.code.startsWith("Arrow") || event.code === "Space") event.preventDefault();
      if ((phase === "menu" || phase === "pause") && (event.code === "Enter" || event.code === "Space")) {
        event.preventDefault();
        enter();
      }
    },
    { signal },
  );
  window.addEventListener("keyup", (event) => keys.delete(event.code), { signal });
  window.addEventListener(
    "blur",
    () => {
      keys.clear();
      sprintTouch = false;
      touchX = 0;
      touchY = 0;
      dragging = false;
    },
    { signal },
  );
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) {
        keys.clear();
        last = performance.now();
      }
    },
    { signal },
  );
  document.addEventListener(
    "pointerlockchange",
    () => {
      const locked = document.pointerLockElement === canvas;
      if (locked) {
        wasLocked = true;
        ignoreUnlock = false;
        return;
      }
      if (ignoreUnlock) {
        ignoreUnlock = false;
        wasLocked = false;
        return;
      }
      if (wasLocked && phase === "play") {
        wasLocked = false;
        phase = "pause";
        halt();
        pushHud(true);
      }
    },
    { signal },
  );

  canvas.addEventListener(
    "click",
    () => {
      if (phase === "menu" || phase === "pause") enter();
      else if (phase === "play" && !mobile && document.pointerLockElement !== canvas) tryLock();
    },
    { signal },
  );
  canvas.addEventListener(
    "pointerdown",
    (event) => {
      if (mobile || phase !== "play" || event.button !== 0) return;
      if (document.pointerLockElement === canvas) return;
      dragging = true;
    },
    { signal },
  );
  window.addEventListener(
    "pointerup",
    () => {
      dragging = false;
    },
    { signal },
  );
  window.addEventListener(
    "pointermove",
    (event) => {
      if (phase !== "play") return;
      const locked = document.pointerLockElement === canvas;
      if (!locked && !dragging) return;
      const sens = locked ? LOOK_SENS : 0.0031;
      yaw -= event.movementX * sens;
      pitch -= event.movementY * sens;
      pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, pitch));
    },
    { signal },
  );
  canvas.addEventListener("contextmenu", (event) => event.preventDefault(), { signal });

  const resizeObserver = new ResizeObserver(() => resize());
  if (canvas.parentElement) resizeObserver.observe(canvas.parentElement);

  let dead = false;
  let acc = 0;
  let last = performance.now();
  let raf = 0;

  function frame(now: number) {
    if (dead) return;
    raf = requestAnimationFrame(frame);
    let frameDt = (now - last) / 1000;
    last = now;
    if (frameDt < 0) frameDt = 0;
    if (frameDt > 0.1) frameDt = 0.1;
    animT += frameDt;
    acc += frameDt;
    let steps = 0;
    while (acc >= STEP && steps < 5) {
      step(STEP);
      acc -= STEP;
      steps++;
    }
    render(frameDt);
  }

  buildWorld();
  resetPlayer();
  placeSun();
  resize();
  pushHud(true);
  render(0.016);
  raf = requestAnimationFrame(frame);

  const qa =
    import.meta.env.DEV || new URLSearchParams(window.location.search).has("qa");
  if (qa) {
    window.__controlsTest = {
      getYaw: () => yaw,
      getSpeed: () => Math.hypot(vel.x, vel.z),
      getPos: () => ({ x: pos.x, z: pos.z }),
      setKeys: (codes) => {
        probeKeys = codes.length > 0 ? new Set(codes) : null;
        if (codes.length > 0 && (phase === "menu" || phase === "pause")) {
          phase = "play";
          pushHud(true);
        }
      },
      resetPose: (x, z, nextYaw) => {
        pos.x = x;
        pos.z = z;
        yaw = nextYaw;
        pitch = 0;
        vel.x = 0;
        vel.z = 0;
      },
      setNoclip: (on) => {
        noclip = on;
      },
      setLook: (mx, my) => {
        yaw -= mx * LOOK_SENS;
        pitch -= my * LOOK_SENS;
        pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, pitch));
      },
      placeAgainstWall: () => {
        pos.x = CELL_SIZE + PLAYER_RADIUS + 0.15;
        pos.z = (maze.start.r + 0.5) * CELL_SIZE;
        vel.x = 0;
        vel.z = 0;
        yaw = Math.PI / 2;
        pitch = 0;
        noclip = false;
        phase = "play";
        pushHud(true);
      },
      gotoExit: () => {
        const exit = cellCenter(maze.exit);
        pos.x = exit.x;
        pos.z = exit.z;
        vel.x = 0;
        vel.z = 0;
        noclip = false;
        phase = "play";
        pushHud(true);
      },
      overlapsWall: () => circleHitsWall(maze, pos.x, pos.z, PLAYER_RADIUS),
      getCellSize: () => CELL_SIZE,
      getRadius: () => PLAYER_RADIUS,
    };
  }

  return {
    dispose: () => {
      dead = true;
      cancelAnimationFrame(raf);
      abort.abort();
      resizeObserver.disconnect();
      if (window.__controlsTest) delete window.__controlsTest;
      if (world) disposeObject(world);
      cloudGeo.dispose();
      cloudMat.dispose();
      sunMesh.geometry.dispose();
      (sunMesh.material as THREE.Material).dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
    enter,
    pause,
    restart,
    setTouchMove: (x, y) => {
      touchX = x;
      touchY = y;
    },
    addTouchLook: (dx, dy) => {
      lookDX += Math.max(-90, Math.min(90, dx));
      lookDY += Math.max(-90, Math.min(90, dy));
    },
    setSprint: (on) => {
      sprintTouch = on;
    },
  };
}
