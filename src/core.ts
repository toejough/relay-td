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

const TOWER_SPECS: Record<TowerType, { cost: number; tier_cost_2: number; tier_cost_3: number; damage: number; range: number; rate: number }> = {
  basic: { cost: 50, tier_cost_2: 60, tier_cost_3: 80, damage: 10, range: 2, rate: 2 },
  sniper: { cost: 100, tier_cost_2: 120, tier_cost_3: 160, damage: 25, range: 4, rate: 3 },
  splash: { cost: 85, tier_cost_2: 105, tier_cost_3: 140, damage: 12, range: 2, rate: 2 },
};

const ENEMY_SPECS: Record<EnemyKind, EnemySpec> = {
  runner: { hp: 10, speed: 2, reward: 8 },
  soldier: { hp: 25, speed: 1, reward: 12 },
  tank: { hp: 60, speed: 1, reward: 25 },
};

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
  // right. Each turn is a 2x2 corner block so the passing lane can overtake
  // around the corner too.
  const main: Cell[] = [];
  const passing: Cell[] = [];
  // Top leg: right, main row 5 / passing row 4, cols 0-10
  for (let c = 0; c <= 10; c++) {
    main.push({ col: c, row: 5 });
    passing.push({ col: c, row: 4 });
  }
  // First turn: down, main col 10 / passing col 11, rows 6-10
  for (let r = 6; r <= 10; r++) {
    main.push({ col: 10, row: r });
    passing.push({ col: 11, row: r });
  }
  // Bottom leg: right, main row 10 / passing row 11, cols 11-17
  for (let c = 11; c <= 17; c++) {
    main.push({ col: c, row: 10 });
    passing.push({ col: c, row: 11 });
  }
  // Second turn: up, main col 16 / passing col 17, rows 9-7
  for (let r = 9; r >= 7; r--) {
    main.push({ col: 16, row: r });
    passing.push({ col: 17, row: r });
  }
  // Top-right leg: right, main row 6 / passing row 5, cols 17-19
  for (let c = 17; c <= 19; c++) {
    main.push({ col: c, row: 6 });
    passing.push({ col: c, row: 5 });
  }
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

function freshState(startingLives: number = STARTING_LIVES): MatchState {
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
  };
}

function sameCell(a: Cell, b: Cell): boolean {
  return a.col === b.col && a.row === b.row;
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
  const towers = state.towers.map((t) => ({ ...t }));
  const pathLength = state.path.length;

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
    if (tower.kind === 'splash') {
      for (const enemy of targets) enemy.hp = enemy.hp - damage;
    } else if (targets.length > 0) {
      const best = targets.reduce((a, b) => (b.position > a.position ? b : a));
      best.hp = best.hp - damage;
    }
    tower.cooldown = spec.rate;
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

  // Enemies advance along the corridor. Within a lane they never share a
  // cell: each enemy is clamped one cell behind the enemy ahead of it in the
  // same lane. A faster enemy blocked in its lane switches to the passing
  // lane, so different-speed enemies can overtake instead of queueing.
  const queue = [...enemies].sort((a, b) => (b.position - a.position) || (b.enemy_id - a.enemy_id));
  const remaining: EnemyRecord[] = [];
  let lost = 0;
  for (const enemy of queue) {
    const spec = state.enemy_specs[enemy.kind];
    const speed = spec ? spec.speed : 1;
    const natural = enemy.position + speed;
    const sameLaneAhead = remaining.filter((e) => e.lane === enemy.lane && e.position > enemy.position).sort((a, b) => a.position - b.position)[0];
    let target = natural;
    let lane = enemy.lane;
    if (sameLaneAhead) target = Math.min(target, sameLaneAhead.position - 1);
    // Try the passing lane when the main-lane clamp cost us movement.
    if (sameLaneAhead && target < natural) {
      const aheadSpec = state.enemy_specs[sameLaneAhead.kind];
      const aheadSpeed = aheadSpec ? aheadSpec.speed : 1;
      if (speed > aheadSpeed) {
        const passingAhead = remaining.filter((e) => e.lane === 'passing' && e.position > enemy.position).sort((a, b) => a.position - b.position)[0];
        let passTarget = natural;
        if (passingAhead) passTarget = Math.min(passTarget, passingAhead.position - 1);
        if (passTarget > target) {
          lane = 'passing';
          target = passTarget;
        }
      }
    }
    if (target >= pathLength) {
      lost += 1;
      continue;
    }
    remaining.push({ ...enemy, position: target, lane });
  }
  enemies = remaining;
  lives = Math.max(0, lives - lost);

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

  return { ...state, status, gold, lives, wave, tick, next_enemy_id: nextEnemyId, enemies, towers };
}

export const core = {
  start_match: (input) => answer('started', freshState(input.starting_lives ?? STARTING_LIVES)),
  place_tower: (input) => placeOn(input.state, input),
  upgrade_tower: (input) => upgradeTower(input.state, input),
  sell_tower: (input) => sellTower(input.state, input),
  advance_match: (input) => answer('advanced', advance(input.state)),
} satisfies DomainCore;
