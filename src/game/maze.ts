export type Cell = { c: number; r: number };

export type MazeData = {
  cols: number;
  rows: number;
  cells: Uint8Array;
  cellSize: number;
  start: Cell;
  exit: Cell;
  gems: Cell[];
  spawnYaw: number;
  seed: number;
};

export const CELL_SIZE = 2.6;
export const PLAYER_RADIUS = 0.36;

const ROOMS = 8;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function cellCenter(cell: Cell, cellSize = CELL_SIZE) {
  return {
    x: (cell.c + 0.5) * cellSize,
    z: (cell.r + 0.5) * cellSize,
  };
}

export function isWall(maze: MazeData, c: number, r: number) {
  if (c < 0 || r < 0 || c >= maze.cols || r >= maze.rows) return true;
  return maze.cells[r * maze.cols + c] === 1;
}

/** Circle vs grid AABBs. Outside the maze counts as solid. */
export function circleHitsWall(maze: MazeData, x: number, z: number, radius: number) {
  const s = maze.cellSize;
  const minC = Math.floor((x - radius) / s);
  const maxC = Math.floor((x + radius) / s);
  const minR = Math.floor((z - radius) / s);
  const maxR = Math.floor((z + radius) / s);
  const r2 = radius * radius - 1e-8;
  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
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
  }
  return false;
}

const DIRS: ReadonlyArray<readonly [number, number, number]> = [
  [1, 0, -Math.PI / 2],
  [0, 1, Math.PI],
  [-1, 0, Math.PI / 2],
  [0, -1, 0],
];

export function generateMaze(seed = Math.floor(Math.random() * 1_000_000_000)): MazeData {
  const cols = ROOMS * 2 + 1;
  const rows = ROOMS * 2 + 1;
  const cells = new Uint8Array(cols * rows).fill(1);
  const rnd = mulberry32(seed);
  const at = (c: number, r: number) => r * cols + c;
  const open = (c: number, r: number) =>
    c >= 0 && r >= 0 && c < cols && r < rows && cells[at(c, r)] === 0;

  cells[at(1, 1)] = 0;
  const stack: Array<[number, number]> = [[1, 1]];
  const steps: ReadonlyArray<readonly [number, number]> = [
    [2, 0],
    [-2, 0],
    [0, 2],
    [0, -2],
  ];

  while (stack.length) {
    const [c, r] = stack[stack.length - 1]!;
    const opts: Array<readonly [number, number]> = [];
    for (const d of steps) {
      const nc = c + d[0];
      const nr = r + d[1];
      if (nc <= 0 || nr <= 0 || nc >= cols - 1 || nr >= rows - 1) continue;
      if (cells[at(nc, nr)] === 0) continue;
      opts.push(d);
    }
    if (opts.length === 0) {
      stack.pop();
      continue;
    }
    const d = opts[Math.floor(rnd() * opts.length)]!;
    cells[at(c + d[0] / 2, r + d[1] / 2)] = 0;
    cells[at(c + d[0], r + d[1])] = 0;
    stack.push([c + d[0], r + d[1]]);
  }

  const dist = new Int32Array(cols * rows).fill(-1);
  const queue: Array<[number, number]> = [[1, 1]];
  dist[at(1, 1)] = 0;
  let qi = 0;
  let far: Cell = { c: 1, r: 1 };
  let best = 0;
  let reached = 0;
  while (qi < queue.length) {
    const [c, r] = queue[qi++]!;
    reached++;
    const nd = dist[at(c, r)]!;
    if (nd > best) {
      best = nd;
      far = { c, r };
    }
    for (const [dc, dr] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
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
  let vista: Cell | null = null;
  for (const [dc, dr, yaw] of DIRS) {
    if (!open(1 + dc, 1 + dr)) continue;
    spawnYaw = yaw;
    const farC = 1 + dc * 2;
    const farR = 1 + dr * 2;
    vista = open(farC, farR) ? { c: farC, r: farR } : { c: 1 + dc, r: 1 + dr };
    break;
  }

  const deadEnds: Cell[] = [];
  for (let r = 1; r < rows - 1; r++) {
    for (let c = 1; c < cols - 1; c++) {
      if (!open(c, r)) continue;
      if (c === 1 && r === 1) continue;
      if (c === far.c && r === far.r) continue;
      let n = 0;
      for (const [dc, dr] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        if (open(c + dc, r + dr)) n++;
      }
      if (n === 1) deadEnds.push({ c, r });
    }
  }

  for (let i = deadEnds.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    const tmp = deadEnds[i]!;
    deadEnds[i] = deadEnds[j]!;
    deadEnds[j] = tmp;
  }

  const gems = deadEnds.slice(0, 12);
  const has = (cell: Cell) => gems.some((g) => g.c === cell.c && g.r === cell.r);
  if (vista && !(vista.c === far.c && vista.r === far.r) && !(vista.c === 1 && vista.r === 1) && !has(vista)) {
    gems.push(vista);
  }

  if (gems.length < 8) {
    const extra: Cell[] = [];
    for (let r = 1; r < rows - 1; r++) {
      for (let c = 1; c < cols - 1; c++) {
        if (!open(c, r)) continue;
        if ((c === 1 && r === 1) || (c === far.c && r === far.r)) continue;
        if (has({ c, r })) continue;
        extra.push({ c, r });
      }
    }
    for (let i = extra.length - 1; i > 0 && gems.length < 8; i--) {
      const j = Math.floor(rnd() * (i + 1));
      const pick = extra[j]!;
      extra[j] = extra[i]!;
      gems.push(pick);
    }
  }

  return {
    cols,
    rows,
    cells,
    cellSize: CELL_SIZE,
    start: { c: 1, r: 1 },
    exit: far,
    gems,
    spawnYaw,
    seed,
  };
}
