// Reglas del juego: fichas, palabras, puntos, vidas, perks, monedas y estados. No toca el DOM ni el canvas:
// avisa a la interfaz con eventos (hud, lives, bar, screen, next, fx).
import {
  COLS, ROWS, MIN_WORD, MAX_BREAK, LIFE_MIN_WORD, PENALTY_PER_LETTER,
  START_SPEED, MIN_SPEED, SPEED_FACTOR, WORDS_PER_LEVEL, MODES, VOWELS,
  RED_MULT, COMBO_MULT, SHIELD_MIN_WORD, MAX_SHIELD, PROFANITY_PENALTY, PROFANITY_LIMIT,
} from './config.js';
import { S, emptyGrid, loadBest, saveBest, saveMode } from './state.js';
import { LANGS } from './langs.js';
import { saveGame, loadSave, clearSave } from './save.js';
import { emit } from './events.js';
import { isWord, isWord2, isProfane } from './dictionary.js';
import { wchoice } from './letters.js';
import { makePiece, collides, tryRotate } from './pieces.js';
import { colStack, settle, removeRows, removeCells, swapBottom, rotateColumn as rotateStack } from './board.js';
import { rangeCols, swipeCells, swipeReadings, wordOf, hasGap } from './selection.js';
import { burst, floatText } from './effects.js';
import { now, buzz, REDUCE } from './util.js';
import { newRun, hook, rule, isGod } from './perks/engine.js';
import { addCoins, coinsFromScore, fmt } from './economy.js';
import { profile } from './profile.js';

export const rowsFor = (len) => Math.min(MAX_BREAK, Math.floor(len / 2));
export const pointsFor = (len) => len * len * 10;
export const penaltyFor = (len) => len * PENALTY_PER_LETTER;
const VOW = 'aeiou';

export function setBar(text, cls, ttl) {
  S.bar = { text, cls, until: ttl ? now() + ttl : 0 };
  emit('bar');
}
const hud = () => emit('hud');
const sfx = (name, arg) => emit('sfx', name, arg);
const shake = (power) => emit('shake', power);

// Monedas ganadas durante la partida (perks): se suman al perfil al terminar.
function earnCoins(n, x, y) {
  n = Math.floor(n);
  if (n <= 0 || !S.run || S.run.god) return;
  S.run.coinsEarned += n;
  floatText('+' + n + ' 🪙', x, y, 'gold');
  sfx('coin');
}

/* ───────── Ficha activa ───────── */
export function spawn() {
  S.piece = S.nextP || makePiece(); S.nextP = makePiece();
  S.piece.px = 5; S.piece.py = 0; S.canHold = true;
  emit('next');
  if (collides(S.piece, S.piece.cells, 0, 0)) { gameOver('full'); return false; }
  if (S.piece.allV) setBar('¡Ficha de vocales!', 'ok', 1800);
  return true;
}
const canAct = () => S.piece && S.state === 'playing' && !S.busy;

export function move(dx) {
  if (canAct() && !collides(S.piece, S.piece.cells, dx, 0)) { S.piece.px += dx; sfx('move'); }
}
// Gira la ficha 90° y las letras cambian de lugar dentro de ella.
export function rotate() {
  if (!canAct()) return;
  if (tryRotate(S.piece)) sfx('rotate');
}
export function stepDown() {
  if (!canAct()) return;
  if (!collides(S.piece, S.piece.cells, 0, 1)) S.piece.py++; else lockPiece({ hardDrop: false, droppedRows: 0 });
}
export function hardDrop() {
  if (!canAct()) return;
  let n = 0;
  while (!collides(S.piece, S.piece.cells, 0, 1)) { S.piece.py++; n++; }
  shake(n >= 4 ? 2 : 1);
  lockPiece({ hardDrop: true, droppedRows: n });
}

// «Bolsillo Táctico»: guarda la ficha actual (o la cambia por la guardada). Una vez por ficha.
export function holdPiece() {
  if (!canAct() || !rule('hold').length || !S.canHold) return false;
  const cur = S.piece;
  cur.px = 5; cur.py = 0;
  if (S.hold) { S.piece = S.hold; S.piece.px = 5; S.piece.py = 0; S.hold = cur; emit('next'); }
  else { S.hold = cur; S.piece = null; spawn(); }
  S.canHold = false;
  emit('hold'); sfx('hold');
  if (S.piece && collides(S.piece, S.piece.cells, 0, 0)) gameOver('full');
  return true;
}

function lockPiece(info) {
  const p = S.piece;
  const fresh = [];
  for (const c of p.cells) {
    const cell = { ch: c.ch };
    if (c.fx) cell.fx = c.fx;
    if (c.gold) cell.gold = true;
    S.grid[p.py + c.y][p.px + c.x] = cell; fresh.push(cell);
  }
  if (S.freeze > 0) S.freeze--;            // la ficha «sin tiempo» ya se colocó
  settle();
  S.gravAcc = 0; buzz(8); sfx(info.hardDrop ? 'drop' : 'lock');
  S.piece = null;

  // Perks al fijar: Golpe Seco (puntos por CAER) y Demolición en Caída (letra sobre letra igual).
  let bonus = 0;
  const l = hook('onPieceLock', { ...info, demolish: false, add: (n) => { bonus += n; } });
  if (l.demolish) {
    const gone = [];
    for (let r = 0; r < ROWS - 1; r++) for (let c = 0; c < COLS; c++) {
      const g = S.grid[r][c], below = S.grid[r + 1][c];
      if (g && fresh.includes(g) && below && !fresh.includes(below) && below.ch === g.ch) { gone.push({ r, c }, { r: r + 1, c }); bonus += 50; }
    }
    if (gone.length) { for (const x of gone) burst(x.c + 0.5, x.r + 0.5, 'gold', 4); removeCells(gone); sfx('pop'); }
  }
  if (bonus) { S.score += bonus; floatText('+' + bonus, p.px + 0.5, p.py, 'gold'); hud(); }
  spawn();
  saveGame();
}

// Toque en el tablero (en celdas, con decimales) → acción sobre la ficha, relativa a ella.
// El tablero se divide en tres franjas verticales según las columnas que ocupa la ficha:
//   a su izquierda / derecha (a cualquier altura) → mover un lugar
//   en sus columnas: sobre la ficha o encima de ella → girar · debajo → bajar una fila
export function tapAt(tx, ty) {
  const p = S.piece;
  if (!canAct()) return;
  let minx = 99, maxx = -99, miny = 99, maxy = -99;
  for (const c of p.cells) {
    minx = Math.min(minx, p.px + c.x); maxx = Math.max(maxx, p.px + c.x);
    miny = Math.min(miny, p.py + c.y); maxy = Math.max(maxy, p.py + c.y);
  }
  maxx += 1; maxy += 1;
  if (tx < minx) { move(-1); return; }
  if (tx > maxx) { move(1); return; }
  if (ty > maxy) stepDown(); else rotate();
}

/* ───────── Fila de abajo: tocar, intercambiar ───────── */
export function tapCol(c) {
  const bottom = S.grid[ROWS - 1][c];
  if (!bottom) { S.selCol = null; return; }
  if (S.selCol === null || !S.grid[ROWS - 1][S.selCol]) S.selCol = c;
  else if (S.selCol === c) rotateColumn(c);
  else if (Math.abs(S.selCol - c) === 1) { swapBottom(S.selCol, c); S.selCol = c; sfx('swap'); }
  else S.selCol = c;
}
function rotateColumn(c) {
  if (colStack(c).length < 2) { setBar('Esa columna tiene una sola letra', 'hint', 1300); return; }
  rotateStack(c);
  burst(c + 0.5, ROWS - 0.5, 'gold', 6); sfx('swap');
}

/* ───────── Palabras ───────── */
export const minWord = () => Math.max(MIN_WORD, ...rule('minWord'));
export const allowTwo = () => rule('allow2').length > 0;

// Elige qué lectura cuenta: la primera que sea palabra válida; si ninguna, la que sea grosería; si no, la habitual.
export function pickReading(orders) {
  if (!orders || orders.length < 2) return orders ? orders[0] : [];
  if (orders[0].some((x) => !S.grid[x.r][x.c])) return orders[0];
  const two = (o) => o.length === 2 && allowTwo() && isWord2(wordOf(o));
  return orders.find((o) => (o.length >= minWord() && isWord(wordOf(o))) || two(o))
    || orders.find((o) => isProfane(wordOf(o))) || orders[0];
}

export function submitRange(a, b) { submitCells(rangeCols(a, b).map((c) => ({ r: ROWS - 1, c }))); }
// meta: { snake, turns } (lo aporta la entrada táctil; opcional)
export function submitCells(cells, meta = {}) {
  if (meta.orders) cells = pickReading(meta.orders);      // Fácil: la huella vale en cualquiera de los dos sentidos
  if (hasGap(cells)) { setBar('Hay un hueco: la palabra debe ser continua', 'bad', 1700); buzz(30); return; }
  const word = wordOf(cells), min = minWord();
  if (cells.length === 2 && allowTwo() && isWord2(word)) { startTwo(cells, word); return; }
  if (cells.length < min) { setBar('Mínimo ' + min + ' letras', 'hint', 1400); return; }
  if (isProfane(word)) startBad(cells, word, true);
  else if (isWord(word)) startClear(cells, word, meta); else startBad(cells, word);
}

// Efectos de los cubos de color que forman la palabra (sirve también para la vista previa).
export function wordEffects(cells, len) {
  const has = new Set(cells.map((x) => S.grid[x.r][x.c] && S.grid[x.r][x.c].fx).filter(Boolean));
  const combo = has.has('blue') && has.has('red') && has.has('green');
  return {
    combo,
    mult: combo ? COMBO_MULT : has.has('red') ? RED_MULT : 1,
    shield: has.has('blue') && len >= SHIELD_MIN_WORD,
    freeze: has.has('green'),
  };
}

const occupancy = () => { let n = 0; for (const r of S.grid) for (const c of r) if (c) n++; return n / (ROWS * COLS); };
function turnsOf(cells) {
  let t = 0;
  for (let i = 2; i < cells.length; i++) {
    const a = [cells[i - 1].r - cells[i - 2].r, cells[i - 1].c - cells[i - 2].c], b = [cells[i].r - cells[i - 1].r, cells[i].c - cells[i - 1].c];
    if (a[0] !== b[0] || a[1] !== b[1]) t++;
  }
  return t;
}

// Puntos, monedas y curación de una palabra válida, con todos los perks aplicados (onWordValid).
export function scoreWord(cells, word, meta = {}) {
  const e = wordEffects(cells, word.length);
  const v = [...word].filter((c) => VOW.includes(c)).length;
  const w = {
    word, len: word.length, cells, tiles: cells.map((x) => S.grid[x.r][x.c]),
    vowels: v, consonants: word.length - v, turns: meta.turns != null ? meta.turns : turnsOf(cells),
    isSnake: !!meta.snake, occupancy: occupancy(), wordsAfter: S.words + 1,
    base: pointsFor(word.length), factors: [], multAdd: 0, add: 0,
    coins: 0, coinMult: 1, coinsPerPoint: 0, healMin: LIFE_MIN_WORD, healExtra: 0,
    rowsExtra: 0, bottomRowCleared: false, color: e,
  };
  hook('onWordValid', w);
  let mult = (1 + w.multAdd) * e.mult;
  for (const f of w.factors) mult *= f;
  w.mult = mult;
  w.pts = Math.round(w.base * mult) + w.add;
  return w;
}

function startClear(cells, word, meta) {
  const w = scoreWord(cells, word, meta), e = w.color;
  // Combo de los tres colores: estallan todas las filas.
  // Fácil y Medio: se destruyen todas las filas que toca la palabra. Difícil: letras ÷ 2 filas desde abajo.
  let rows;
  if (e.combo) rows = Array.from({ length: ROWS }, (_, i) => i);
  else if (MODES[S.mode].rows === 'touched') rows = [...new Set(cells.map((x) => x.r))].sort((a, b) => a - b);
  else { const k = rowsFor(word.length); rows = Array.from({ length: k }, (_, i) => ROWS - k + i); }
  w.bottomRowCleared = rows.includes(ROWS - 1);
  hook('onRowClear', w);
  // «Eco Vocálico»: filas extra (debajo de las tocadas; si no hay, por encima).
  for (let i = 0; i < w.rowsExtra && rows.length < ROWS; i++) {
    const lo = Math.max(...rows), hi = Math.min(...rows);
    rows.push(lo < ROWS - 1 ? lo + 1 : hi - 1);
  }
  rows = [...new Set(rows)].sort((a, b) => a - b);
  w.bottomRowCleared = rows.includes(ROWS - 1);
  const coins = Math.floor((w.coins + w.pts * w.coinsPerPoint) * w.coinMult);
  const n = rows.length, pts = w.pts, t = now();
  const heal = (word.length >= w.healMin ? 1 : 0) + w.healExtra;
  const gain = Math.min(heal, Math.max(0, S.maxLives - S.lives));
  const shieldGain = e.shield && S.shield < MAX_SHIELD;
  const dur = REDUCE ? 200 : e.combo ? 900 : 520;
  S.busy = { kind: 'clear', t0: t, dur, until: t + dur, rows, rowSet: new Set(rows), cells, word, pts, gain, coins, shieldGain, freeze: e.freeze, combo: e.combo, mult: w.mult };
  S.selCol = null;
  const parts = [word.toUpperCase(), '+' + pts];
  if (e.combo) parts.push('¡COMBO ×' + COMBO_MULT + '!', 'todas las filas');
  else { if (Math.abs(w.mult - 1) > 0.001) parts.push('×' + (Math.round(w.mult * 100) / 100).toLocaleString('es')); parts.push(n + (n > 1 ? ' filas' : ' fila')); }
  if (gain) parts.push('+' + gain + (gain > 1 ? ' vidas' : ' vida'));
  if (coins > 0 && !S.run.god) parts.push('+' + coins + ' 🪙');
  if (shieldGain) parts.push('+escudo');
  if (e.freeze) parts.push('tiempo parado');
  setBar(parts.join(' · '), 'ok', e.combo ? 3200 : 2400);
  for (const r of rows) for (let c = 0; c < COLS; c++) {
    const g = S.grid[r][c];
    if (g) burst(c + 0.5, r + 0.5, g.fx ? 'fx-' + g.fx + '-bot' : VOWELS.includes(g.ch) ? 'vowel' : 'tile', REDUCE ? 0 : e.combo ? 4 : 2);
  }
  sfx(e.combo ? 'combo' : 'word', word.length);
  if (e.combo) shake(3); else if (n >= 3) shake(2);
  buzz(e.combo ? [40, 30, 40, 30, 120] : [20, 30, 20]);
}

// «Minimalista»: palabra de 2 letras. No rompe filas: quita esas 2 fichas y da puntos.
function startTwo(cells, word) {
  const w = scoreWord(cells, word, {});
  const coins = Math.floor((w.coins + w.pts * w.coinsPerPoint) * w.coinMult);
  const t = now(), dur = REDUCE ? 200 : 380;
  S.busy = { kind: 'two', t0: t, dur, until: t + dur, rows: [], rowSet: new Set(), cells, keys: new Set(cells.map((x) => x.r * COLS + x.c)), word, pts: w.pts, gain: 0, coins, mult: w.mult };
  S.selCol = null;
  setBar(word.toUpperCase() + ' · +' + w.pts + ' · Minimalista', 'ok', 1800);
  sfx('word', 2);
}

// La palabra se tapa en pantalla: primera letra y asteriscos.
const censor = (w) => w[0].toUpperCase() + '*'.repeat(w.length - 1);

function startBad(cells, word, profane) {
  const t = now(), god = isGod();
  // Grosería: −10.000 (puede dejar el marcador en negativo). Palabra inexistente: −20 por letra, sin bajar de 0.
  // Modo Dios: nada penaliza.
  const lost = god ? 0 : profane ? PROFANITY_PENALTY : Math.min(S.score, penaltyFor(word.length));
  const f = hook('onWordFailed', { word, len: word.length, profane: !!profane, loseLife: !god });
  const shielded = f.loseLife && S.shield > 0;
  S.score -= lost;
  if (f.loseLife) { if (shielded) S.shield--; else S.lives = Math.max(0, S.lives - 1); }
  if (profane && !god) S.profanity++;
  const dur = REDUCE ? 200 : profane ? 650 : 420;
  S.busy = { kind: 'bad', t0: t, dur, until: t + dur, cells, keys: new Set(cells.map((x) => x.r * COLS + x.c)), word, lost, profane };
  S.selCol = null;
  const lifeTxt = god ? 'Modo Dios' : !f.loseLife ? 'te salvó Piel Gruesa' : shielded ? 'el escudo te salvó' : '−1 vida';
  if (profane) {
    setBar(god ? '«' + censor(word) + '» es una grosería · Modo Dios: sin castigo'
      : S.profanity >= PROFANITY_LIMIT
        ? '«' + censor(word) + '» · ' + S.profanity + 'ª grosería: pierdes la partida'
        : '«' + censor(word) + '» es una grosería · −' + fmt(PROFANITY_PENALTY) + ' pts · aviso ' + S.profanity + ' de ' + (PROFANITY_LIMIT - 1), 'bad', 3200);
  } else setBar('"' + word.toUpperCase() + '" no existe · ' + (lost ? '−' + lost + ' pts · ' : '') + lifeTxt, 'bad', 2600);
  if (lost) {
    const mx = cells.reduce((a, x) => a + x.c, 0) / cells.length + 0.5, my = cells.reduce((a, x) => a + x.r, 0) / cells.length + 0.5;
    floatText('−' + fmt(lost), mx, my, 'alert');
  }
  hud(); emit('lives', -1, f.loseLife && !shielded);
  sfx(profane ? 'profane' : 'bad'); if (profane) shake(2);
  buzz([60, 40, 60]);
}

export function finishBusy() {
  const b = S.busy; S.busy = null;
  if (!b) return;
  if (b.kind === 'clear' || b.kind === 'two') {
    if (b.kind === 'clear') removeRows(b.rows); else removeCells(b.cells);
    S.score += b.pts; S.words++;
    if (b.word.length > S.longest.length) S.longest = b.word;
    if (S.run) S.run.prevWord = b.word;
    const lv = 1 + Math.floor(S.words / WORDS_PER_LEVEL);
    if (lv > S.level) { S.level = lv; setBar(S.bar.text + ' · ¡Nivel ' + S.level + '!', 'ok', 2400); sfx('level'); }
    S.speed = Math.max(MIN_SPEED, START_SPEED * Math.pow(SPEED_FACTOR, S.level - 1));
    const fy = b.combo ? ROWS / 2 : b.rows.length ? b.rows[0] : b.cells[0].r;
    floatText(b.combo ? '×' + COMBO_MULT + '  +' + b.pts : '+' + b.pts, COLS / 2, fy, b.combo ? 'fx-green-top' : 'gold');
    if (b.coins) earnCoins(b.coins, COLS / 2, fy + 1.2);
    if (b.gain) {
      const before = S.lives; S.lives = Math.min(S.maxLives, S.lives + b.gain);
      if (S.lives > before) { emit('lives', S.lives - 1, false); floatText('+' + (S.lives - before) + ' VIDA', COLS / 2, fy - 1.2, 'alert'); sfx('life'); }
    }
    if (b.shieldGain && S.shield < MAX_SHIELD) { S.shield++; emit('lives', -1, false, true); }
    if (b.freeze) { S.freeze++; S.gravAcc = 0; }
    hud();
  } else {
    removeCells(b.cells);
    if (b.profane && S.profanity >= PROFANITY_LIMIT) { S.score = 0; gameOver('profanity'); }
    else if (S.lives <= 0) gameOver('lives');
  }
  saveGame();
}

/* ───────── Estados ───────── */
export function togglePause() {
  if (S.state === 'playing') { S.state = 'paused'; S.sw = null; saveGame(); emit('screen', 'pause'); }
  else if (S.state === 'paused') { S.state = 'playing'; emit('screen', 'hide'); S.lastTs = 0; }
}

// Fin de partida. Antes se consulta a los perks (Segundo Aliento) y al Modo Dios.
export function gameOver(reason) {
  // Modo Dios: nunca se pierde. Si la plataforma se llena, se vacía y se sigue.
  if (isGod() && reason !== 'quit') {
    S.grid = emptyGrid(); S.lives = Math.max(S.lives, 1); S.busy = null;
    setBar('Modo Dios: la plataforma se vacía y sigues', 'ok', 2200); shake(2); sfx('combo');
    if (!S.piece) spawn();
    emit('lives'); hud(); return;
  }
  const g = hook('onGameOver', { reason, rescue: false });
  if (g.rescue) {
    removeRows(Array.from({ length: 4 }, (_, i) => ROWS - 4 + i));
    S.lives = Math.min(S.maxLives, 2); S.busy = null; S.state = 'playing';
    setBar('¡Segundo Aliento! 4 filas menos y 2 vidas', 'ok', 2600); shake(3); sfx('life');
    if (!S.piece || collides(S.piece, S.piece.cells, 0, 0)) { S.piece = null; spawn(); }
    emit('lives'); hud(); saveGame(); return;
  }
  S.state = 'over'; S.piece = null; S.sw = null; S.busy = null;
  clearSave();
  // Monedas: 1 por cada 100 puntos + las de los perks (onRunEnd incluido). Perder por groserías no da monedas.
  const run = S.run || { coinsEarned: 0, perks: [] };
  let fromScore = 0, fromPerks = 0;
  if (reason !== 'profanity') {
    const e = hook('onRunEnd', { coins: 0 });
    fromScore = coinsFromScore(S.score); fromPerks = run.coinsEarned + e.coins;
  }
  const total = run.god ? 0 : addCoins(fromScore + fromPerks);
  S.lastRun = { reason, god: !!run.god, fromScore: run.god ? 0 : fromScore, fromPerks: run.god ? 0 : fromPerks, total, balance: profile.totalCoins };
  if (!run.god && S.score > S.best) { S.best = S.score; saveBest(); }
  hud(); emit('screen', 'over', reason); sfx('over'); buzz([80, 50, 80, 50, 160]);
}

// Vuelve al menú de inicio. Una partida a medias queda guardada para «Continuar».
export function toMenu() {
  if (S.busy) finishBusy();
  saveGame();
  S.sw = null; S.busy = null; S.piece = null; S.nextP = null; S.selCol = null; S.parts = []; S.fx = []; S.hold = null;
  S.state = 'menu';
  decorBoard(); emit('next'); emit('hold'); setBar('', 'idle'); emit('screen', 'home');
}

export function newGame(m) {
  if (MODES[m]) S.mode = m;
  clearSave(); saveMode(); loadBest();
  S.run = newRun();
  hook('onRunStart', S.run);
  S.maxLives = S.run.maxLives;
  S.grid = emptyGrid(); S.score = 0; S.level = 1; S.words = 0; S.longest = ''; S.lives = S.maxLives; S.shield = 0; S.freeze = 0; S.profanity = 0;
  S.busy = null; S.sw = null; S.selCol = null; S.parts = []; S.fx = []; S.hold = null; S.canHold = true; S.lastRun = null;
  S.speed = START_SPEED; S.gravAcc = 0; S.piece = null; S.nextP = null;
  S.state = 'playing'; hud(); emit('lives'); emit('hold'); emit('perks'); setBar('', 'idle'); emit('screen', 'hide');
  spawn();
  if (S.run.god) setBar('Modo Dios activo · sin récord ni monedas', 'ok', 2600);
}

// Retoma la partida guardada (el diccionario de su idioma ya debe estar cargado).
export function continueGame() {
  const d = loadSave();
  if (!d) return false;
  S.mode = d.mode; S.lang = d.lang; loadBest();
  S.grid = d.grid; S.piece = d.piece; S.nextP = d.nextP;
  S.score = d.score; S.level = d.level; S.words = d.words; S.longest = d.longest || '';
  S.run = d.run || newRun(); S.maxLives = d.maxLives || S.run.maxLives;
  S.lives = d.lives; S.shield = d.shield || 0; S.profanity = d.profanity || 0; S.freeze = d.freeze || 0; S.speed = d.speed || START_SPEED;
  S.hold = d.hold || null; S.canHold = d.canHold !== false;
  S.busy = null; S.sw = null; S.selCol = null; S.parts = []; S.fx = []; S.gravAcc = 0; S.lastTs = 0; S.lastRun = null;
  if (!S.nextP) S.nextP = makePiece();
  S.state = 'playing'; hud(); emit('lives'); emit('next'); emit('hold'); emit('perks'); setBar('', 'idle'); emit('screen', 'hide');
  if (!S.piece) spawn();
  return true;
}

// Tablero de adorno para el fondo del menú.
export function decorBoard() {
  S.grid = emptyGrid();
  const heights = [3, 2, 4, 1, 3, 2, 1, 3, 4, 2, 3, 2];
  for (let c = 0; c < COLS; c++) for (let h = 0; h < heights[c]; h++) {
    const v = Math.random() < 0.34;
    S.grid[ROWS - 1 - h][c] = { ch: wchoice(v ? LANGS[S.lang].vow : LANGS[S.lang].con) };
  }
}

// Un paso del bucle principal (gravedad y animaciones en curso). Los perks cambian la velocidad (run.fall).
export function tick(dt, ts) {
  if (S.state !== 'playing') return;
  if (S.busy) { if (ts >= S.busy.until) finishBusy(); return; }
  if (S.freeze > 0) return;               // tiempo parado: la ficha no baja sola
  S.gravAcc += dt * 1000;
  const interval = S.speed / ((S.run && S.run.fall) || 1);
  if (S.gravAcc >= interval) { S.gravAcc = 0; stepDown(); }
}

export { swipeCells, swipeReadings };
