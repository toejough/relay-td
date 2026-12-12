// The web layer of the tower defense game. It talks to the game only through
// runOperation, so every transition of the game is proven by the contract.
import '@ui-sdk/web/button';
import '@ui-sdk/web/slider';
import '@ui-sdk/web/tabs';

import { core } from '../src/core';

import {
  runOperation,
  type Cell,
  type GameMode,
  type MatchState,
  type TowerRecord,
  type TowerType,
} from '../src/generated/tower_defense.generated';

/* ------------------------------------------------------------------ *
 *  Configuration
 * ------------------------------------------------------------------ */
/** The new 1x baseline: a tick every 400 ms (half of the original 200 ms at 0.5x). */
const TICK_MS = 400;

/** Real interval between ticks, in ms, at the current speed multiplier. */
function tickInterval(view: View): number {
  return TICK_MS / view.speedMult;
}
const COLS = 20;
const ROWS = 12;
const CELL = 44;
const MAX_WAVES = 10;

const TOWER_COLOR: Record<TowerType, string> = {
  basic: '#3df5ff',
  sniper: '#ffd36b',
  splash: '#ff3df0',
};

/** The classic game, plus the four variant modes layered on top of it. */
const MODE_NAME: Record<GameMode, string> = {
  classic: 'Classic',
  chain: 'Chain Lightning',
  rewind: 'Time Warp',
  lava: 'Volcano',
  well: 'Singularity',
};
const MODE_ACCENT: Record<GameMode, string> = {
  classic: '#3df5ff',
  chain: '#ffd36b',
  rewind: '#7ec8ff',
  lava: '#ff6b28',
  well: '#ff3df0',
};
/** The same numbers the core uses for the variant modes. */
const CHAIN_RADIUS = 2;
const CHAIN_HOPS = 4;
const LAVA_PERIOD = 6;
const REWIND_PERIOD = 5;

/* ------------------------------------------------------------------ *
 *  View state
 * ------------------------------------------------------------------ */
interface Tracer {
  readonly fromCol: number;
  readonly fromRow: number;
  readonly toCol: number;
  readonly toRow: number;
  readonly born: number;
  readonly color: string;
  readonly jagged?: boolean;
}

interface Burst {
  readonly col: number;
  readonly row: number;
  readonly born: number;
}

interface View {
  state: MatchState;
  prev: MatchState | null;
  tickStartedAt: number;
  speedMult: number;
  paused: boolean;
  over: boolean;
  mode: GameMode;
  selectedKind: TowerType;
  selectedTowerId: number | null;
  tracers: Tracer[];
  bursts: Burst[];
  hoverCell: Cell | null;
}

/* ------------------------------------------------------------------ *
 *  DOM
 * ------------------------------------------------------------------ */
const $ = <T extends HTMLElement = HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`missing #${id}`);
  return el as T;
};

const canvas = $<HTMLCanvasElement>('board');
const ctx = canvas.getContext('2d')!;
const goldEl = $('gold');
const livesEl = $('lives');
const waveEl = $('wave');
const tickEl = $('tick');
const messageEl = $('message');
const overlay = $('overlay');
const overlayText = $('overlay-text');
const againBtn = $<HTMLElement>('again-btn');
const newBtn = $<HTMLElement>('new-btn');
const speedSlider = $<HTMLElement>('speed-slider') as HTMLElement & { value: number; addEventListener: (t: string, h: (e: Event) => void) => void };
const speedValue = $('speed-value');
const pauseBtn = $<HTMLElement>('pause-btn');
const panel = $('panel');
const panelTitle = $('panel-title');
const panelDetail = $('panel-detail');
const upgradeBtn = $<HTMLElement>('upgrade-btn');
const sellBtn = $<HTMLElement>('sell-btn');
const towerButtons = Array.from(document.querySelectorAll<HTMLElement>('ui-button.tower-btn'));
const modeTabs = $<HTMLElement>('mode-tabs') as HTMLElement & {
  value: string;
  addEventListener: (type: string, handler: (event: Event) => void) => void;
};
const modeNameEl = $('mode-name');

function innerButton(wrapper: HTMLElement): HTMLButtonElement {
  const btn = wrapper.querySelector('button');
  if (!btn) throw new Error('missing inner button');
  return btn;
}

let view: View;

/* ------------------------------------------------------------------ *
 *  Game actions — every one goes through runOperation
 * ------------------------------------------------------------------ */
function startMatch(mode: GameMode = 'classic'): void {
  const result = runOperation(core, 'start_match', { mode });
  if (!result.ok) throw new Error(`start_match failed: ${result.failures.map((f) => f.failure_message).join('; ')}`);
  view = {
    state: result.value,
    prev: null,
    tickStartedAt: performance.now(),
    speedMult: 1.0,
    paused: true,
    over: false,
    mode,
    selectedKind: 'basic',
    selectedTowerId: null,
    tracers: [],
    bursts: [],
    hoverCell: null,
  };
  document.body.style.setProperty('--mode-accent', MODE_ACCENT[mode]);
  modeNameEl.textContent = MODE_NAME[mode];
  overlay.classList.add('hidden');
  speedSlider.value = view.speedMult;
  updateSpeedLabel();
  messageEl.textContent = mode === 'classic'
    ? 'Match started — build your towers'
    : `${MODE_NAME[mode]} — new match, same rules, one wild twist`;
}

function selectMode(mode: GameMode): void {
  startMatch(mode);
  updatePauseButton();
  renderAndHUD();
}

function advance(): void {
  if (view.over) return;
  const prev = view.state;
  const result = runOperation(core, 'advance_match', { state: prev });
  if (!result.ok) {
    // The contract broke: do not advance, and say so instead of freezing silently.
    const message = `Rules broken — game paused: ${result.failures.map((f) => f.failure_message).join('; ')}`;
    console.error(message);
    showMessage(message);
    view.paused = true;
    updatePauseButton();
    return;
  }
  const next = result.value;
  view.prev = prev;
  view.state = next;
  view.tickStartedAt = performance.now();
  detectShotsAndBursts(prev, next);
  if (next.status === 'win') {
    view.over = true;
    showOverlay('Victory — all waves cleared');
  } else if (next.status === 'loss') {
    view.over = true;
    showOverlay('Defeat — the tower fell');
  }
  renderAndHUD();
}

function showOverlay(text: string): void {
  overlayText.textContent = text;
  overlay.classList.remove('hidden');
}

function hideOverlay(): void {
  overlay.classList.add('hidden');
}

function selectedTower(): TowerRecord | null {
  if (view.selectedTowerId == null) return null;
  return view.state.towers.find((t) => t.tower_id === view.selectedTowerId) ?? null;
}

function upgradeCost(tower: TowerRecord): number | null {
  const spec = view.state.tower_specs[tower.kind];
  if (!spec) return null;
  if (tower.tier === 1) return spec.tier_cost_2;
  if (tower.tier === 2) return spec.tier_cost_3;
  return null;
}

function placeSelectedAt(cell: Cell): void {
  const result = runOperation(core, 'place_tower', { state: view.state, tower_type: view.selectedKind, cell });
  if (!result.ok) {
    showMessage('Could not place the tower');
    return;
  }
  if (result.output === 'placed') {
    view.state = result.value.state;
    view.prev = null;
    view.selectedTowerId = null;
    showMessage(`Placed a ${view.selectedKind} tower`);
  } else {
    const reason = result.value.reason;
    showMessage(reason === 'not enough gold' ? `Not enough gold for a ${view.selectedKind} tower` : `Cannot place a ${view.selectedKind} tower: ${reason}`);
  }
  renderAndHUD();
}

function upgradeSelected(): void {
  const tower = selectedTower();
  if (!tower) return;
  const result = runOperation(core, 'upgrade_tower', { state: view.state, tower_id: tower.tower_id });
  if (!result.ok) { showMessage('Could not upgrade the tower'); return; }
  if (result.output === 'upgraded') {
    view.state = result.value.state;
    view.prev = null;
    showMessage(`${tower.kind} tower upgraded to tier ${result.value.state.towers.find((t) => t.tower_id === tower.tower_id)?.tier ?? tower.tier + 1}`);
  } else {
    showMessage(result.value.reason === 'not enough gold' ? 'Not enough gold to upgrade' : `Cannot upgrade: ${result.value.reason}`);
  }
  renderAndHUD();
}

function sellSelected(): void {
  const tower = selectedTower();
  if (!tower) return;
  const result = runOperation(core, 'sell_tower', { state: view.state, tower_id: tower.tower_id });
  if (!result.ok) { showMessage('Could not sell the tower'); return; }
  if (result.output === 'sold') {
    view.state = result.value.state;
    view.prev = null;
    view.selectedTowerId = null;
    showMessage('Tower sold — half the invested gold back');
  } else {
    showMessage(`Cannot sell: ${result.value.reason}`);
  }
  renderAndHUD();
}

function showMessage(text: string): void {
  messageEl.textContent = text;
}

/* ------------------------------------------------------------------ *
 *  Tracers and death bursts — visual effects derived from the state
 * ------------------------------------------------------------------ */
function detectShotsAndBursts(prev: MatchState, next: MatchState): void {
  const now = performance.now();
  for (const tower of next.towers) {
    const before = prev.towers.find((t) => t.tower_id === tower.tower_id);
    if (!before) continue;
    const spec = next.tower_specs[tower.kind];
    if (!spec) continue;
    const fired = before.cooldown <= 1;
    if (!fired) continue;
    const targets = prev.enemies.filter((enemy) => {
      const cell = enemyCellOf(prev, enemy.position, enemy.lane);
      if (!cell) return false;
      return Math.abs(cell.col - tower.cell.col) + Math.abs(cell.row - tower.cell.row) <= spec.range;
    });
    if (targets.length === 0) continue;
    // Chain lightning is a bolt, not an area blast: it strikes the enemy
    // furthest along, then hops to the nearest enemy within two cells of the
    // one last struck, losing a quarter of its strength at every hop, four
    // hops at most. A splash tower still splashes: the blast hits every enemy
    // in range, and the bolt then arcs out of the blast. Basic and sniper hit
    // only the furthest-advanced enemy.
    const mode = next.mode ?? 'classic';
    const boltColor = '#e9f7ff';
    const blastColor = '#ff3df0';
    const shots: Array<{ from: Cell; to: Cell; color: string; jagged: boolean }> = [];
    if (mode === 'chain') {
      const struck = new Set<number>();
      if (tower.kind === 'splash') {
        for (const target of targets) {
          const cell = enemyCellOf(prev, target.position, target.lane);
          if (!cell) continue;
          struck.add(target.enemy_id);
          shots.push({ from: tower.cell, to: cell, color: blastColor, jagged: false });
        }
      }
      const origin = targets.reduce((a, b) => (b.position > a.position ? b : a));
      let current = enemyCellOf(prev, origin.position, origin.lane);
      if (!current) continue;
      if (!struck.has(origin.enemy_id)) {
        struck.add(origin.enemy_id);
        shots.push({ from: tower.cell, to: current, color: boltColor, jagged: true });
      }
      for (let hop = 0; hop < CHAIN_HOPS; hop++) {
        let nextEnemy: MatchState['enemies'][number] | null = null;
        let nextCell: Cell | null = null;
        let best = CHAIN_RADIUS + 1;
        for (const enemy of prev.enemies) {
          if (struck.has(enemy.enemy_id)) continue;
          const other = enemyCellOf(prev, enemy.position, enemy.lane);
          if (!other) continue;
          const d = Math.abs(other.col - current.col) + Math.abs(other.row - current.row);
          if (d <= CHAIN_RADIUS && (d < best || (d === best && nextEnemy && enemy.position > nextEnemy.position))) {
            best = d;
            nextEnemy = enemy;
            nextCell = other;
          }
        }
        if (!nextEnemy || !nextCell) break;
        struck.add(nextEnemy.enemy_id);
        shots.push({ from: current, to: nextCell, color: boltColor, jagged: true });
        current = nextCell;
      }
    } else if (tower.kind === 'splash') {
      for (const target of targets) {
        const cell = enemyCellOf(prev, target.position, target.lane);
        if (cell) shots.push({ from: tower.cell, to: cell, color: blastColor, jagged: false });
      }
    } else {
      const target = targets.reduce((a, b) => (b.position > a.position ? b : a));
      const cell = enemyCellOf(prev, target.position, target.lane);
      if (cell) shots.push({ from: tower.cell, to: cell, color: blastColor, jagged: false });
    }
    for (const shot of shots) {
      view.tracers.push({
        fromCol: shot.from.col,
        fromRow: shot.from.row,
        toCol: shot.to.col,
        toRow: shot.to.row,
        born: now,
        color: shot.color,
        jagged: shot.jagged,
      });
    }
  }
  for (const enemy of prev.enemies) {
    const stillThere = next.enemies.some((e) => e.enemy_id === enemy.enemy_id);
    if (stillThere) continue;
    // A death burst is for tower kills; an enemy that simply reached the end
    // of the path (lives lost) is not a kill.
    const spec = prev.enemy_specs[enemy.kind];
    const speed = spec ? spec.speed : 1;
    if (enemy.position + speed >= prev.path.length) continue;
    const cell = enemyCellOf(prev, enemy.position, enemy.lane);
    if (!cell) continue;
    view.bursts.push({ col: cell.col, row: cell.row, born: now });
  }
  view.tracers = view.tracers.filter((t) => now - t.born < 350);
  view.bursts = view.bursts.filter((b) => now - b.born < 600);
}

function enemyCellOf(state: MatchState, position: number, lane: 'main' | 'passing' = 'main'): Cell | null {
  if (position < 0) return null;
  if (lane === 'passing') {
    if (position >= state.passing_lane.length) return null;
    const cell = state.passing_lane[position];
    return cell ? { col: cell.col, row: cell.row } : null;
  }
  if (position >= state.path.length) return null;
  const cell = state.path[position];
  return cell ? { col: cell.col, row: cell.row } : null;
}

/* ------------------------------------------------------------------ *
 *  Board geometry and rendering
 * ------------------------------------------------------------------ */
function cellSize(): number {
  return canvas.width / COLS;
}

function isPath(cell: Cell): boolean {
  return view.state.path.some((p) => p.col === cell.col && p.row === cell.row) ||
    view.state.passing_lane.some((p) => p.col === cell.col && p.row === cell.row);
}

function isTowerAt(cell: Cell): TowerRecord | undefined {
  return view.state.towers.find((t) => t.cell.col === cell.col && t.cell.row === cell.row);
}

function isBuildable(cell: Cell): boolean {
  return (
    cell.col >= 0 && cell.col < view.state.cols &&
    cell.row >= 0 && cell.row < view.state.rows &&
    !isPath(cell) && !isTowerAt(cell)
  );
}

function interpolatedEnemy(enemy: MatchState['enemies'][number], r: number) {
  const cell = enemyCellOf(view.state, enemy.position, enemy.lane);
  if (!cell) return null;
  // In singularity mode the enemy does not stand dead centre: the hole's field
  // leans it off centre inside its own tile. The lean is interpolated with the
  // step so the drag reads as a continuous pull, not a jump.
  const tug = enemy.tug ?? { col: 0, row: 0 };
  const prev = view.prev?.enemies.find((e) => e.enemy_id === enemy.enemy_id);
  if (!prev) return { col: cell.col + tug.col, row: cell.row + tug.row, enemy };
  const prevCell = enemyCellOf(view.prev ?? view.state, prev.position, prev.lane);
  if (!prevCell) return { col: cell.col + tug.col, row: cell.row + tug.row, enemy };
  const prevTug = prev.tug ?? { col: 0, row: 0 };
  return {
    col: prevCell.col + (cell.col - prevCell.col) * r + prevTug.col + (tug.col - prevTug.col) * r,
    row: prevCell.row + (cell.row - prevCell.row) * r + prevTug.row + (tug.row - prevTug.row) * r,
    enemy,
  };
}

function draw(): void {
  const size = cellSize();
  const now = performance.now();
  const r = Math.min(1, Math.max(0, (now - view.tickStartedAt) / tickInterval(view)));

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Grid board
  ctx.fillStyle = '#160e2a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = 'rgba(61, 245, 255, 0.14)';
  ctx.lineWidth = 1;
  for (let c = 1; c < COLS; c++) {
    ctx.beginPath(); ctx.moveTo(c * size, 0); ctx.lineTo(c * size, canvas.height); ctx.stroke();
  }
  for (let row = 1; row < ROWS; row++) {
    ctx.beginPath(); ctx.moveTo(0, row * size); ctx.lineTo(canvas.width, row * size); ctx.stroke();
  }

  // Corridor: the main lane and the passing lane beside it
  for (let i = 0; i < view.state.path.length; i++) {
    for (const cell of [view.state.path[i], view.state.passing_lane[i]]) {
      if (!cell) continue;
      ctx.fillStyle = '#35204a';
      roundRect(cell.col * size + 1, cell.row * size + 1, size - 2, size - 2, 6);
      ctx.fillStyle = 'rgba(255, 61, 240, 0.18)';
      ctx.fillRect(cell.col * size + size / 2 - 2, cell.row * size + 4, 4, size - 8);
    }
  }

  // Mode effects — the one wild feature of each variant tab.
  const mode = view.mode;
  if (mode === 'lava') {
    const cells = view.state.lava_cells ?? [];
    drawLava(size, now, cells.length > 0 ? 1 : 0.55, cells.length > 0 ? cells : view.prev?.lava_cells ?? []);
  }
  if (mode === 'well') drawSingularity(size, now, r);
  if (mode === 'rewind') drawWarp(size, now);

  // Hover highlight
  if (view.hoverCell) {
    const cell = view.hoverCell;
    if (isBuildable(cell)) {
      ctx.fillStyle = 'rgba(61, 245, 255, 0.16)';
      ctx.fillRect(cell.col * size + 1, cell.row * size + 1, size - 2, size - 2);
    }
  }

  // Selected tower range + cell highlight
  const selected = selectedTower();
  if (selected) {
    const spec = view.state.tower_specs[selected.kind];
    const cx = (selected.cell.col + 0.5) * size;
    const cy = (selected.cell.row + 0.5) * size;
    if (spec) {
      ctx.beginPath();
      ctx.arc(cx, cy, spec.range * size + size * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(61, 245, 255, 0.08)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(61, 245, 255, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.strokeStyle = '#3df5ff';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(selected.cell.col * size + 1.5, selected.cell.row * size + 1.5, size - 3, size - 3);
  }

  // Towers
  for (const tower of view.state.towers) {
    const cx = (tower.cell.col + 0.5) * size;
    const cy = (tower.cell.row + 0.5) * size;
    const color = TOWER_COLOR[tower.kind];
    const spec = view.state.tower_specs[tower.kind];
    const scorched = mode === 'lava' && spec != null && tower.cooldown > spec.rate;
    ctx.fillStyle = '#0e0718';
    ctx.beginPath(); ctx.arc(cx, cy, size * 0.34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = scorched ? '#8b5a2b' : color;
    ctx.shadowColor = scorched ? '#ff6b28' : color;
    ctx.shadowBlur = scorched ? 4 : 12;
    ctx.beginPath(); ctx.arc(cx, cy, size * 0.22, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    if (scorched) {
      ctx.strokeStyle = '#ff6b28';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, size * 0.32, 0, Math.PI * 2); ctx.stroke();
    }
    // tier pips
    ctx.fillStyle = '#0e0718';
    ctx.font = `bold ${Math.max(9, size * 0.22)}px ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < tower.tier; i++) {
      ctx.fillStyle = '#f3eefc';
      ctx.fillRect(cx - size * 0.26 + i * size * 0.18, cy - size * 0.34, size * 0.12, size * 0.12);
    }
  }

  // Enemies — interpolated. Draw the most battle-worn enemy last so a
  // damaged enemy is never visually hidden behind a full-hp twin.
  const enemiesToDraw = [...view.state.enemies].sort((a, b) => a.hp - b.hp);
  for (const enemy of enemiesToDraw) {
    const pos = interpolatedEnemy(enemy, r);
    if (!pos) continue;
    const spec = view.state.enemy_specs[enemy.kind];
    const maxHp = spec ? spec.hp : Math.max(1, enemy.max_hp);
    const x = (pos.col + 0.5) * size;
    const y = (pos.row + 0.5) * size;
    ctx.fillStyle = enemyColor(enemy.kind);
    ctx.shadowColor = enemyColor(enemy.kind);
    ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.arc(x, y, size * 0.24, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    // The lean: a short streak pointing at the hole, showing which way the
    // enemy is being dragged inside its tile.
    if (enemy.tug) {
      ctx.strokeStyle = 'rgba(255, 61, 240, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + enemy.tug.col * size, y + enemy.tug.row * size);
      ctx.stroke();
    }
    // health bar — thick enough to read clearly at a glance
    const ratio = Math.max(0, Math.min(1, enemy.hp / maxHp));
    const barW = size * 0.78;
    const barH = Math.max(4, size * 0.16);
    const barX = x - barW / 2;
    const barY = y - size * 0.44;
    ctx.fillStyle = '#05030c';
    ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = ratio > 0.5 ? '#7ee787' : ratio > 0.25 ? '#ffd36b' : '#ff5d7a';
    ctx.fillRect(barX, barY, Math.max(1.5, barW * ratio), barH);
  }

  // Tracer lines — fade out
  for (const tracer of view.tracers) {
    const age = now - tracer.born;
    const alpha = Math.max(0, 1 - age / 350);
    if (alpha <= 0) continue;
    const x1 = (tracer.fromCol + 0.5) * size;
    const y1 = (tracer.fromRow + 0.5) * size;
    const x2 = (tracer.toCol + 0.5) * size;
    const y2 = (tracer.toRow + 0.5) * size;
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = tracer.color;
    ctx.lineWidth = tracer.jagged ? 2.5 : 2;
    ctx.shadowColor = tracer.color;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    if (tracer.jagged) {
      // A chain bolt is drawn as a zigzag, so the hop looks like lightning.
      const dx = x2 - x1;
      const dy = y2 - y1;
      const length = Math.hypot(dx, dy) || 1;
      for (let i = 1; i <= 3; i++) {
        const t = i / 3;
        const swing = i === 3 ? 0 : ((tracer.fromCol + tracer.toRow + i) % 2 === 0 ? 1 : -1) * size * 0.18;
        ctx.lineTo(x1 + dx * t + (dy / length) * swing, y1 + dy * t - (dx / length) * swing);
      }
    } else {
      ctx.lineTo(x2, y2);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }
  view.tracers = view.tracers.filter((t) => now - t.born < 350);

  // Death bursts
  for (const burst of view.bursts) {
    const age = now - burst.born;
    const alpha = Math.max(0, 1 - age / 600);
    if (alpha <= 0) continue;
    const cx = (burst.col + 0.5) * size;
    const cy = (burst.row + 0.5) * size;
    const radius = 6 + (1 - alpha) * size * 0.8;
    ctx.strokeStyle = `rgba(255, 61, 240, ${alpha})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = `rgba(61, 245, 255, ${alpha * 0.6})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(cx, cy, radius * 0.55, 0, Math.PI * 2); ctx.stroke();
  }
  view.bursts = view.bursts.filter((b) => now - b.born < 600);
}

function enemyColor(kind: string): string {
  if (kind === 'tank') return '#ff5d7a';
  if (kind === 'soldier') return '#ffd36b';
  return '#7ec8ff';
}

/** Volcano: the erupted 2x2 block of the corridor, glowing and bubbling. */
function drawLava(size: number, now: number, alpha: number, cells: Cell[]): void {
  if (cells.length === 0) return;
  const pulse = 0.5 + 0.5 * Math.sin(now / 220);
  for (const cell of cells) {
    const x = cell.col * size + 1;
    const y = cell.row * size + 1;
    const w = size - 2;
    const h = size - 2;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#6a1a0c';
    roundRect(x, y, w, h, 6);
    ctx.fillStyle = `rgba(255, 107, 40, ${(0.3 + 0.5 * pulse).toFixed(3)})`;
    roundRect(x + 3, y + 3, w - 6, h - 6, 5);
    ctx.fillStyle = `rgba(255, 224, 150, ${(0.4 * pulse).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2, size * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

/** Singularity: the black hole falling through the room. */
function drawSingularity(size: number, now: number, r: number): void {
  const well = view.state.well_cell;
  if (!well) return;
  const prevWell = view.prev?.well_cell;
  let col = well.col;
  let row = well.row;
  let fall = 0;
  if (prevWell) {
    fall = Math.hypot(well.col - prevWell.col, well.row - prevWell.row);
    col = prevWell.col + (well.col - prevWell.col) * r;
    row = prevWell.row + (well.row - prevWell.row) * r;
  }
  const cx = (col + 0.5) * size;
  const cy = (row + 0.5) * size;
  const spin = (now / 900) % (Math.PI * 2);
  const velocity = view.state.well_velocity;
  const speed = velocity ? Math.hypot(velocity.col, velocity.row) : fall;
  // The hole's own speed charges it - the room's mass drives it to a faster
  // glide, so a crowded board visibly charges the well and an empty one leaves
  // it barely twitching. Speed is in cells per tick, capped at two.
  const charge = Math.min(1, speed / 2);
  ctx.strokeStyle = `rgba(255, 61, 240, ${0.4 + 0.4 * charge})`;
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(cx, cy, size * (0.78 + i * 0.14 + charge * 0.22), spin + i, spin + i + 2.1);
    ctx.stroke();
  }
  // The void: one cell, swallowing whatever it sits on.
  ctx.fillStyle = '#0a0614';
  ctx.shadowColor = '#ff3df0';
  ctx.shadowBlur = 12 + 16 * charge;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.52, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#030108';
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.3, 0, Math.PI * 2);
  ctx.fill();
}

/** Time warp: chevrons along the corridor pointing the way the enemies are dragged. */
function drawWarp(size: number, now: number): void {
  const justRewound = view.state.tick % REWIND_PERIOD === 0;
  const pulse = justRewound ? 1 : Math.max(0.25, 1 - (now - view.tickStartedAt) / 900);
  ctx.strokeStyle = `rgba(126, 200, 255, ${0.2 + 0.45 * pulse})`;
  ctx.lineWidth = 2;
  for (let i = 1; i < view.state.path.length; i++) {
    const cell = view.state.path[i];
    const back = view.state.path[i - 1];
    const dx = back.col - cell.col;
    const dy = back.row - cell.row;
    const cx = (cell.col + 0.5) * size;
    const cy = (cell.row + 0.5) * size;
    const len = size * 0.28;
    ctx.beginPath();
    ctx.moveTo(cx + dx * len, cy + dy * len);
    ctx.lineTo(cx - dy * len * 0.6, cy + dx * len * 0.6);
    ctx.lineTo(cx + dy * len * 0.6, cy - dx * len * 0.6);
    ctx.stroke();
  }
}

function roundRect(x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fill();
}

function renderAndHUD(): void {
  draw();
  goldEl.textContent = String(view.state.gold);
  livesEl.textContent = String(view.state.lives);
  waveEl.textContent = String(view.state.wave);
  tickEl.textContent = String(view.state.tick);
  updateTowerButtons();
  updatePanel();
}

function updateTowerButtons(): void {
  for (const btn of towerButtons) {
    const kind = btn.dataset.kind as TowerType | undefined;
    if (!kind) continue;
    const spec = view.state.tower_specs[kind];
    const afford = spec ? view.state.gold >= spec.cost : false;
    btn.disabled = !afford;
    btn.classList.toggle('dimmed', !afford);
    btn.classList.toggle('selected', kind === view.selectedKind);
  }
}

function updatePanel(): void {
  const tower = selectedTower();
  panel.classList.toggle('panel-hidden', tower == null);
  if (!tower) {
    panelTitle.textContent = 'No tower selected';
    panelDetail.textContent = 'Click a placed tower to inspect it';
    upgradeBtn.disabled = true;
    sellBtn.disabled = true;
    return;
  }
  const spec = view.state.tower_specs[tower.kind];
  const cost = upgradeCost(tower);
  panelTitle.textContent = `${tower.kind} · tier ${tower.tier}`;
  const invested = tower.invested;
  const refund = Math.floor(invested / 2);
  panelDetail.textContent = tower.tier >= 3
    ? `Invested ${invested} gold · max tier · refund ${refund}`
    : `Invested ${invested} gold · upgrade to ${cost} · refund ${refund}`;
  upgradeBtn.disabled = cost == null || view.state.gold < cost;
  innerButton(upgradeBtn).textContent = cost == null ? 'Max tier' : `Upgrade · ${cost}g`;
  sellBtn.disabled = false;
  innerButton(sellBtn).textContent = `Sell · ${refund}g`;
}

function updateSpeedLabel(): void {
  speedValue.textContent = `${view.speedMult.toFixed(2)}x`;
}

speedSlider.addEventListener('valuechange', (event) => {
  const detail = (event as CustomEvent).detail as { value: number };
  const n = Number(detail?.value);
  if (!Number.isFinite(n) || n <= 0) return;
  view.speedMult = n;
  view.tickStartedAt = performance.now();
  startTimer();
  updateSpeedLabel();
  renderAndHUD();
});

modeTabs.addEventListener('valuechange', (event) => {
  const detail = (event as CustomEvent).detail as { value: string };
  const value = String(detail?.value ?? 'classic');
  const mode: GameMode = MODE_NAME[value] ? (value as GameMode) : 'classic';
  if (mode === view.mode) return;
  selectMode(mode);
});

/* ------------------------------------------------------------------ *
 *  Events and the render loop
 * ------------------------------------------------------------------ */
function canvasCellAt(event: MouseEvent): Cell | null {
  const rect = canvas.getBoundingClientRect();
  const size = rect.width / COLS;
  const col = Math.floor((event.clientX - rect.left) / size);
  const row = Math.floor((event.clientY - rect.top) / size);
  if (col < 0 || row < 0 || col >= view.state.cols || row >= view.state.rows) return null;
  return { col, row };
}

canvas.addEventListener('click', (event) => {
  const cell = canvasCellAt(event);
  if (!cell) return;
  const tower = isTowerAt(cell);
  if (tower) {
    view.selectedTowerId = tower.tower_id;
    view.selectedKind = tower.kind;
    showMessage(`${tower.kind} tower, tier ${tower.tier}`);
    renderAndHUD();
    return;
  }
  view.selectedTowerId = null;
  if (isBuildable(cell)) {
    placeSelectedAt(cell);
    renderAndHUD();
    return;
  }
  renderAndHUD();
});

canvas.addEventListener('mousemove', (event) => {
  view.hoverCell = canvasCellAt(event);
  renderAndHUD();
});

canvas.addEventListener('mouseleave', () => {
  view.hoverCell = null;
  renderAndHUD();
});

towerButtons.forEach((btn) =>
  innerButton(btn).addEventListener('click', () => {
    const kind = btn.dataset.kind as TowerType | undefined;
    if (!kind) return;
    const spec = view.state.tower_specs[kind];
    if (!spec || view.state.gold < spec.cost) return;
    view.selectedKind = kind;
    renderAndHUD();
  }),
);

innerButton(upgradeBtn).addEventListener('click', () => { upgradeSelected(); });
innerButton(sellBtn).addEventListener('click', () => { sellSelected(); });
innerButton(pauseBtn).addEventListener('click', () => {
  if (view.over) return;
  view.paused = !view.paused;
  view.tickStartedAt = performance.now();
  updatePauseButton();
  renderAndHUD();
});

function updatePauseButton(): void {
  innerButton(pauseBtn).textContent = view.paused ? 'Resume' : 'Pause';
  pauseBtn.classList.toggle('paused', view.paused);
}

innerButton(newBtn).addEventListener('click', () => { startMatch(view.mode); showMessage('New game'); updatePauseButton(); renderAndHUD(); });
innerButton(againBtn).addEventListener('click', () => { startMatch(view.mode); showMessage('New game'); updatePauseButton(); renderAndHUD(); });

function rafLoop(): void {
  renderAndHUD();
  requestAnimationFrame(rafLoop);
}

let tickTimer: number | undefined;

function startTimer(): void {
  window.clearInterval(tickTimer);
  tickTimer = window.setInterval(() => {
    if (view.paused || view.over) return;
    advance();
  }, tickInterval(view));
}

startMatch();
startTimer();
updatePauseButton();
renderAndHUD();
requestAnimationFrame(rafLoop);

