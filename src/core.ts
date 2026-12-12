// The core: one function per operation of the manifest in tower_defense.manifest.yaml.
// `satisfies DomainCore` makes `verify` (gate 1) fail when a function is missing or has the wrong type.
import {
  answer,
  type Cell,
  type DomainCore,
  type EnemyKind,
  type EnemyRecord,
  type MatchState,
  type TowerRecord,
  type TowerSpecs,
  type EnemySpecs,
  type TowerType,
  type EnemySpec,
} from './generated/tower_defense.generated';

const COLS = 20;
const ROWS = 12;
const MAX_WAVES = 10;
const STARTING_GOLD = 100;
const STARTING_LIVES = 20;

// Ranges are one cell wider than the single-lane era: the track is two cells
// wide, so an enemy in the far lane is a cell further from a tower than it
// used to be, and at the corner blocks it is two cells further.
const TOWER_SPECS: Record<TowerType, { cost: number; tier_cost_2: number; tier_cost_3: number; damage: number; range: number; rate: number }> = {
  basic: { cost: 50, tier_cost_2: 60, tier_cost_3: 80, damage: 10, range: 3, rate: 2 },
  sniper: { cost: 100, tier_cost_2: 120, tier_cost_3: 160, damage: 25, range: 5, rate: 3 },
  splash: { cost: 85, tier_cost_2: 105, tier_cost_3: 140, damage: 12, range: 3, rate: 2 },
};

const ENEMY_SPECS: Record<EnemyKind, EnemySpec> = {
  runner: { hp: 10, speed: 2, reward: 8 },
  soldier: { hp: 25, speed: 1, reward: 12 },
  tank: { hp: 60, speed: 1, reward: 25 },
};

// The variant modes layered on top of the classic game. Each one is a single
// mechanic; the classic rules underneath are untouched.
type GameMode = 'classic' | 'chain' | 'rewind' | 'lava' | 'well';

/** The 2x2 corner blocks of the corridor, found from the track itself. */
function cornerBlocks(state: MatchState): Cell[][] {
  const onTrack = (cell: Cell) =>
    state.path.some((p) => sameCell(p, cell)) || state.passing_lane.some((p) => sameCell(p, cell));
  const blocks: Cell[][] = [];
  for (let col = 0; col + 1 < state.cols; col++) {
    for (let row = 0; row + 1 < state.rows; row++) {
      const cells = [{ col, row }, { col: col + 1, row }, { col, row: row + 1 }, { col: col + 1, row: row + 1 }];
      if (cells.every(onTrack)) blocks.push(cells);
    }
  }
  return blocks;
}

const LAVA_PERIOD = 6;
const LAVA_DAMAGE = 20;
const SCORCH_TICKS = 3;
const REWIND_PERIOD = 5;
const REWIND_CELLS = 3;
const CHAIN_RADIUS = 2;
const CHAIN_HOPS = 4;
// The singularity is a gravitating body with inertia. Every tower and every
// enemy in the room has mass 1, so the pull the room exerts on the hole is the
// softened inverse-square law F = G*M*r/(r^2 + soft^2)^1.5: far away it is the
// plain inverse square, and inside the softening radius the pull falls away
// linearly to zero at the centre, which is what a spread-out mass actually
// does. The hole has velocity, so it accelerates over several ticks, overshoots
// the centre of mass and settles with a damped wobble - no snapping between a
// crawl and a sprint. Linear drag bleeds speed every tick, so pull and drag balance
// at a terminal speed that rises with the room's mass; the hard cap only bites
// on a very crowded board. Board units: cells per tick, one tick is 400ms.
const GRAVITY = 1;
const WELL_MASS = 30;
const WELL_SOFT = 3;
const WELL_DRAG = 0.25;
const WELL_MAX_SPEED = 2;
const ENEMY_MAX_PULL = 2;
const TUG_MAX = 0.25;
const WELL_CELL = { col: 13, row: 8 };

const WAVE_COMPOSITIONS: Record<number, readonly EnemyKind[]> = {
  1: ['runner', 'runner', 'runner'],
  2: ['runner', 'soldier', 'runner', 'soldier'],
  3: ['runner', 'runner', 'soldier', 'soldier', 'runner'],
  4: ['tank', 'soldier', 'runner', 'soldier'],
  5: ['runner', 'runner', 'soldier', 'soldier', 'runner'],
  6: ['tank', 'soldier', 'tank'],
  7: ['runner', 'runner', 'soldier', 'soldier', 'soldier', 'runner'],
  8: ['tank', 'tank', 'soldier', 'soldier'],
  9: ['tank', 'soldier', 'soldier', 'runner', 'runner'],
  10: ['tank', 'tank', 'tank', 'soldier', 'soldier', 'runner'],
};

interface Corridor {
  /** The main-lane cells of the corridor, in order, from entry to exit. */
  readonly main: Cell[];
  /** The passing-lane cell beside each main-lane cell, in the same order. */
  readonly passing: Cell[];
}

function buildCorridor(): Corridor {
  // A two-wide track following the original shape: right, down, right, up,
  // right. Every turn is a full 2x2 block and BOTH lanes walk through it,
  // cell by cell, so the passing lane can overtake around a corner without
  // ever jumping diagonally across an empty cell.
  const run = (from: Cell, to: Cell): Cell[] => {
    const cells: Cell[] = [];
    const dc = Math.sign(to.col - from.col);
    const dr = Math.sign(to.row - from.row);
    let col = from.col;
    let row = from.row;
    while (col !== to.col || row !== to.row) {
      cells.push({ col, row });
      if (col !== to.col) col += dc;
      else row += dr;
    }
    cells.push(to);
    return cells;
  };
  const main: Cell[] = [];
  const passing: Cell[] = [];
  // Top leg: right, main row 5 / passing row 4.
  main.push(...run({ col: 0, row: 5 }, { col: 10, row: 5 }));
  passing.push(...run({ col: 0, row: 4 }, { col: 10, row: 4 }));
  // Turn 1 (right -> down), block cols 10-11 rows 4-5: main cuts the inside
  // corner, passing sweeps the outside L.
  main.push(...run({ col: 10, row: 6 }, { col: 10, row: 10 }));
  passing.push(...run({ col: 11, row: 4 }, { col: 11, row: 9 }));
  // Turn 2 (down -> right), block cols 10-11 rows 9-10: main sweeps the
  // outside L, passing cuts the inside corner.
  main.push(...run({ col: 11, row: 10 }, { col: 16, row: 10 }));
  passing.push(...run({ col: 12, row: 9 }, { col: 16, row: 9 }));
  // Turn 3 (right -> up), block cols 16-17 rows 9-10: main sweeps the outside,
  // passing cuts the inside corner.
  main.push(...run({ col: 17, row: 10 }, { col: 17, row: 6 }));
  passing.push(...run({ col: 16, row: 8 }, { col: 16, row: 5 }));
  // Turn 4 (up -> right), block cols 16-17 rows 5-6: main cuts the inside,
  // passing sweeps the outside.
  main.push(...run({ col: 18, row: 6 }, { col: 19, row: 6 }));
  passing.push(...run({ col: 17, row: 5 }, { col: 19, row: 5 }));
  return { main, passing };
}

function freshTowerSpecs(): TowerSpecs {
  return Object.fromEntries(
    Object.entries(TOWER_SPECS).map(([kind, spec]) => [kind, { ...spec }]),
  ) as TowerSpecs;
}

function freshEnemySpecs(): EnemySpecs {
  return Object.fromEntries(
    Object.entries(ENEMY_SPECS).map(([kind, spec]) => [kind, { ...spec }]),
  ) as EnemySpecs;
}

interface SpawnResult {
  readonly enemies: EnemyRecord[];
  readonly nextId: number;
}

function spawnWave(wave: number, nextId: number): SpawnResult {
  const composition = WAVE_COMPOSITIONS[wave];
  if (!composition) return { enemies: [], nextId };
  // Spawn each enemy on its own spine cell, so enemies never start on the
  // same cell. The first-spawned enemy leads the queue. All enemies start
  // in the main lane.
  const enemies: EnemyRecord[] = [];
  let id = nextId;
  for (let i = 0; i < composition.length; i++) {
    const kind = composition[i];
    const spec = ENEMY_SPECS[kind];
    enemies.push({ enemy_id: id, kind, hp: spec.hp, max_hp: spec.hp, position: composition.length - 1 - i, lane: 'main' });
    id += 1;
  }
  return { enemies, nextId: id };
}

function freshState(startingLives: number = STARTING_LIVES, mode: GameMode = 'classic'): MatchState {
  const { enemies, nextId } = spawnWave(1, 1);
  const corridor = buildCorridor();
  return {
    status: 'ongoing',
    gold: STARTING_GOLD,
    lives: startingLives,
    wave: 1,
    tick: 0,
    next_tower_id: 1,
    next_enemy_id: nextId,
    cols: COLS,
    rows: ROWS,
    path: corridor.main,
    passing_lane: corridor.passing,
    towers: [],
    enemies,
    tower_specs: freshTowerSpecs(),
    enemy_specs: freshEnemySpecs(),
    mode,
    chain_hits: [],
    lava_cells: [],
    ...(mode === 'well' ? { well_cell: WELL_CELL, well_velocity: { col: 0, row: 0 } } : {}),
  };
}

function sameCell(a: Cell, b: Cell): boolean {
  return a.col === b.col && a.row === b.row;
}

/** The center of mass of the towers and the enemies, all mass 1 each. */
function centerOfMass(state: MatchState, enemies: MatchState['enemies']): { col: number; row: number } | null {
  let cols = 0;
  let rows = 0;
  let n = 0;
  for (const tower of state.towers) {
    cols += tower.cell.col;
    rows += tower.cell.row;
    n++;
  }
  for (const enemy of enemies) {
    const cell = enemyCell(state, enemy.position, enemy.lane);
    if (!cell) continue;
    cols += cell.col;
    rows += cell.row;
    n++;
  }
  return n === 0 ? null : { col: cols / n, row: rows / n };
}

/**
 * The field a mass produces at a distance, softened so it fades to zero at
 * zero range instead of blowing up: F = G*m*r/(r^2 + soft^2)^1.5. Outside the
 * softening radius it is the ordinary inverse-square law.
 */
function fieldStrength(mass: number, distSq: number, dist: number): number {
  const soft = distSq + WELL_SOFT * WELL_SOFT;
  return (GRAVITY * mass * dist) / (soft * Math.sqrt(soft));
}

/** The hole's next position and velocity: gravity accelerates it towards the
 * room's centre of mass, drag bleeds off speed, and the balance of the two is
 * a terminal velocity that rises smoothly with distance rather than snapping
 * to a cap. */
function nextWellMotion(
  state: MatchState,
  hole: { col: number; row: number },
  velocity: { col: number; row: number },
  enemies: MatchState['enemies']
): { cell: { col: number; row: number }; velocity: { col: number; row: number } } {
  const center = centerOfMass(state, enemies);
  if (!center) return { cell: hole, velocity: { col: 0, row: 0 } };
  const dx = center.col - hole.col;
  const dy = center.row - hole.row;
  const distSq = dx * dx + dy * dy;
  const dist = Math.sqrt(distSq);
  // The room's mass and centre of mass are the ones at the start of the tick.
  const mass = state.towers.length + enemies.length;
  const accel = fieldStrength(mass, distSq, dist);
  let vx = velocity.col + (dist === 0 ? 0 : (dx / dist) * accel) - WELL_DRAG * velocity.col;
  let vy = velocity.row + (dist === 0 ? 0 : (dy / dist) * accel) - WELL_DRAG * velocity.row;
  // The cap only bites in an extremely crowded room.
  const newSpeed = Math.hypot(vx, vy);
  if (newSpeed > WELL_MAX_SPEED) {
    const f = WELL_MAX_SPEED / newSpeed;
    vx *= f;
    vy *= f;
  }
  // The board walls the hole but does not stop it dead: the velocity carries
  // on and the centre of mass pulls it back.
  const col = Math.max(0, Math.min(state.cols - 1, hole.col + vx));
  const row = Math.max(0, Math.min(state.rows - 1, hole.row + vy));
  return { cell: { col, row }, velocity: { col: vx, row: vy } };
}

/**
 * The pull the hole exerts on a cell, as a vector pointing at the hole with its
 * strength - the same softened inverse-square law the hole itself falls by.
 */
function pullVector(wellCell: { col: number; row: number }, cell: Cell): { col: number; row: number; field: number } {
  const dx = wellCell.col - cell.col;
  const dy = wellCell.row - cell.row;
  const distSq = dx * dx + dy * dy;
  const dist = Math.sqrt(distSq);
  // At zero range the pull has no direction; the hole is on top of the enemy
  // and will eat it at the end of this tick.
  if (dist === 0) return { col: 0, row: 0, field: 0 };
  const field = Math.min(ENEMY_MAX_PULL, fieldStrength(WELL_MASS, distSq, dist));
  return { col: (dx / dist) * field, row: (dy / dist) * field, field };
}

/** How far an enemy leans towards the hole inside its own tile: the pull,
 * capped at half a cell, so the enemy is visibly dragged off centre but never
 * leaves the tile it stands on. */
function leanTug(wellCell: { col: number; row: number }, cell: Cell): { col: number; row: number } {
  const pull = pullVector(wellCell, cell);
  if (pull.field === 0) return { col: 0, row: 0 };
  const magnitude = Math.min(TUG_MAX, pull.field);
  return { col: (pull.col / pull.field) * magnitude, row: (pull.row / pull.field) * magnitude };
}

function upgradeCost(kind: TowerType, tier: number): number {
  const spec = TOWER_SPECS[kind];
  return tier === 2 ? spec.tier_cost_2 : spec.tier_cost_3;
}

/* ---------------- place / upgrade / sell ---------------- */

function placeOn(state: MatchState, input: { tower_type: TowerType; cell: Cell }) {
  const spec = state.tower_specs[input.tower_type];
  const { cell, tower_type } = input;
  if (!isCellOnBoard(state, cell)) {
    return answer('refused', { state, reason: 'out of board' as const });
  }
  if (state.path.some((p) => sameCell(p, cell)) || state.passing_lane.some((p) => sameCell(p, cell))) {
    return answer('refused', { state, reason: 'cell on path' as const });
  }
  if (state.towers.some((t) => sameCell(t.cell, cell))) {
    return answer('refused', { state, reason: 'occupied' as const });
  }
  if (!spec || state.gold < spec.cost) {
    return answer('refused', { state, reason: 'not enough gold' as const });
  }
  const tower: TowerRecord = {
    tower_id: state.next_tower_id,
    kind: tower_type,
    tier: 1,
    cell: { col: cell.col, row: cell.row },
    invested: spec.cost,
    cooldown: 0,
  };
  return answer('placed', {
    state: {
      ...state,
      gold: state.gold - spec.cost,
      towers: [...state.towers, tower],
      next_tower_id: state.next_tower_id + 1,
    },
    tower_id: tower.tower_id,
  });
}

function isCellOnBoard(state: MatchState, cell: Cell): boolean {
  return cell.col >= 0 && cell.col < state.cols && cell.row >= 0 && cell.row < state.rows;
}

function upgradeTower(state: MatchState, input: { tower_id: number }) {
  const tower = state.towers.find((t) => t.tower_id === input.tower_id);
  if (!tower) {
    return answer('refused', { state, reason: 'no such tower' as const });
  }
  if (tower.tier >= 3) {
    return answer('refused', { state, reason: 'already at max tier' as const });
  }
  const cost = upgradeCost(tower.kind, tower.tier + 1);
  if (state.gold < cost) {
    return answer('refused', { state, reason: 'not enough gold' as const });
  }
  return answer('upgraded', {
    state: {
      ...state,
      gold: state.gold - cost,
      towers: state.towers.map((t) =>
        t.tower_id === tower.tower_id
          ? { ...t, tier: t.tier + 1, invested: t.invested + cost, cooldown: 0 }
          : t,
      ),
    },
    tower_id: tower.tower_id,
  });
}

function sellTower(state: MatchState, input: { tower_id: number }) {
  const tower = state.towers.find((t) => t.tower_id === input.tower_id);
  if (!tower) {
    return answer('refused', { state, reason: 'no such tower' as const });
  }
  return answer('sold', {
    state: {
      ...state,
      gold: state.gold + Math.floor(tower.invested / 2),
      towers: state.towers.filter((t) => t.tower_id !== tower.tower_id),
    },
    tower_id: tower.tower_id,
  });
}

/* ---------------- the battle ---------------- */

function enemyCell(state: MatchState, position: number, lane: 'main' | 'passing'): Cell | undefined {
  if (position < 0) return undefined;
  if (lane === 'passing') return position < state.passing_lane.length ? state.passing_lane[position] : undefined;
  return position < state.path.length ? state.path[position] : undefined;
}

function distanceFrom(cell: Cell, towerCell: Cell): number {
  return Math.abs(cell.col - towerCell.col) + Math.abs(cell.row - towerCell.row);
}

function advance(state: MatchState): MatchState {
  let gold = state.gold;
  let lives = state.lives;
  const tick = state.tick + 1;
  let wave = state.wave;
  let nextEnemyId = state.next_enemy_id;
  let enemies = state.enemies.map((e) => ({ ...e }));
  let towers = state.towers.map((t) => ({ ...t }));
  const pathLength = state.path.length;
  const mode: GameMode = state.mode ?? 'classic';
  const chainHits: Cell[] = [];

  // Fire the towers.
  for (const tower of towers) {
    const spec = state.tower_specs[tower.kind];
    if (!spec) continue;
    tower.cooldown = Math.max(0, tower.cooldown - 1);
    if (tower.cooldown > 0) continue;
    const damage = spec.damage * tower.tier;
    const targets = enemies.filter((enemy) => {
      const cell = enemyCell(state, enemy.position, enemy.lane);
      if (!cell) return false;
      return distanceFrom(cell, tower.cell) <= spec.range;
    });
    if (mode === 'chain' && targets.length > 0) {
      // A bolt, not an area blast: it strikes the enemy furthest along, then
      // hops to the nearest enemy within two cells of the one last struck,
      // losing a quarter of its damage at every hop, for four hops at most.
      // A splash tower still splashes: its blast hits everything in range, and
      // the bolt then leaves the blast and arcs out to enemies the splash
      // cannot reach. No enemy is struck twice by one shot.
      const struck = new Set<number>();
      let origin: (typeof enemies)[number];
      if (tower.kind === 'splash') {
        for (const target of targets) {
          target.hp = target.hp - damage;
          struck.add(target.enemy_id);
          const cell = enemyCell(state, target.position, target.lane);
          if (cell) chainHits.push(cell);
        }
      }
      origin = targets.reduce((a, b) => (b.position > a.position ? b : a));
      if (!struck.has(origin.enemy_id)) {
        struck.add(origin.enemy_id);
        origin.hp = origin.hp - damage;
        const cell = enemyCell(state, origin.position, origin.lane);
        if (cell) chainHits.push(cell);
      }
      let bolt = damage;
      let currentCell = enemyCell(state, origin.position, origin.lane);
      for (let hop = 0; hop < CHAIN_HOPS; hop++) {
        if (!currentCell) break;
        let next: (typeof enemies)[number] | null = null;
        let nextCell: Cell | null = null;
        let best = CHAIN_RADIUS + 1;
        for (const enemy of enemies) {
          if (struck.has(enemy.enemy_id) || enemy.hp <= 0) continue;
          const other = enemyCell(state, enemy.position, enemy.lane);
          if (!other) continue;
          const d = distanceFrom(other, currentCell);
          if (d <= CHAIN_RADIUS && (d < best || (d === best && next && enemy.position > next.position))) {
            best = d;
            next = enemy;
            nextCell = other;
          }
        }
        if (!next || !nextCell) break;
        struck.add(next.enemy_id);
        bolt = Math.max(1, Math.floor((bolt * 3) / 4));
        next.hp = next.hp - bolt;
        chainHits.push(nextCell);
        currentCell = nextCell;
      }
    } else if (tower.kind === 'splash') {
      for (const enemy of targets) enemy.hp = enemy.hp - damage;
    } else if (targets.length > 0) {
      const best = targets.reduce((a, b) => (b.position > a.position ? b : a));
      best.hp = best.hp - damage;
    }
    tower.cooldown = spec.rate;
  }

  // Lava: every sixth tick a 2x2 block of the corridor erupts. Anything
  // standing in it burns, and a tower beside the eruption is scorched quiet
  // for a few ticks — nothing can be built on the track, so a tower is never
  // in the lava itself, only next to it.
  let lavaCells: Cell[] = [];
  if (mode === 'lava' && tick % LAVA_PERIOD === 0) {
    const blocks = cornerBlocks(state);
    if (blocks.length > 0) lavaCells = blocks[((tick / LAVA_PERIOD) - 1) % blocks.length];
    for (const enemy of enemies) {
      const cell = enemyCell(state, enemy.position, enemy.lane);
      if (cell && lavaCells.some((lava) => sameCell(lava, cell))) enemy.hp = enemy.hp - LAVA_DAMAGE;
    }
    for (const tower of towers) {
      const beside = lavaCells.some((lava) => Math.abs(lava.col - tower.cell.col) + Math.abs(lava.row - tower.cell.row) <= 1);
      if (beside) tower.cooldown = tower.cooldown + SCORCH_TICKS;
    }
  }

  // Dead enemies are removed and their reward is collected.
  const survivors: EnemyRecord[] = [];
  for (const enemy of enemies) {
    if (enemy.hp <= 0) {
      const spec = state.enemy_specs[enemy.kind];
      if (spec) gold += spec.reward;
      continue;
    }
    survivors.push(enemy);
  }
  enemies = survivors;

  // The singularity falls with inertia: the room's gravity accelerates it
  // towards the centre of mass, drag gives it a terminal speed, and it overshoots
  // and settles rather than snapping between two speeds. The move happens
  // before the enemies, so the pull they feel comes from where the hole
  // actually is this tick.
  let wellCell = mode === 'well' ? (state.well_cell ?? WELL_CELL) : undefined;
  let wellVelocity = mode === 'well' ? (state.well_velocity ?? { col: 0, row: 0 }) : undefined;
  if (mode === 'well' && wellCell) {
    // The room's mass and centre of mass are the ones at the start of the
    // tick, so the fall is the gravity of the board as it was this tick.
    const motion = nextWellMotion(state, wellCell, wellVelocity ?? { col: 0, row: 0 }, state.enemies);
    wellCell = motion.cell;
    wellVelocity = motion.velocity;
  }

  // Time warp: every fifth tick the corridor runs backwards. The enemies are
  // dragged back three cells and lose that tick's step entirely.
  const draggedBack = mode === 'rewind' && tick % REWIND_PERIOD === 0;

  // Enemies advance along the corridor. Within a lane they never share a
  // cell: each enemy is clamped one cell behind the enemy ahead of it in the
  // same lane. Whenever a lane clamps an enemy, the other lane is tried in
  // both directions, and the enemy takes whichever lane gets it further.
  // So neither lane is a dead end: there is no point on the track where
  // passing is impossible, including the corners.
  const queue = [...enemies].sort((a, b) => (b.position - a.position) || (b.enemy_id - a.enemy_id));
  const remaining: EnemyRecord[] = [];
  // Cells claimed in each lane. A lane is a queue: an enemy can never land on
  // a cell another enemy is holding, so a pull backwards compresses the pack
  // rather than stacking two enemies on one cell.
  const taken: Record<'main' | 'passing', Set<number>> = { main: new Set(), passing: new Set() };
  for (const enemy of enemies) taken[enemy.lane].add(enemy.position);
  let lost = 0;
  const speedOf = (kind: EnemyKind): number => state.enemy_specs[kind]?.speed ?? 1;
  for (const enemy of queue) {
    // Where this enemy would end up in a lane this tick: its own speed plus
    // whatever whole cells the hole's pull has built up in its drift. The pull
    // is fractional and carried from tick to tick, so a weak tug accumulates
    // until the enemy slides a cell - forwards if the hole is ahead of it,
    // backwards if the hole is behind.
    const pullIn = (lane: 'main' | 'passing'): { target: number; drift: number } => {
      if (draggedBack) return { target: Math.max(0, enemy.position - REWIND_CELLS), drift: 0 };
      const cell = enemyCell(state, enemy.position, lane);
      const ahead = enemyCell(state, enemy.position + 1, lane);
      if (!cell || !ahead || !wellCell) return { target: enemy.position + speedOf(enemy.kind), drift: 0 };
      const pull = pullVector(wellCell, cell);
      const ux = ahead.col - cell.col;
      const uy = ahead.row - cell.row;
      const uLen = Math.hypot(ux, uy);
      const along = uLen === 0 ? 0 : (pull.col * ux + pull.row * uy) / uLen;
      const carried = Math.max(-ENEMY_MAX_PULL, Math.min(ENEMY_MAX_PULL, (enemy.drift ?? 0) + along));
      const steps = Math.trunc(carried);
      return { target: enemy.position + speedOf(enemy.kind) + steps, drift: carried - steps };
    };
    const reachIn = (lane: 'main' | 'passing'): { target: number; drift: number } => {
      const pulled = pullIn(lane);
      if (pulled.target >= pathLength) return pulled; // walks off the end of the track
      // Stepping into the other lane is a move even when the index stays the
      // same, because the two lanes are different cells. A lane is a queue:
      // an enemy can never land on a cell another enemy is holding.
      if (lane !== enemy.lane) {
        return taken[lane].has(pulled.target) ? { target: -1, drift: 0 } : pulled;
      }
      // In its own lane a blocked enemy holds ground but keeps the pull it has
      // accumulated, so it releases the moment the cell ahead frees up.
      if (pulled.target !== enemy.position && taken[lane].has(pulled.target)) {
        return { target: enemy.position, drift: pulled.drift };
      }
      return pulled;
    };
    const other: 'main' | 'passing' = enemy.lane === 'main' ? 'passing' : 'main';
    const stay = reachIn(enemy.lane);
    const switchTo = reachIn(other);
    const lane = switchTo.target > stay.target ? other : enemy.lane;
    const chosen = lane === other ? switchTo : stay;
    taken[enemy.lane].delete(enemy.position);
    if (chosen.target >= pathLength) {
      lost += 1;
      continue;
    }
    taken[lane].add(chosen.target);
    const cell = enemyCell(state, chosen.target, lane);
    // Only the singularity mode carries a lean and a pull; the other modes
    // leave the enemies standing dead centre in their tiles.
    const tug = wellCell && cell ? leanTug(wellCell, cell) : undefined;
    remaining.push({
      ...enemy,
      position: chosen.target,
      lane,
      ...(mode === 'well' ? { drift: chosen.drift, tug } : {}),
    });
  }
  enemies = remaining;
  lives = Math.max(0, lives - lost);

  // Anything the singularity touches is sucked in, towers included.
  // Enemies it eats cost no lives.
  if (mode === 'well' && wellCell) {
    // What the hole eats is what it touches - the enemy's leaning position,
    // not just the centre of its tile.
    const touches = (col: number, row: number) => Math.sqrt((col - wellCell.col) ** 2 + (row - wellCell.row) ** 2) <= 0.75;
    enemies = enemies.filter((enemy) => {
      const cell = enemyCell(state, enemy.position, enemy.lane);
      if (!cell) return true;
      const tug = enemy.tug ?? { col: 0, row: 0 };
      return !touches(cell.col + tug.col, cell.row + tug.row);
    });
    towers = towers.filter((tower) => !touches(tower.cell.col, tower.cell.row));
  }

  // The match is lost when lives hit zero.
  let status: MatchState['status'] = state.status;
  if (lives <= 0) {
    lives = 0;
    status = 'loss';
  }

  // Waves advance only while ongoing and the wave is clear.
  if (status === 'ongoing' && enemies.length === 0) {
    if (wave < MAX_WAVES) {
      wave += 1;
      const fresh = spawnWave(wave, nextEnemyId);
      enemies = fresh.enemies;
      nextEnemyId = fresh.nextId;
    } else {
      status = 'win';
    }
  }

  return {
    ...state,
    status,
    gold,
    lives,
    wave,
    tick,
    next_enemy_id: nextEnemyId,
    enemies,
    towers,
    mode,
    chain_hits: mode === 'chain' ? chainHits : [],
    lava_cells: lavaCells,
    ...(mode === 'well' && wellCell ? { well_cell: wellCell, well_velocity: wellVelocity ?? { col: 0, row: 0 } } : {}),
  };
}

export const core = {
  start_match: (input) => answer('started', freshState(input.starting_lives ?? STARTING_LIVES, input.mode ?? 'classic')),
  place_tower: (input) => placeOn(input.state, input),
  upgrade_tower: (input) => upgradeTower(input.state, input),
  sell_tower: (input) => sellTower(input.state, input),
  advance_match: (input) => answer('advanced', advance(input.state)),
} satisfies DomainCore;
