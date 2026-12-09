// The web layer of the tower defense game. It talks to the game only through
// `runOperation`, so every transition of the game is proven by the contract.
import { core } from '../src/core';
import { runOperation } from '../src/generated/tower_defense.generated';
import type { GameState, OperationName, TowerKind } from '../src/generated/tower_defense.generated';

const COLS = 20;
const ROWS = 8;
const PATH_LENGTH = 10;
const TICK_MS = 350;
const MAX_WAVES = 10;

const TOWER_COST: Record<TowerKind, number> = { basic: 50, sniper: 100, splash: 85 };
const TOWER_COLOR: Record<TowerKind, string> = { basic: '#7ec8ff', sniper: '#ffd36b', splash: '#c792ea' };

const WAVE_COMPOSITIONS: Record<number, Array<'runner' | 'soldier' | 'tank'>> = {
  1: ['runner', 'runner', 'runner'],
  2: ['runner', 'runner', 'soldier', 'runner'],
  3: ['soldier', 'runner', 'soldier'],
  4: ['tank', 'soldier', 'runner'],
  5: ['runner', 'runner', 'soldier', 'soldier', 'runner'],
  6: ['tank', 'soldier', 'tank'],
  7: ['runner', 'runner', 'soldier', 'soldier', 'soldier', 'runner'],
  8: ['tank', 'tank', 'soldier'],
  9: ['tank', 'soldier', 'soldier', 'runner', 'runner'],
  10: ['tank', 'tank', 'tank', 'soldier', 'soldier', 'runner'],
};

interface Enemy { id: number; kind: 'runner' | 'soldier' | 'tank'; hp: number; position: number }

interface Game {
  state: GameState;
  nextId: number;
  wave: number;
  paused: boolean;
  over: boolean;
  selected: TowerKind;
  selectedTower: { col: number; row: number } | null;
}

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
const againBtn = $<HTMLButtonElement>('again-btn');
const sellBtn = $<HTMLButtonElement>('sell-btn');
const waveBtn = $<HTMLButtonElement>('wave-btn');
const pauseBtn = $<HTMLButtonElement>('pause-btn');
const newBtn = $<HTMLButtonElement>('new-btn');
const towerButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.tower-btn'));
let game: Game;

function run<N extends OperationName>(operation: N, input: unknown) {
  return runOperation(core, operation, input);
}

function freshGame(): Game {
  const started = run<'new_game'>('new_game', { starting_lives: 20, starting_gold: 150, path_length: PATH_LENGTH });
  if (!started.ok) throw new Error('new_game failed');
  return {
    state: started.value,
    nextId: 1,
    wave: 0,
    paused: false,
    over: false,
    selected: 'basic',
    selectedTower: null,
  };
}

function startWave() {
  const nextWave = game.wave + 1;
  const composition = WAVE_COMPOSITIONS[nextWave];
  if (!composition) {
    showMessage('The game is over');
    return;
  }
  const specs = game.state.enemy_specs;
  const newEnemies: Enemy[] = composition.map((kind) => ({
    id: game.nextId++,
    kind,
    hp: specs[kind] ? specs[kind].hp : 1,
    position: 0,
  }));
  const started = run<'start_wave'>('start_wave', { state: game.state, new_enemies: newEnemies });
  if (!started.ok) throw new Error('start_wave failed');
  game.state = started.value;
  game.wave = nextWave;
  showMessage(`Wave ${nextWave}: ${composition.length} enemies`);
}

function tick() {
  const started = run<'tick'>('tick', { state: game.state });
  if (!started.ok) throw new Error('tick failed');
  game.state = started.value;
  game.selectedTower = null;
  checkEnd();
}

function checkEnd() {
  if (game.state.lives <= 0 && !game.over) {
    game.over = true;
    showOverlay('Defeat — the tower fell');
  } else if (game.wave >= MAX_WAVES && game.state.enemies.length === 0) {
    game.over = true;
    showOverlay('Victory — all waves cleared');
  }
}

function showOverlay(text: string) {
  overlayText.textContent = text;
  overlay.classList.remove('hidden');
}

function hideOverlay() { overlay.classList.add('hidden'); }

function showMessage(text: string) { messageEl.textContent = text; }

function placeTowerAt(col: number, row: number) {
  if (game.over || game.paused) return;
  const result = run<'place_tower'>('place_tower', {
    state: game.state,
    cell: { col, row },
    kind: game.selected,
  });
  if (!result.ok) { showMessage(`Could not place ${game.selected} — check the board`); return; }
  if (result.output === 'refused') { showMessage(`Not enough gold for a ${game.selected} tower`); return; }
  game.state = result.value;
  game.selectedTower = { col, row };
  showMessage(`Placed a ${game.selected} tower`);
  render();
}

function sellSelected() {
  if (game.over || game.paused || !game.selectedTower) return;
  const result = run<'sell_tower'>('sell_tower', {
    state: game.state,
    cell: { col: game.selectedTower.col, row: game.selectedTower.row },
  });
  if (!result.ok) { showMessage('Could not sell'); return; }
  if (result.output === 'refused') { showMessage('No tower at that cell'); return; }
  game.state = result.value;
  game.selectedTower = null;
  showMessage('Tower sold — half the invested gold back');
  render();
}

function selectTowerKind(kind: TowerKind) {
  game.selected = kind;
  towerButtons.forEach((btn) => btn.classList.toggle('selected', btn.dataset.kind === kind));
}

function onCanvasClick(event: MouseEvent) {
  const rect = canvas.getBoundingClientRect();
  const cellSize = rect.width / COLS;
  const col = Math.floor((event.clientX - rect.left) / cellSize);
  const row = Math.floor((event.clientY - rect.top) / cellSize);
  if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return;
  const tower = game.state.towers.find((t) => t.cell.col === col && t.cell.row === row);
  if (tower) {
    game.selectedTower = { col, row };
    showMessage(`${tower.kind} tower, tier ${tower.tier} — press Sell to refund half`);
    render();
    return;
  }
  placeTowerAt(col, row);
}

function cellSize() {
  return canvas.width / COLS;
}

function pathCells(): Array<{ col: number; row: number }> { return [...game.state.path]; }

function isPath(col: number, row: number): boolean {
  return game.state.path.some((p) => p.col === col && p.row === row);
}

function enemyCellCell(enemy: typeof game.state.enemies[number]) {
  const cell = game.state.path[enemy.position];
  return cell ?? null;
}

function draw() {
  const size = cellSize();
  // board background
  ctx.fillStyle = '#18241a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  // grid
  ctx.strokeStyle = '#233029';
  ctx.lineWidth = 1;
  for (let col = 1; col < COLS; col++) {
    ctx.beginPath(); ctx.moveTo(col * size, 0); ctx.lineTo(col * size, canvas.height); ctx.stroke();
  }
  for (let row = 1; row < ROWS; row++) {
    ctx.beginPath(); ctx.moveTo(0, row * size); ctx.lineTo(canvas.width, row * size); ctx.stroke();
  }
  // path
  for (const cell of pathCells()) {
    ctx.fillStyle = '#4a3f2f';
    ctx.fillRect(cell.col * size + 1, cell.row * size + 1, size - 2, size - 2);
    ctx.fillStyle = '#5a4e38';
    ctx.fillRect(cell.col * size + size / 2 - 2, cell.row * size + 2, 4, 4);
  }
  // hovered tower range
  if (game.selectedTower) {
    const tower = game.state.towers.find((t) => t.cell.col === game.selectedTower!.col && t.cell.row === game.selectedTower!.row);
    const spec = tower ? game.state.tower_specs[tower.kind] : null;
    if (spec) {
      ctx.beginPath();
      ctx.arc((game.selectedTower.col + 0.5) * size, (game.selectedTower.row + 0.5) * size, spec.range * size, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(245, 197, 66, 0.10)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(245, 197, 66, 0.4)';
      ctx.stroke();
    }
  }
  // towers
  for (const tower of game.state.towers) {
    const x = (tower.cell.col + 0.5) * size;
    const y = (tower.cell.row + 0.5) * size;
    const color = TOWER_COLOR[tower.kind];
    ctx.fillStyle = '#11161d';
    ctx.beginPath(); ctx.arc(x, y, size * 0.34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, size * 0.24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0e1116';
    ctx.font = `bold ${Math.max(9, size * 0.22)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(tower.tier), x, y);
  }
  // enemies
  for (const enemy of game.state.enemies) {
    const cell = enemyCellCell(enemy);
    if (!cell) continue;
    const x = (cell.col + 0.5) * size;
    const y = (cell.row + 0.5) * size;
    const spec = game.state.enemy_specs[enemy.kind];
    const maxHp = spec ? spec.hp : 1;
    const ratio = Math.max(0, Math.min(1, enemy.hp / maxHp));
    ctx.fillStyle = '#c94f4f';
    ctx.beginPath(); ctx.arc(x, y, size * 0.26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7ec87e';
    ctx.beginPath(); ctx.arc(x, y, size * 0.26 * ratio, 0, Math.PI * 2); ctx.fill();
  }
  // selection
  if (game.selectedTower) {
    ctx.strokeStyle = '#f5c542';
    ctx.lineWidth = 2;
    ctx.strokeRect(game.selectedTower.col * size + 1, game.selectedTower.row * size + 1, size - 2, size - 2);
  }
}

function render() {
  draw();
  goldEl.textContent = String(game.state.gold);
  livesEl.textContent = String(game.state.lives);
  waveEl.textContent = String(game.wave);
  tickEl.textContent = String(game.state.tick_count);
  sellBtn.disabled = !game.selectedTower;
  waveBtn.disabled = game.over || game.wave >= MAX_WAVES;
  pauseBtn.textContent = game.paused ? 'Resume' : 'Pause';
  pauseBtn.classList.toggle('paused', game.paused);
}

function loop() {
  if (!game.paused && !game.over && game.state.enemies.length > 0) {
    tick();
  }
  render();
}

let timer: number | undefined;

function startGame() {
  game = freshGame();
  hideOverlay();
  render();
  window.clearInterval(timer);
  timer = window.setInterval(loop, TICK_MS);
}

function newGame() {
  startGame();
  showMessage('New game');
}

towerButtons.forEach((btn) =>
  btn.addEventListener('click', () => {
    selectTowerKind(btn.dataset.kind as TowerKind);
    render();
  }),
);

canvas.addEventListener('click', onCanvasClick);

sellBtn.addEventListener('click', sellSelected);

waveBtn.addEventListener('click', () => {
  if (game.over) return;
  startWave();
  render();
});

pauseBtn.addEventListener('click', () => {
  game.paused = !game.paused;
  render();
});

newBtn.addEventListener('click', newGame);
againBtn.addEventListener('click', newGame);

startGame();
