import { GRID_DIMENSIONS } from '../data/realms';
import {
  Coord,
  DifficultyMode,
  GridSizeKey,
  LabModifiers,
  MazeCell,
  MazeLevel,
  RealmId,
  Sentinel,
} from '../types/maze';

function hashString(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seedStr: string): () => number {
  let a = hashString(seedStr) || 1;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getTodaySeed(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `DAILY-${y}${m}${d}`;
}

export function createRandomSeed(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'PW-';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function makeEmptyGrid(cols: number, rows: number): MazeCell[][] {
  const grid: MazeCell[][] = [];
  for (let y = 0; y < rows; y++) {
    const row: MazeCell[] = [];
    for (let x = 0; x < cols; x++) {
      row.push({
        x,
        y,
        isWall: true,
        feature: { kind: 'none' },
        visited: false,
        echoLitUntil: 0,
      });
    }
    grid.push(row);
  }
  return grid;
}

function carveStandardMaze(cols: number, rows: number, rng: () => number, braidRatio: number): MazeCell[][] {
  const grid = makeEmptyGrid(cols, rows);
  const stack: Coord[] = [{ x: 1, y: 1 }];
  grid[1][1].isWall = false;

  const dirs = [
    { x: 0, y: -2 },
    { x: 2, y: 0 },
    { x: 0, y: 2 },
    { x: -2, y: 0 },
  ];

  while (stack.length > 0) {
    const cur = stack[stack.length - 1];
    const neighbors: { nx: number; ny: number; wx: number; wy: number }[] = [];

    for (const d of dirs) {
      const nx = cur.x + d.x;
      const ny = cur.y + d.y;
      if (nx > 0 && nx < cols - 1 && ny > 0 && ny < rows - 1 && grid[ny][nx].isWall) {
        neighbors.push({ nx, ny, wx: cur.x + d.x / 2, wy: cur.y + d.y / 2 });
      }
    }

    if (neighbors.length === 0) {
      stack.pop();
    } else {
      const pick = neighbors[Math.floor(rng() * neighbors.length)];
      grid[pick.wy][pick.wx].isWall = false;
      grid[pick.ny][pick.nx].isWall = false;
      stack.push({ x: pick.nx, y: pick.ny });
    }
  }

  for (let y = 1; y < rows - 1; y += 2) {
    for (let x = 1; x < cols - 1; x += 2) {
      if (grid[y][x].isWall) continue;
      const openNeighbors = [
        { x: x, y: y - 1 },
        { x: x + 1, y: y },
        { x: x, y: y + 1 },
        { x: x - 1, y: y },
      ].filter((p) => !grid[p.y][p.x].isWall);

      if (openNeighbors.length === 1 && rng() < braidRatio) {
        const wallCandidates = [
          { wx: x, wy: y - 1, tx: x, ty: y - 2 },
          { wx: x + 1, wy: y, tx: x + 2, ty: y },
          { wx: x, wy: y + 1, tx: x, ty: y + 2 },
          { wx: x - 1, wy: y, tx: x - 2, ty: y },
        ].filter(
          (c) =>
            c.tx > 0 &&
            c.tx < cols - 1 &&
            c.ty > 0 &&
            c.ty < rows - 1 &&
            grid[c.wy][c.wx].isWall &&
            !grid[c.ty][c.tx].isWall
        );
        if (wallCandidates.length > 0) {
          const chosen = wallCandidates[Math.floor(rng() * wallCandidates.length)];
          grid[chosen.wy][chosen.wx].isWall = false;
        }
      }
    }
  }

  return grid;
}

function carveSymmetricMaze(cols: number, rows: number, rng: () => number): MazeCell[][] {
  const grid = makeEmptyGrid(cols, rows);
  const midX = Math.floor(cols / 2);
  const stack: Coord[] = [{ x: 1, y: 1 }];
  grid[1][1].isWall = false;
  grid[1][cols - 2].isWall = false;

  const dirs = [
    { x: 0, y: -2 },
    { x: 2, y: 0 },
    { x: 0, y: 2 },
    { x: -2, y: 0 },
  ];

  while (stack.length > 0) {
    const cur = stack[stack.length - 1];
    const neighbors: { nx: number; ny: number; wx: number; wy: number }[] = [];

    for (const d of dirs) {
      const nx = cur.x + d.x;
      const ny = cur.y + d.y;
      if (nx > 0 && nx < midX && ny > 0 && ny < rows - 1 && grid[ny][nx].isWall) {
        neighbors.push({ nx, ny, wx: cur.x + d.x / 2, wy: cur.y + d.y / 2 });
      }
    }

    if (neighbors.length === 0) {
      stack.pop();
    } else {
      const pick = neighbors[Math.floor(rng() * neighbors.length)];
      grid[pick.wy][pick.wx].isWall = false;
      grid[pick.ny][pick.nx].isWall = false;
      grid[pick.wy][cols - 1 - pick.wx].isWall = false;
      grid[pick.ny][cols - 1 - pick.nx].isWall = false;
      stack.push({ x: pick.nx, y: pick.ny });
    }
  }

  const bridgeY = rows - 2;
  const leftAnchorX = midX - 1;
  if (!grid[bridgeY][leftAnchorX].isWall) {
    grid[bridgeY][midX].isWall = false;
  } else {
    for (let y = rows - 2; y >= 1; y--) {
      if (!grid[y][midX - 1].isWall) {
        grid[y][midX].isWall = false;
        break;
      }
      if (midX - 2 >= 1 && !grid[y][midX - 2].isWall) {
        grid[y][midX - 1].isWall = false;
        grid[y][midX].isWall = false;
        grid[y][midX + 1].isWall = false;
        break;
      }
    }
  }

  // Add braided loops on symmetric wings so players can route around Void Thorns
  for (let y = 1; y < rows - 1; y += 2) {
    for (let x = 1; x < midX - 1; x += 2) {
      if (!grid[y][x].isWall && rng() < 0.35) {
        const wx = x + 1;
        if (wx < midX && grid[y][wx].isWall && !grid[y][x + 2].isWall) {
          grid[y][wx].isWall = false;
          grid[y][cols - 1 - wx].isWall = false;
        }
      }
    }
  }

  return grid;
}

export function findShortestPath(
  grid: MazeCell[][],
  start: Coord,
  goal: Coord,
  options?: {
    phase?: 0 | 1;
    canPassGate?: boolean;
    ignoreFeatures?: boolean;
    twinCols?: number | null;
  }
): Coord[] {
  const rows = grid.length;
  const cols = grid[0].length;
  if (goal.x < 0 || goal.x >= cols || goal.y < 0 || goal.y >= rows || grid[goal.y][goal.x].isWall) {
    return [];
  }

  const visited = Array.from({ length: rows }, () => Array(cols).fill(false));
  const parent = new Map<string, Coord | null>();
  const queue: Coord[] = [start];
  visited[start.y][start.x] = true;
  parent.set(`${start.x},${start.y}`, null);

  const dirs = [
    { x: 0, y: -1 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
  ];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.x === goal.x && cur.y === goal.y) {
      const path: Coord[] = [];
      let trace: Coord | null = cur;
      while (trace) {
        path.push(trace);
        trace = parent.get(`${trace.x},${trace.y}`) ?? null;
      }
      return path.reverse();
    }

    for (const d of dirs) {
      const nx = cur.x + d.x;
      const ny = cur.y + d.y;
      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
      if (visited[ny][nx]) continue;
      const cell = grid[ny][nx];
      if (cell.isWall) continue;

      if (!options?.ignoreFeatures) {
        if (cell.feature.kind === 'void-thorn') continue;
        if (options?.twinCols) {
          const twinCell = grid[ny][options.twinCols - 1 - nx];
          if (twinCell.feature.kind === 'void-thorn') continue;
        }
        if (cell.feature.kind === 'cloud-gate' && cell.feature.phase === (options?.phase ?? 0)) continue;
        if (cell.feature.kind === 'bead-gate' && !cell.feature.shattered && !options?.canPassGate) continue;
        if (cell.feature.kind === 'padlock-gate' && !options?.canPassGate) continue;
      }

      visited[ny][nx] = true;
      parent.set(`${nx},${ny}`, cur);
      queue.push({ x: nx, y: ny });
    }
  }

  return [];
}

function getReachableCells(grid: MazeCell[][], start: Coord, excludeSet: Set<string>): { coord: Coord; dist: number }[] {
  const rows = grid.length;
  const cols = grid[0].length;
  const visited = Array.from({ length: rows }, () => Array(cols).fill(false));
  const queue: { coord: Coord; dist: number }[] = [{ coord: start, dist: 0 }];
  visited[start.y][start.x] = true;
  const results: { coord: Coord; dist: number }[] = [];

  const dirs = [
    { x: 0, y: -1 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
  ];

  while (queue.length > 0) {
    const item = queue.shift()!;
    const key = `${item.coord.x},${item.coord.y}`;
    if (!excludeSet.has(key)) {
      results.push(item);
    }
    for (const d of dirs) {
      const nx = item.coord.x + d.x;
      const ny = item.coord.y + d.y;
      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
      if (visited[ny][nx] || grid[ny][nx].isWall) continue;
      visited[ny][nx] = true;
      queue.push({ coord: { x: nx, y: ny }, dist: item.dist + 1 });
    }
  }
  return results;
}

function verifyPhaseSolvable(grid: MazeCell[][], start: Coord, exit: Coord): boolean {
  const rows = grid.length;
  const cols = grid[0].length;
  const seen = new Set<string>();
  const queue: { x: number; y: number; phase: 0 | 1 }[] = [{ x: start.x, y: start.y, phase: 0 }];
  seen.add(`${start.x},${start.y},0`);

  const dirs = [
    { x: 0, y: -1 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
  ];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.x === exit.x && cur.y === exit.y) return true;

    for (const d of dirs) {
      const nx = cur.x + d.x;
      const ny = cur.y + d.y;
      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
      const cell = grid[ny][nx];
      if (cell.isWall) continue;
      if (cell.feature.kind === 'cloud-gate' && cell.feature.phase === cur.phase) continue;

      const nextPhase: 0 | 1 =
        cell.feature.kind === 'heart-switch' ? (cur.phase === 0 ? 1 : 0) : cur.phase;
      const key = `${nx},${ny},${nextPhase}`;
      if (!seen.has(key)) {
        seen.add(key);
        queue.push({ x: nx, y: ny, phase: nextPhase });
      }
    }
  }
  return false;
}

function verifyTwinSafe(grid: MazeCell[][], start: Coord, targets: Coord[]): boolean {
  const cols = grid[0].length;
  for (const target of targets) {
    const path = findShortestPath(grid, start, target, { twinCols: cols });
    if (path.length === 0) return false;
  }
  return true;
}

function buildSentinels(
  grid: MazeCell[][],
  start: Coord,
  exit: Coord,
  count: number,
  rng: () => number
): Sentinel[] {
  const rows = grid.length;
  const cols = grid[0].length;
  const sentinels: Sentinel[] = [];
  const usedCells = new Set<string>([`${start.x},${start.y}`, `${exit.x},${exit.y}`]);

  const dirs = [
    { x: 0, y: -1 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
  ];

  // Collect candidate starting anchor cells far enough from start & exit
  const anchors: Coord[] = [];
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      const cell = grid[y][x];
      if (cell.isWall || cell.feature.kind !== 'none') continue;
      const dStart = Math.abs(x - start.x) + Math.abs(y - start.y);
      const dExit = Math.abs(x - exit.x) + Math.abs(y - exit.y);
      if (dStart >= 5 && dExit >= 2) {
        anchors.push({ x, y });
      }
    }
  }

  for (let s = 0; s < count && anchors.length > 0; s++) {
    const pickIdx = Math.floor(rng() * anchors.length);
    const anchor = anchors.splice(pickIdx, 1)[0];
    if (usedCells.has(`${anchor.x},${anchor.y}`)) continue;

    // Walk 4-6 open steps to form a patrol route
    const patrol: Coord[] = [anchor];
    const localSeen = new Set<string>([`${anchor.x},${anchor.y}`]);
    let cur = anchor;

    for (let step = 0; step < 5; step++) {
      const nexts = dirs
        .map((d) => ({ x: cur.x + d.x, y: cur.y + d.y }))
        .filter((p) => {
          if (p.x <= 0 || p.x >= cols - 1 || p.y <= 0 || p.y >= rows - 1) return false;
          const cell = grid[p.y][p.x];
          if (cell.isWall) return false;
          if (cell.feature.kind === 'cloud-gate' || cell.feature.kind === 'bead-gate' || cell.feature.kind === 'padlock-gate' || cell.feature.kind === 'void-thorn') {
            return false;
          }
          if (Math.abs(p.x - start.x) + Math.abs(p.y - start.y) < 3) return false;
          if (p.x === exit.x && p.y === exit.y) return false;
          return !localSeen.has(`${p.x},${p.y}`);
        });
      if (nexts.length === 0) break;
      const next = nexts[Math.floor(rng() * nexts.length)];
      patrol.push(next);
      localSeen.add(`${next.x},${next.y}`);
      cur = next;
    }

    if (patrol.length >= 3) {
      patrol.forEach((p) => usedCells.add(`${p.x},${p.y}`));
      sentinels.push({
        id: `sentinel-${s + 1}`,
        path: patrol,
        index: Math.floor(rng() * patrol.length),
        dir: 1,
      });
    }
  }

  return sentinels;
}

export function generateMazeLevel(
  realmId: RealmId,
  sizeKey: GridSizeKey,
  seed: string,
  modifiers: LabModifiers,
  difficulty: DifficultyMode = 'standard',
  sentinelCountOverride?: number
): MazeLevel {
  const { cols, rows } = GRID_DIMENSIONS[sizeKey];
  const rng = createRng(`${realmId}:${sizeKey}:${seed}:${modifiers.braidedLoops ? 'B' : 'S'}`);
  const braidRatio = modifiers.braidedLoops ? 0.42 : 0.28;

  const isSymmetric = realmId === 'kaleidoscope-wing';
  const grid = isSymmetric
    ? carveSymmetricMaze(cols, rows, rng)
    : carveStandardMaze(cols, rows, rng, braidRatio);

  const start: Coord = { x: 1, y: 1 };
  let exit: Coord = { x: cols - 2, y: rows - 2 };
  let twinStart: Coord | null = null;

  if (isSymmetric) {
    twinStart = { x: cols - 2, y: 1 };
    const midX = Math.floor(cols / 2);
    let exitY = rows - 2;
    for (let y = rows - 2; y >= 1; y--) {
      if (!grid[y][midX].isWall) {
        exitY = y;
        break;
      }
    }
    exit = { x: midX, y: exitY };
  }

  const basePath = findShortestPath(grid, start, exit, { ignoreFeatures: true });
  const exclude = new Set<string>([
    `${start.x},${start.y}`,
    `${exit.x},${exit.y}`,
    ...(twinStart ? [`${twinStart.x},${twinStart.y}`] : []),
  ]);

  const reachable = getReachableCells(grid, start, exclude);
  let requiredCount = 0;

  if (realmId === 'doodle-dreamscape') {
    const gatePositions = [0.28, 0.52, 0.72, 0.88];
    gatePositions.forEach((ratio, idx) => {
      const g = basePath[Math.max(2, Math.floor(basePath.length * ratio))];
      if (g && !exclude.has(`${g.x},${g.y}`)) {
        grid[g.y][g.x].feature = { kind: 'cloud-gate', phase: (idx % 2) as 0 | 1 };
        exclude.add(`${g.x},${g.y}`);
      }
    });

    const switchPositions = [0.16, 0.42, 0.65];
    switchPositions.forEach((ratio, idx) => {
      const targetDist = Math.max(2, Math.floor(basePath.length * ratio));
      const candidates = reachable.filter(
        (r) =>
          Math.abs(r.dist - targetDist) <= 2 &&
          !exclude.has(`${r.coord.x},${r.coord.y}`)
      );
      const sw =
        candidates[Math.floor(rng() * candidates.length)]?.coord ??
        basePath[Math.max(1, targetDist - 1)];
      if (sw && !exclude.has(`${sw.x},${sw.y}`)) {
        grid[sw.y][sw.x].feature = { kind: 'heart-switch', id: `heart-${idx + 1}` };
        exclude.add(`${sw.x},${sw.y}`);
      }
    });

    if (!verifyPhaseSolvable(grid, start, exit)) {
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          if (grid[y][x].feature.kind === 'cloud-gate') {
            grid[y][x].feature = { kind: 'none' };
          }
        }
      }
    }
  } else if (realmId === 'starlight-orbit') {
    requiredCount = 4;
    const sorted = [...reachable].sort((a, b) => a.dist - b.dist);
    const ratios = [0.22, 0.45, 0.68, 0.88];
    ratios.forEach((ratio, idx) => {
      const p = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * ratio))];
      if (p && !exclude.has(`${p.coord.x},${p.coord.y}`)) {
        grid[p.coord.y][p.coord.x].feature = {
          kind: 'star-shard',
          id: `star-${idx + 1}`,
          collected: false,
        };
        exclude.add(`${p.coord.x},${p.coord.y}`);
      }
    });

    // 2 pairs of Ringed Planet warps
    const warpPairs = [
      { aRatio: 0.14, bRatio: 0.78, labelA: 'A', labelB: 'A' },
      { aRatio: 0.34, bRatio: 0.92, labelA: 'B', labelB: 'B' },
    ];
    warpPairs.forEach((wp, pairIdx) => {
      const a = sorted[Math.floor(sorted.length * wp.aRatio)];
      const b = sorted[Math.floor(sorted.length * wp.bRatio)];
      if (
        a &&
        b &&
        !exclude.has(`${a.coord.x},${a.coord.y}`) &&
        !exclude.has(`${b.coord.x},${b.coord.y}`) &&
        (a.coord.x !== b.coord.x || a.coord.y !== b.coord.y)
      ) {
        grid[a.coord.y][a.coord.x].feature = { kind: 'planet-warp', pairId: pairIdx + 1, label: wp.labelA };
        grid[b.coord.y][b.coord.x].feature = { kind: 'planet-warp', pairId: pairIdx + 1, label: wp.labelB };
        exclude.add(`${a.coord.x},${a.coord.y}`);
        exclude.add(`${b.coord.x},${b.coord.y}`);
      }
    });
  } else if (realmId === 'kaleidoscope-wing') {
    requiredCount = 3;
    const midX = Math.floor(cols / 2);
    const leftWingCells = reachable.filter(
      (r) => r.coord.x < midX && !exclude.has(`${r.coord.x},${r.coord.y}`)
    );
    const sortedLeft = [...leftWingCells].sort((a, b) => a.dist - b.dist);
    const padCoords: Coord[] = [];

    [0.24, 0.52, 0.8].forEach((ratio, idx) => {
      const pad = sortedLeft[Math.min(sortedLeft.length - 1, Math.floor(sortedLeft.length * ratio))]?.coord;
      if (!pad) return;
      const mirrorX = cols - 1 - pad.x;
      grid[pad.y][pad.x].feature = { kind: 'prism-pad', id: `prism-${idx + 1}`, activated: false };
      grid[pad.y][mirrorX].feature = { kind: 'prism-pad', id: `prism-${idx + 1}`, activated: false };
      exclude.add(`${pad.x},${pad.y}`);
      exclude.add(`${mirrorX},${pad.y}`);
      padCoords.push(pad);
    });

    // Place asymmetric Void Thorns on the right wing, verified safe with joint BFS
    const rightCandidates = reachable.filter(
      (r) =>
        r.coord.x > midX &&
        r.dist >= 4 &&
        !exclude.has(`${r.coord.x},${r.coord.y}`) &&
        grid[r.coord.y][r.coord.x].feature.kind === 'none'
    );
    const thornTargets = Math.min(4, Math.floor(rightCandidates.length * 0.14));
    for (let i = 0; i < thornTargets; i++) {
      const pick = rightCandidates[Math.floor(rng() * rightCandidates.length)]?.coord;
      if (!pick || grid[pick.y][pick.x].feature.kind !== 'none') continue;
      grid[pick.y][pick.x].feature = { kind: 'void-thorn' };
      if (!verifyTwinSafe(grid, start, [...padCoords, exit])) {
        grid[pick.y][pick.x].feature = { kind: 'none' };
      } else {
        exclude.add(`${pick.x},${pick.y}`);
      }
    }
  } else if (realmId === 'frosted-capsule') {
    requiredCount = 4;
    // Place 2 Bead Gates near the exit approach
    const gateIdx1 = Math.max(3, basePath.length - 2);
    const gateIdx2 = Math.max(3, basePath.length - 4);
    [gateIdx1, gateIdx2].forEach((gIdx) => {
      const g = basePath[gIdx];
      if (g && !exclude.has(`${g.x},${g.y}`)) {
        grid[g.y][g.x].feature = { kind: 'bead-gate', shattered: false };
        exclude.add(`${g.x},${g.y}`);
      }
    });

    const preGateReachable = getReachableCellsWithoutFeature(grid, start, exclude, 'bead-gate');
    const beadColors: ('sky' | 'periwinkle' | 'cobalt')[] = ['sky', 'periwinkle', 'cobalt', 'sky'];
    [0.2, 0.44, 0.68, 0.9].forEach((ratio, i) => {
      const candidate = preGateReachable[Math.min(preGateReachable.length - 1, Math.floor(preGateReachable.length * ratio))];
      if (candidate && !exclude.has(`${candidate.coord.x},${candidate.coord.y}`)) {
        grid[candidate.coord.y][candidate.coord.x].feature = {
          kind: 'pearl-bead',
          color: beadColors[i],
          id: `pearl-${i + 1}`,
          collected: false,
        };
        exclude.add(`${candidate.coord.x},${candidate.coord.y}`);
      }
    });
  } else if (realmId === 'patisserie-vault') {
    requiredCount = 4;
    const lockCoord = basePath.length >= 3 ? basePath[basePath.length - 2] : null;
    if (lockCoord && !exclude.has(`${lockCoord.x},${lockCoord.y}`)) {
      grid[lockCoord.y][lockCoord.x].feature = { kind: 'padlock-gate' };
      exclude.add(`${lockCoord.x},${lockCoord.y}`);
    }

    const preLockReachable = getReachableCellsWithoutFeature(grid, start, exclude, 'padlock-gate');
    const items: ('macaron' | 'donut' | 'cake' | 'tart')[] = ['macaron', 'donut', 'cake', 'tart'];
    [0.2, 0.45, 0.7, 0.92].forEach((ratio, idx) => {
      const pick = preLockReachable[Math.min(preLockReachable.length - 1, Math.floor(preLockReachable.length * ratio))];
      if (pick && !exclude.has(`${pick.coord.x},${pick.coord.y}`)) {
        grid[pick.coord.y][pick.coord.x].feature = {
          kind: 'pastry',
          item: items[idx],
          order: idx,
          collected: false,
        };
        exclude.add(`${pick.coord.x},${pick.coord.y}`);
      }
    });

    // Active rhythmic Awning Shutters in Patisserie Vault
    for (let i = 3; i < basePath.length - 3; i += 6) {
      const c = basePath[i];
      if (c && !exclude.has(`${c.x},${c.y}`) && grid[c.y][c.x].feature.kind === 'none') {
        grid[c.y][c.x].feature = { kind: 'awning-shutter', phaseOffset: i % 2 };
        exclude.add(`${c.x},${c.y}`);
      }
    }
  }

  // Bonus Lumina Gems in side branches
  const baseSet = new Set(basePath.map((c) => `${c.x},${c.y}`));
  const sideBranches = reachable.filter(
    (r) =>
      !baseSet.has(`${r.coord.x},${r.coord.y}`) &&
      !exclude.has(`${r.coord.x},${r.coord.y}`) &&
      grid[r.coord.y][r.coord.x].feature.kind === 'none'
  );
  const desiredGems = sizeKey === 'compact' ? 3 : 4;
  let placedGems = 0;
  for (let i = 0; i < desiredGems && sideBranches.length > 0; i++) {
    const idx = Math.floor((i + 0.5) * (sideBranches.length / desiredGems));
    const pick = sideBranches[Math.min(sideBranches.length - 1, idx)];
    if (pick && grid[pick.coord.y][pick.coord.x].feature.kind === 'none') {
      grid[pick.coord.y][pick.coord.x].feature = {
        kind: 'bonus-gem',
        id: `gem-${i + 1}`,
        collected: false,
      };
      exclude.add(`${pick.coord.x},${pick.coord.y}`);
      placedGems += 1;
    }
  }

  if (modifiers.chronoRhythm) {
    const shutterCells = sideBranches.filter(
      (r) => !exclude.has(`${r.coord.x},${r.coord.y}`) && grid[r.coord.y][r.coord.x].feature.kind === 'none'
    );
    const shutterCount = Math.min(4, Math.floor(shutterCells.length / 5));
    for (let i = 0; i < shutterCount; i++) {
      const c = shutterCells[Math.floor((i + 0.5) * (shutterCells.length / Math.max(1, shutterCount)))];
      if (c) {
        grid[c.coord.y][c.coord.x].feature = { kind: 'awning-shutter', phaseOffset: i % 2 };
      }
    }
  }

  // Build patrolling sentinels
  const baseSentinelCount =
    sentinelCountOverride ??
    (sizeKey === 'compact' ? 1 : sizeKey === 'standard' ? 2 : sizeKey === 'large' ? 3 : 4);
  const finalSentinelCount =
    difficulty === 'hardcore' ? baseSentinelCount + 1 : baseSentinelCount;
  const sentinels = buildSentinels(grid, start, exit, finalSentinelCount, rng);

  const optimalSteps = Math.max(1, basePath.length - 1);
  const multiplier = difficulty === 'hardcore' ? 2.2 : 3.2;
  const moveLimit = Math.round(optimalSteps * multiplier + requiredCount * 10 + 18);

  grid[start.y][start.x].visited = true;
  if (twinStart) grid[twinStart.y][twinStart.x].visited = true;

  return {
    realmId,
    seed,
    sizeKey,
    cols,
    rows,
    grid,
    start,
    twinStart,
    exit,
    optimalSteps,
    moveLimit,
    requiredCount,
    totalBonusGems: placedGems,
    sentinels,
  };
}

function getReachableCellsWithoutFeature(
  grid: MazeCell[][],
  start: Coord,
  excludeSet: Set<string>,
  blockedKind: 'bead-gate' | 'padlock-gate'
): { coord: Coord; dist: number }[] {
  const rows = grid.length;
  const cols = grid[0].length;
  const visited = Array.from({ length: rows }, () => Array(cols).fill(false));
  const queue: { coord: Coord; dist: number }[] = [{ coord: start, dist: 0 }];
  visited[start.y][start.x] = true;
  const results: { coord: Coord; dist: number }[] = [];

  const dirs = [
    { x: 0, y: -1 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
  ];

  while (queue.length > 0) {
    const item = queue.shift()!;
    const key = `${item.coord.x},${item.coord.y}`;
    if (!excludeSet.has(key)) {
      results.push(item);
    }
    for (const d of dirs) {
      const nx = item.coord.x + d.x;
      const ny = item.coord.y + d.y;
      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
      if (visited[ny][nx] || grid[ny][nx].isWall) continue;
      if (grid[ny][nx].feature.kind === blockedKind) continue;
      visited[ny][nx] = true;
      queue.push({ coord: { x: nx, y: ny }, dist: item.dist + 1 });
    }
  }
  return results;
}
