// The core: one function per operation of the manifest in tower_defense.manifest.yaml.
// `satisfies DomainCore` makes `verify` (gate 1) fail when a function is missing or has the wrong type.
import { answer, type DomainCore } from './generated/tower_defense.generated';

const STANDARD_TOWER_SPECS = {
  basic: { cost: 50, damage: 10, range: 2, rate: 2 },
  sniper: { cost: 100, damage: 25, range: 4, rate: 3 },
  splash: { cost: 85, damage: 12, range: 2, rate: 2 },
} as const;

const STANDARD_ENEMY_SPECS = {
  runner: { hp: 10, speed: 2, reward: 8 },
  soldier: { hp: 25, speed: 1, reward: 12 },
  tank: { hp: 60, speed: 1, reward: 25 },
} as const;

export const core = {
  new_game: ({ starting_lives, starting_gold, path_length }) => {
    const path = Array.from({ length: path_length }, (_, i) => ({ col: i, row: 0 }));
    return answer('started', {
      wave_number: 0,
      lives: starting_lives,
      gold: starting_gold,
      tick_count: 0,
      path,
      towers: [],
      enemies: [],
      tower_specs: Object.fromEntries(Object.entries(STANDARD_TOWER_SPECS)),
      enemy_specs: Object.fromEntries(Object.entries(STANDARD_ENEMY_SPECS)),
    });
  },

  place_tower: ({ state, cell, kind }) => {
    const spec = state.tower_specs[kind];
    if (!spec) return answer('refused', state);
    if (state.towers.some((t) => t.cell.col === cell.col && t.cell.row === cell.row)) return answer('refused', state);
    if (state.path.some((p) => p.col === cell.col && p.row === cell.row)) return answer('refused', state);
    if (state.gold < spec.cost) return answer('refused', state);
    return answer('placed', {
      ...state,
      gold: state.gold - spec.cost,
      towers: [...state.towers, { cell: { col: cell.col, row: cell.row }, kind, tier: 1, invested: spec.cost }],
    });
  },

  sell_tower: ({ state, cell }) => {
    const tower = state.towers.find((t) => t.cell.col === cell.col && t.cell.row === cell.row);
    if (!tower) return answer('refused', state);
    return answer('sold', {
      ...state,
      gold: state.gold + Math.floor(tower.invested / 2),
      towers: state.towers.filter((t) => t !== tower),
    });
  },

  start_wave: ({ state, new_enemies }) =>
    answer('wave_started', {
      ...state,
      wave_number: state.wave_number + 1,
      enemies: [...state.enemies, ...new_enemies],
    }),

  tick: ({ state }) => {
    const pathLength = state.path.length;
    const enemySpecs = state.enemy_specs;
    let lives = state.lives;
    let gold = state.gold;
    let enemies = state.enemies.map((e) => ({ ...e }));

    // Towers fire at the enemy closest to the end of the path that is within range.
    for (const tower of state.towers) {
      const spec = state.tower_specs[tower.kind];
      if (!spec) continue;
      let targetIndex = -1;
      let bestPosition = -1;
      for (let i = 0; i < enemies.length; i++) {
        const enemy = enemies[i];
        if (enemy.position >= pathLength) continue;
        const cell = state.path[enemy.position];
        if (!cell) continue;
        const distance = Math.abs(cell.col - tower.cell.col) + Math.abs(cell.row - tower.cell.row);
        if (distance > spec.range) continue;
        if (enemy.position > bestPosition) {
          bestPosition = enemy.position;
          targetIndex = i;
        }
      }
      if (targetIndex >= 0) {
        enemies[targetIndex] = { ...enemies[targetIndex], hp: enemies[targetIndex].hp - spec.damage * tower.tier };
      }
    }

    // Dead enemies are removed and their gold is collected.
    enemies = enemies.filter((enemy) => {
      if (enemy.hp > 0) return true;
      const spec = enemySpecs[enemy.kind];
      if (spec) gold += spec.reward;
      return false;
    });

    // Enemies advance; enemies past the end of the path are removed and cost a life.
    const survivors: typeof enemies = [];
    let lost = 0;
    for (const enemy of enemies) {
      const spec = enemySpecs[enemy.kind];
      const speed = spec ? spec.speed : 1;
      const next = { ...enemy, position: enemy.position + speed };
      if (next.position >= pathLength) {
        lost += 1;
        continue;
      }
      survivors.push(next);
    }
    lives = Math.max(0, lives - lost);

    return answer('ticked', {
      ...state,
      lives,
      gold,
      tick_count: state.tick_count + 1,
      enemies: survivors,
    });
  },
} satisfies DomainCore;
