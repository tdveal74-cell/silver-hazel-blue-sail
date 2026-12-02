import { i as useHud, n as loadBest, r as saveBest } from "./routes-De_Md26Z.mjs";
import { C as TorusGeometry, S as SphereGeometry, _ as PerspectiveCamera, a as Color, b as SRGBColorSpace, c as Group, d as Mesh, f as MeshBasicMaterial, g as OctahedronGeometry, h as Object3D, i as CircleGeometry, l as HemisphereLight, m as MeshStandardMaterial, n as AmbientLight, o as DirectionalLight, p as MeshLambertMaterial, r as BoxGeometry, s as Fog, t as WebGLRenderer, u as InstancedMesh, v as PlaneGeometry, x as Scene, y as PointLight } from "../_libs/three.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/engine-DxRDaN-v.js
function createAudio() {
	let ctx = null;
	function ac() {
		if (!ctx) ctx = new AudioContext();
		if (ctx.state === "suspended") ctx.resume();
		return ctx;
	}
	function tone(freq, dur, type, gain, delay = 0) {
		if (!ctx) return;
		const c = ctx;
		const t0 = c.currentTime + delay;
		const osc = c.createOscillator();
		const amp = c.createGain();
		osc.type = type;
		osc.frequency.setValueAtTime(freq, t0);
		amp.gain.setValueAtTime(gain, t0);
		amp.gain.exponentialRampToValueAtTime(1e-4, t0 + dur);
		osc.connect(amp);
		amp.connect(c.destination);
		osc.start(t0);
		osc.stop(t0 + dur + .02);
	}
	return {
		unlock: () => {
			ac();
		},
		step: () => tone(90 + Math.random() * 30, .045, "triangle", .018),
		pickup: () => {
			tone(540, .1, "sine", .05);
			tone(810, .14, "sine", .04, .07);
		},
		bump: () => tone(70, .07, "square", .012),
		win: () => {
			[
				523,
				659,
				784,
				1046
			].forEach((freq, i) => tone(freq, .22, "triangle", .05, i * .11));
		}
	};
}
var CELL_SIZE = 2.6;
var PLAYER_RADIUS = .36;
function mulberry32(seed) {
	let a = seed >>> 0;
	return () => {
		a |= 0;
		a = a + 1831565813 | 0;
		let t = Math.imul(a ^ a >>> 15, 1 | a);
		t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
		return ((t ^ t >>> 14) >>> 0) / 4294967296;
	};
}
function cellCenter(cell, cellSize = CELL_SIZE) {
	return {
		x: (cell.c + .5) * cellSize,
		z: (cell.r + .5) * cellSize
	};
}
function isWall(maze, c, r) {
	if (c < 0 || r < 0 || c >= maze.cols || r >= maze.rows) return true;
	return maze.cells[r * maze.cols + c] === 1;
}
/** Circle vs grid AABBs. Outside the maze counts as solid. */
function circleHitsWall(maze, x, z, radius) {
	const s = maze.cellSize;
	const minC = Math.floor((x - radius) / s);
	const maxC = Math.floor((x + radius) / s);
	const minR = Math.floor((z - radius) / s);
	const maxR = Math.floor((z + radius) / s);
	const r2 = radius * radius - 1e-8;
	for (let r = minR; r <= maxR; r++) for (let c = minC; c <= maxC; c++) {
		if (!isWall(maze, c, r)) continue;
		const minX = c * s;
		const maxX = minX + s;
		const minZ = r * s;
		const maxZ = minZ + s;
		const cx = x < minX ? minX : x > maxX ? maxX : x;
		const cz = z < minZ ? minZ : z > maxZ ? maxZ : z;
		const dx = x - cx;
		const dz = z - cz;
		if (dx * dx + dz * dz < r2) return true;
	}
	return false;
}
var DIRS = [
	[
		1,
		0,
		-Math.PI / 2
	],
	[
		0,
		1,
		Math.PI
	],
	[
		-1,
		0,
		Math.PI / 2
	],
	[
		0,
		-1,
		0
	]
];
function generateMaze(seed = Math.floor(Math.random() * 1e9)) {
	const cols = 17;
	const rows = 17;
	const cells = (/* @__PURE__ */ new Uint8Array(289)).fill(1);
	const rnd = mulberry32(seed);
	const at = (c, r) => r * cols + c;
	const open = (c, r) => c >= 0 && r >= 0 && c < cols && r < rows && cells[at(c, r)] === 0;
	cells[at(1, 1)] = 0;
	const stack = [[1, 1]];
	const steps = [
		[2, 0],
		[-2, 0],
		[0, 2],
		[0, -2]
	];
	while (stack.length) {
		const [c, r] = stack[stack.length - 1];
		const opts = [];
		for (const d of steps) {
			const nc = c + d[0];
			const nr = r + d[1];
			if (nc <= 0 || nr <= 0 || nc >= 16 || nr >= 16) continue;
			if (cells[at(nc, nr)] === 0) continue;
			opts.push(d);
		}
		if (opts.length === 0) {
			stack.pop();
			continue;
		}
		const d = opts[Math.floor(rnd() * opts.length)];
		cells[at(c + d[0] / 2, r + d[1] / 2)] = 0;
		cells[at(c + d[0], r + d[1])] = 0;
		stack.push([c + d[0], r + d[1]]);
	}
	const dist = (/* @__PURE__ */ new Int32Array(289)).fill(-1);
	const queue = [[1, 1]];
	dist[at(1, 1)] = 0;
	let qi = 0;
	let far = {
		c: 1,
		r: 1
	};
	let best = 0;
	let reached = 0;
	while (qi < queue.length) {
		const [c, r] = queue[qi++];
		reached++;
		const nd = dist[at(c, r)];
		if (nd > best) {
			best = nd;
			far = {
				c,
				r
			};
		}
		for (const [dc, dr] of [
			[1, 0],
			[-1, 0],
			[0, 1],
			[0, -1]
		]) {
			const nc = c + dc;
			const nr = r + dr;
			if (!open(nc, nr) || dist[at(nc, nr)] !== -1) continue;
			dist[at(nc, nr)] = nd + 1;
			queue.push([nc, nr]);
		}
	}
	let openCount = 0;
	for (let i = 0; i < cells.length; i++) if (cells[i] === 0) openCount++;
	if (reached !== openCount) throw new Error("Maze generator left a sealed room.");
	let spawnYaw = 0;
	let vista = null;
	for (const [dc, dr, yaw] of DIRS) {
		if (!open(1 + dc, 1 + dr)) continue;
		spawnYaw = yaw;
		const farC = 1 + dc * 2;
		const farR = 1 + dr * 2;
		vista = open(farC, farR) ? {
			c: farC,
			r: farR
		} : {
			c: 1 + dc,
			r: 1 + dr
		};
		break;
	}
	const deadEnds = [];
	for (let r = 1; r < 16; r++) for (let c = 1; c < 16; c++) {
		if (!open(c, r)) continue;
		if (c === 1 && r === 1) continue;
		if (c === far.c && r === far.r) continue;
		let n = 0;
		for (const [dc, dr] of [
			[1, 0],
			[-1, 0],
			[0, 1],
			[0, -1]
		]) if (open(c + dc, r + dr)) n++;
		if (n === 1) deadEnds.push({
			c,
			r
		});
	}
	for (let i = deadEnds.length - 1; i > 0; i--) {
		const j = Math.floor(rnd() * (i + 1));
		const tmp = deadEnds[i];
		deadEnds[i] = deadEnds[j];
		deadEnds[j] = tmp;
	}
	const gems = deadEnds.slice(0, 12);
	const has = (cell) => gems.some((g) => g.c === cell.c && g.r === cell.r);
	if (vista && !(vista.c === far.c && vista.r === far.r) && !(vista.c === 1 && vista.r === 1) && !has(vista)) gems.push(vista);
	if (gems.length < 8) {
		const extra = [];
		for (let r = 1; r < 16; r++) for (let c = 1; c < 16; c++) {
			if (!open(c, r)) continue;
			if (c === 1 && r === 1 || c === far.c && r === far.r) continue;
			if (has({
				c,
				r
			})) continue;
			extra.push({
				c,
				r
			});
		}
		for (let i = extra.length - 1; i > 0 && gems.length < 8; i--) {
			const j = Math.floor(rnd() * (i + 1));
			const pick = extra[j];
			extra[j] = extra[i];
			gems.push(pick);
		}
	}
	return {
		cols,
		rows,
		cells,
		cellSize: CELL_SIZE,
		start: {
			c: 1,
			r: 1
		},
		exit: far,
		gems,
		spawnYaw,
		seed
	};
}
var STEP = 1 / 60;
var WALK = 4.7;
var SPRINT = 7.3;
var EYE = 1.62;
var LOOK_SENS = .0022;
var PITCH_LIMIT = 1.35;
var noopHandle = {
	dispose: () => {},
	enter: () => {},
	pause: () => {},
	restart: () => {},
	setTouchMove: () => {},
	addTouchLook: () => {},
	setSprint: () => {}
};
function mountGame(canvas, map) {
	try {
		return start(canvas, map);
	} catch (err) {
		useHud.getState().patch({ glError: err instanceof Error ? err.message : "The maze failed to start." });
		return noopHandle;
	}
}
function start(canvas, map) {
	const audio = createAudio();
	const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	const mobileQuery = window.matchMedia("(pointer: coarse)");
	let mobile = mobileQuery.matches || window.innerWidth < 820;
	let renderer;
	try {
		renderer = new WebGLRenderer({
			canvas,
			antialias: true,
			alpha: false,
			powerPreference: "high-performance"
		});
	} catch {
		useHud.getState().patch({ glError: "This browser couldn't start the 3D maze." });
		return noopHandle;
	}
	renderer.outputColorSpace = SRGBColorSpace;
	renderer.toneMapping = 4;
	renderer.toneMappingExposure = 1.05;
	renderer.setClearColor(12051445, 1);
	if (!mobile) {
		renderer.shadowMap.enabled = true;
		renderer.shadowMap.type = 2;
	}
	const scene = new Scene();
	scene.background = new Color(12051445);
	scene.fog = new Fog(12051445, 18, 58);
	const camera = new PerspectiveCamera(75, 1, .08, 140);
	camera.rotation.order = "YXZ";
	scene.add(new HemisphereLight(16774890, 10994830, 1.15));
	scene.add(new AmbientLight(16775407, .42));
	const sun = new DirectionalLight(16774108, 1.5);
	sun.position.set(20, 28, 12);
	if (!mobile) {
		sun.castShadow = true;
		sun.shadow.mapSize.set(1024, 1024);
		const span = 17 * CELL_SIZE * .62;
		sun.shadow.camera.near = 4;
		sun.shadow.camera.far = 80;
		sun.shadow.camera.left = -span;
		sun.shadow.camera.right = span;
		sun.shadow.camera.top = span;
		sun.shadow.camera.bottom = -span;
		sun.shadow.bias = -6e-4;
		sun.shadow.normalBias = .04;
	}
	const sunTarget = new Object3D();
	sunTarget.position.set(17 * CELL_SIZE / 2, 0, 17 * CELL_SIZE / 2);
	sun.target = sunTarget;
	scene.add(sun, sunTarget);
	const fill = new DirectionalLight(15398651, .72);
	fill.position.set(-8, 16, 10);
	scene.add(fill);
	const sunMesh = new Mesh(new SphereGeometry(2.4, 10, 8), new MeshBasicMaterial({
		color: 16773572,
		fog: false
	}));
	scene.add(sunMesh);
	const cloudGeo = new SphereGeometry(1, 6, 5);
	const cloudMat = new MeshLambertMaterial({
		color: 16775924,
		flatShading: true
	});
	const clouds = [];
	function addCloud(x, y, z, scale) {
		const group = new Group();
		for (const [ox, oy, oz, s] of [
			[
				0,
				0,
				0,
				1
			],
			[
				1.15,
				.12,
				.1,
				.7
			],
			[
				-1,
				.05,
				-.1,
				.64
			],
			[
				.4,
				.32,
				.2,
				.48
			]
		]) {
			const puff = new Mesh(cloudGeo, cloudMat);
			puff.position.set(ox, oy, oz);
			puff.scale.setScalar(s);
			group.add(puff);
		}
		group.position.set(x, y, z);
		group.scale.setScalar(scale);
		scene.add(group);
		clouds.push(group);
	}
	const cx = 17 * CELL_SIZE / 2;
	const cz = 17 * CELL_SIZE / 2;
	addCloud(cx - 8, 11.5, cz - 6, 1.45);
	addCloud(cx + 7, 13, cz + 1, 1.15);
	addCloud(cx - 1, 12.2, cz + 9, .95);
	let maze = generateMaze();
	let world = null;
	let gemMesh = null;
	let ring = null;
	let gate = null;
	let lamp = null;
	let gemState = [];
	const explored = /* @__PURE__ */ new Uint8Array(289);
	const dummy = new Object3D();
	const pos = {
		x: 0,
		z: 0
	};
	const vel = {
		x: 0,
		z: 0
	};
	let yaw = 0;
	let pitch = 0;
	let phase = "menu";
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
	let probeKeys = null;
	const keys = /* @__PURE__ */ new Set();
	let dragging = false;
	function held(code) {
		if (probeKeys) return probeKeys.has(code);
		return keys.has(code);
	}
	function pushHud(force = false) {
		const hud = useHud.getState();
		const timeChanged = Math.abs(hud.time - time) >= .05;
		if (!force && hud.phase === phase && hud.gems === gemsGot && hud.gemTotal === gemState.length && hud.best === best && hud.freshBest === freshBest && !timeChanged) return;
		hud.patch({
			phase,
			time,
			gems: gemsGot,
			gemTotal: gemState.length,
			best,
			freshBest
		});
	}
	function reveal(c, r) {
		const spots = [
			[c, r],
			[c + 1, r],
			[c - 1, r],
			[c, r + 1],
			[c, r - 1]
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
	function disposeObject(root) {
		const geos = /* @__PURE__ */ new Set();
		const mats = /* @__PURE__ */ new Set();
		root.traverse((obj) => {
			const mesh = obj;
			if (mesh.geometry) geos.add(mesh.geometry);
			const mat = mesh.material;
			if (Array.isArray(mat)) mat.forEach((m) => mats.add(m));
			else if (mat) mats.add(mat);
		});
		geos.forEach((geo) => geo.dispose());
		mats.forEach((mat) => mat.dispose());
	}
	function hash01(n) {
		let x = n | 0;
		x = Math.imul(x ^ x >>> 16, 2146121005);
		x = Math.imul(x ^ x >>> 15, 2221713035);
		return ((x ^ x >>> 16) >>> 0) / 4294967296;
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
		gemState = maze.gems.map((gem) => ({
			c: gem.c,
			r: gem.r,
			taken: false
		}));
		world = new Group();
		const wallMat = new MeshLambertMaterial({
			color: 16777215,
			flatShading: true
		});
		const capMat = new MeshLambertMaterial({
			color: 11918477,
			flatShading: true
		});
		const floorMat = new MeshLambertMaterial({
			color: 15786696,
			flatShading: true
		});
		const mossA = new Color("#3e9468");
		const mossB = new Color("#5aaf7c");
		const tint = new Color();
		let wallCount = 0;
		let floorCount = 0;
		for (let i = 0; i < maze.cells.length; i++) if (maze.cells[i] === 1) wallCount++;
		else floorCount++;
		const walls = new InstancedMesh(new BoxGeometry(CELL_SIZE, 1, CELL_SIZE), wallMat, wallCount);
		const caps = new InstancedMesh(new BoxGeometry(CELL_SIZE * .74, .2, CELL_SIZE * .74), capMat, wallCount);
		const floors = new InstancedMesh(new BoxGeometry(CELL_SIZE * .96, .12, CELL_SIZE * .96), floorMat, floorCount);
		walls.castShadow = !mobile;
		walls.receiveShadow = !mobile;
		caps.castShadow = !mobile;
		floors.receiveShadow = !mobile;
		walls.frustumCulled = false;
		caps.frustumCulled = false;
		floors.frustumCulled = false;
		let wi = 0;
		let fi = 0;
		for (let r = 0; r < maze.rows; r++) for (let c = 0; c < maze.cols; c++) {
			const x = (c + .5) * CELL_SIZE;
			const z = (r + .5) * CELL_SIZE;
			if (maze.cells[r * maze.cols + c] === 1) {
				const height = 2.5 + hash01(c * 19 + r * 131) * .5;
				dummy.position.set(x, height / 2, z);
				dummy.rotation.set(0, 0, 0);
				dummy.scale.set(1, height, 1);
				dummy.updateMatrix();
				walls.setMatrixAt(wi, dummy.matrix);
				tint.copy(mossA).lerp(mossB, hash01(c * 7 + r * 53));
				walls.setColorAt(wi, tint);
				dummy.position.set(x, height + .08, z);
				dummy.scale.set(1, 1, 1);
				dummy.updateMatrix();
				caps.setMatrixAt(wi, dummy.matrix);
				wi++;
			} else {
				dummy.position.set(x, .06, z);
				dummy.rotation.set(0, 0, 0);
				dummy.scale.set(1, 1, 1);
				dummy.updateMatrix();
				floors.setMatrixAt(fi, dummy.matrix);
				fi++;
			}
		}
		walls.instanceMatrix.needsUpdate = true;
		caps.instanceMatrix.needsUpdate = true;
		floors.instanceMatrix.needsUpdate = true;
		if (walls.instanceColor) walls.instanceColor.needsUpdate = true;
		const groundGeo = new PlaneGeometry(maze.cols * CELL_SIZE + 50, maze.rows * CELL_SIZE + 50);
		groundGeo.rotateX(-Math.PI / 2);
		const ground = new Mesh(groundGeo, new MeshLambertMaterial({ color: 14017734 }));
		ground.receiveShadow = !mobile;
		world.add(ground, floors, walls, caps);
		if (gemState.length > 0) {
			gemMesh = new InstancedMesh(new OctahedronGeometry(.24, 0), new MeshStandardMaterial({
				color: 14248786,
				emissive: 11028530,
				emissiveIntensity: .55,
				roughness: .32,
				metalness: .04,
				flatShading: true
			}), gemState.length);
			gemMesh.frustumCulled = false;
			world.add(gemMesh);
		}
		const exit = cellCenter(maze.exit);
		gate = new Group();
		gate.position.set(exit.x, 0, exit.z);
		let lookX = exit.x;
		let lookZ = exit.z - CELL_SIZE;
		for (const [dc, dr] of [
			[1, 0],
			[-1, 0],
			[0, 1],
			[0, -1]
		]) if (!isWall(maze, maze.exit.c + dc, maze.exit.r + dr)) {
			const neighbor = cellCenter({
				c: maze.exit.c + dc,
				r: maze.exit.r + dr
			});
			lookX = neighbor.x;
			lookZ = neighbor.z;
			break;
		}
		gate.lookAt(lookX, 0, lookZ);
		const gold = new MeshStandardMaterial({
			color: 15910250,
			emissive: 15114812,
			emissiveIntensity: .62,
			roughness: .38,
			metalness: .06,
			flatShading: true
		});
		const postGeo = new BoxGeometry(.18, 2.2, .18);
		const left = new Mesh(postGeo, gold);
		left.position.set(-.98, 1.08, 0);
		const right = new Mesh(postGeo, gold);
		right.position.set(.98, 1.08, 0);
		const lintel = new Mesh(new BoxGeometry(2.14, .16, .16), gold);
		lintel.position.set(0, 2.2, 0);
		ring = new Mesh(new TorusGeometry(.7, .055, 6, 16), gold);
		ring.position.y = 1.22;
		const disc = new Mesh(new CircleGeometry(.6, 14), new MeshBasicMaterial({
			color: 16767370,
			transparent: true,
			opacity: .3,
			side: 2,
			depthWrite: false
		}));
		disc.position.set(0, 1.22, 0);
		left.castShadow = !mobile;
		right.castShadow = !mobile;
		gate.add(left, right, lintel, ring, disc);
		world.add(gate);
		lamp = new PointLight(16761963, 2, 9, 2);
		lamp.position.set(exit.x, 1.5, exit.z);
		world.add(lamp);
		scene.add(world);
	}
	function tryLock() {
		if (mobile || phase !== "play") return;
		const target = canvas;
		let pending;
		try {
			pending = target.requestPointerLock({ unadjustedMovement: true });
		} catch {
			pending = void 0;
		}
		const fallback = () => {
			try {
				canvas.requestPointerLock();
			} catch {}
		};
		if (pending && typeof pending.then === "function") pending.catch(fallback);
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
	function restart(mode) {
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
	function moveAxis(axis, delta) {
		if (delta === 0) return false;
		const next = pos[axis] + delta;
		const blockedAt = (value) => axis === "x" ? circleHitsWall(maze, value, pos.z, PLAYER_RADIUS) : circleHitsWall(maze, pos.x, value, PLAYER_RADIUS);
		if (!blockedAt(next)) {
			pos[axis] = next;
			return false;
		}
		let lo = pos[axis];
		let hi = next;
		for (let i = 0; i < 10; i++) {
			const mid = (lo + hi) * .5;
			if (blockedAt(mid)) hi = mid;
			else lo = mid;
		}
		pos[axis] = lo;
		if (axis === "x") vel.x = 0;
		else vel.z = 0;
		return true;
	}
	function step(dt) {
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
		const fx = -Math.sin(yaw);
		const fz = -Math.cos(yaw);
		const rx = Math.cos(yaw);
		const rz = -Math.sin(yaw);
		const wishX = fx * forwardAmt + rx * strafeAmt;
		const wishZ = fz * forwardAmt + rz * strafeAmt;
		const speed = sprintTouch || held("ShiftLeft") || held("ShiftRight") ? SPRINT : WALK;
		const k = 1 - Math.exp(-(mag > .04 ? 16 : 20) * dt);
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
			if ((hitX || hitZ) && incoming > 2.4 && animT - lastBump > .28) {
				lastBump = animT;
				punch = Math.min(.08, incoming * .012);
				audio.bump();
			}
		}
		const moved = Math.hypot(pos.x - beforeX, pos.z - beforeZ);
		if (moved > .012) {
			bobPhase += moved * 2.15;
			stepAcc += moved;
			if (stepAcc > 1.45) {
				stepAcc = 0;
				audio.step();
			}
		}
		time += dt;
		reveal(Math.floor(pos.x / CELL_SIZE), Math.floor(pos.z / CELL_SIZE));
		if (noclip) return;
		for (const gem of gemState) {
			if (gem.taken) continue;
			const spot = cellCenter(gem);
			const dx = pos.x - spot.x;
			const dz = pos.z - spot.z;
			if (dx * dx + dz * dz < .7 * .7) {
				gem.taken = true;
				gemsGot++;
				audio.pickup();
				pushHud(true);
			}
		}
		const exit = cellCenter(maze.exit);
		const dx = pos.x - exit.x;
		const dz = pos.z - exit.z;
		if (dx * dx + dz * dz < .5184) win();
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
		const cw = (cssW - 16) / maze.cols;
		const ch = (cssH - 16) / maze.rows;
		ctx.fillStyle = "#f3eadc";
		for (let r = 0; r < maze.rows; r++) for (let c = 0; c < maze.cols; c++) {
			const i = r * maze.cols + c;
			if (!explored[i] || maze.cells[i] === 1) continue;
			ctx.fillRect(pad + c * cw + .4, pad + r * ch + .4, Math.max(.5, cw - .8), Math.max(.5, ch - .8));
		}
		for (const gem of gemState) {
			if (gem.taken) continue;
			const i = gem.r * maze.cols + gem.c;
			if (!explored[i]) continue;
			ctx.fillStyle = "#d96b52";
			ctx.beginPath();
			ctx.arc(pad + (gem.c + .5) * cw, pad + (gem.r + .5) * ch, Math.max(1.6, cw * .22), 0, Math.PI * 2);
			ctx.fill();
		}
		const exitI = maze.exit.r * maze.cols + maze.exit.c;
		if (explored[exitI]) {
			ctx.fillStyle = "#e6a23c";
			const x = pad + (maze.exit.c + .5) * cw;
			const y = pad + (maze.exit.r + .5) * ch;
			ctx.fillRect(x - cw * .26, y - ch * .26, cw * .52, ch * .52);
		}
		const px = pad + pos.x / CELL_SIZE * cw;
		const py = pad + pos.z / CELL_SIZE * ch;
		const faceX = -Math.sin(yaw);
		const faceZ = -Math.cos(yaw);
		ctx.save();
		ctx.translate(px, py);
		ctx.rotate(Math.atan2(faceZ, faceX));
		ctx.fillStyle = "#243028";
		ctx.beginPath();
		ctx.moveTo(cw * .62, 0);
		ctx.lineTo(-cw * .36, cw * .34);
		ctx.lineTo(-cw * .36, -cw * .34);
		ctx.closePath();
		ctx.fill();
		ctx.restore();
	}
	function render(frameDt) {
		if (phase === "play") {
			yaw -= lookDX * .0048;
			pitch -= lookDY * .0048;
			pitch = Math.max(-1.35, Math.min(PITCH_LIMIT, pitch));
		}
		lookDX = 0;
		lookDY = 0;
		const viewYaw = phase === "menu" ? maze.spawnYaw + Math.sin(animT * .32) * .12 : yaw;
		const viewPitch = phase === "menu" ? .02 : pitch;
		const fx = -Math.sin(viewYaw);
		const fz = -Math.cos(viewYaw);
		const rx = Math.cos(viewYaw);
		const rz = -Math.sin(viewYaw);
		const speedNow = Math.hypot(vel.x, vel.z);
		const bob = reduceMotion ? 0 : Math.sin(bobPhase) * .035 * Math.min(1, speedNow / 2);
		const sway = reduceMotion ? 0 : Math.cos(bobPhase * .5) * .028 * Math.min(1, speedNow / 2);
		punch *= Math.exp(-12 * frameDt);
		camera.position.set(pos.x + rx * sway - fx * punch, EYE + bob, pos.z + rz * sway - fz * punch);
		camera.rotation.y = viewYaw;
		camera.rotation.x = viewPitch;
		camera.rotation.z = reduceMotion ? 0 : -sway * .05;
		const wantFov = phase === "play" && (sprintTouch || held("ShiftLeft") || held("ShiftRight")) ? 80 : 75;
		if (Math.abs(camera.fov - wantFov) > .04) {
			camera.fov += (wantFov - camera.fov) * (1 - Math.exp(-8 * frameDt));
			camera.updateProjectionMatrix();
		}
		if (gemMesh) {
			for (let i = 0; i < gemState.length; i++) {
				const gem = gemState[i];
				const spot = cellCenter(gem);
				dummy.position.set(spot.x, gem.taken ? -8 : .98 + Math.sin(animT * 2 + i * .7) * .08, spot.z);
				dummy.rotation.set(animT * .5, animT * 1.15 + i, animT * .2);
				dummy.scale.setScalar(gem.taken || reduceMotion ? gem.taken ? 1e-4 : 1 : 1);
				if (!gem.taken && reduceMotion) dummy.rotation.set(.4, i, 0);
				dummy.updateMatrix();
				gemMesh.setMatrixAt(i, dummy.matrix);
			}
			gemMesh.instanceMatrix.needsUpdate = true;
		}
		if (gate) {
			const s = 1 + Math.sin(animT * 2.1) * .03;
			gate.scale.set(s, s, s);
		}
		if (ring && !reduceMotion) ring.rotation.z = animT * .45;
		if (lamp) lamp.intensity = 1.85 + Math.sin(animT * 2.6) * .4;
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
	window.addEventListener("keydown", (event) => {
		if (!event.repeat) keys.add(event.code);
		if (event.code.startsWith("Arrow") || event.code === "Space") event.preventDefault();
		if ((phase === "menu" || phase === "pause") && (event.code === "Enter" || event.code === "Space")) {
			event.preventDefault();
			enter();
		}
	}, { signal });
	window.addEventListener("keyup", (event) => keys.delete(event.code), { signal });
	window.addEventListener("blur", () => {
		keys.clear();
		sprintTouch = false;
		touchX = 0;
		touchY = 0;
		dragging = false;
	}, { signal });
	document.addEventListener("visibilitychange", () => {
		if (document.hidden) {
			keys.clear();
			last = performance.now();
		}
	}, { signal });
	document.addEventListener("pointerlockchange", () => {
		if (document.pointerLockElement === canvas) {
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
	}, { signal });
	canvas.addEventListener("click", () => {
		if (phase === "menu" || phase === "pause") enter();
		else if (phase === "play" && !mobile && document.pointerLockElement !== canvas) tryLock();
	}, { signal });
	canvas.addEventListener("pointerdown", (event) => {
		if (mobile || phase !== "play" || event.button !== 0) return;
		if (document.pointerLockElement === canvas) return;
		dragging = true;
	}, { signal });
	window.addEventListener("pointerup", () => {
		dragging = false;
	}, { signal });
	window.addEventListener("pointermove", (event) => {
		if (phase !== "play") return;
		const locked = document.pointerLockElement === canvas;
		if (!locked && !dragging) return;
		const sens = locked ? LOOK_SENS : .0031;
		yaw -= event.movementX * sens;
		pitch -= event.movementY * sens;
		pitch = Math.max(-1.35, Math.min(PITCH_LIMIT, pitch));
	}, { signal });
	canvas.addEventListener("contextmenu", (event) => event.preventDefault(), { signal });
	const resizeObserver = new ResizeObserver(() => resize());
	if (canvas.parentElement) resizeObserver.observe(canvas.parentElement);
	let dead = false;
	let acc = 0;
	let last = performance.now();
	let raf = 0;
	function frame(now) {
		if (dead) return;
		raf = requestAnimationFrame(frame);
		let frameDt = (now - last) / 1e3;
		last = now;
		if (frameDt < 0) frameDt = 0;
		if (frameDt > .1) frameDt = .1;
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
	render(.016);
	raf = requestAnimationFrame(frame);
	if (new URLSearchParams(window.location.search).has("qa")) window.__controlsTest = {
		getYaw: () => yaw,
		getSpeed: () => Math.hypot(vel.x, vel.z),
		getPos: () => ({
			x: pos.x,
			z: pos.z
		}),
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
			pitch = Math.max(-1.35, Math.min(PITCH_LIMIT, pitch));
		},
		placeAgainstWall: () => {
			pos.x = CELL_SIZE + PLAYER_RADIUS + .15;
			pos.z = (maze.start.r + .5) * CELL_SIZE;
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
		getRadius: () => PLAYER_RADIUS
	};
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
			sunMesh.material.dispose();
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
		}
	};
}
//#endregion
export { mountGame };
