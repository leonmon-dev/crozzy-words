// Entrada sobre el tablero (puntero: dedo o ratón).
//  · Deslizar sobre letras forma una palabra (el modo decide cómo: serpiente, recta o fila de abajo).
//  · Tocar sin deslizar:  fila de abajo → intercambiar / rotar columna;  en cualquier otro sitio → mover la ficha.
import { COLS, ROWS } from '../config.js';
import { S } from '../state.js';
import { G } from '../render.js';
import { colStack } from '../board.js';
import { swipeCells, swipeReadings } from '../selection.js';
import { emit } from '../events.js';
import { tapCol, submitCells, tapAt } from '../game.js';
import { hook } from '../perks/engine.js';

let cv;
let tap = null;   // toque pendiente sobre una celda sin letra (candidato a mover la ficha)

const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
const colAt = (x) => Math.max(0, Math.min(COLS - 1, Math.floor(x / G.cell)));
const rowAt = (y) => Math.max(0, Math.min(ROWS - 1, Math.floor(y / G.cell)));
const TAP_SLOP = 0.5;      // en celdas: más que esto ya es un deslizamiento
const TAP_MAX_MS = 600;

// Fácil (serpiente): la trayectoria del dedo añade letras vecinas (arriba, abajo, izquierda, derecha).
// No se repiten celdas; volver a la penúltima quita la última; una diagonal pasa por una vecina común
// (con «Salto de Caballo», s.diag, la diagonal se une directamente).
function extendPath(s, r, c, hfirst) {
  const P = s.path, last = P[P.length - 1];
  if (r === last.r && c === last.c) return;
  if (!S.grid[r][c]) return;
  if (P.length > 1) { const q = P[P.length - 2]; if (q.r === r && q.c === c) { P.pop(); return; } }
  if (P.some((x) => x.r === r && x.c === c)) return;
  const dr = Math.abs(r - last.r), dc = Math.abs(c - last.c);
  if (dr + dc === 1) { P.push({ r, c }); return; }
  if (dr === 1 && dc === 1 && s.diag) { P.push({ r, c }); return; }
  if (dr === 1 && dc === 1) {
    // Esquina recortada: el dedo se salta la celda que seguía la dirección que traía (subía y gira → la de arriba).
    const A = { r: last.r, c }, B = { r, c: last.c };
    let opts = hfirst ? [A, B] : [B, A];
    if (P.length > 1) {
      const q = P[P.length - 2], vr = last.r - q.r, vc = last.c - q.c;
      const ahead = [A, B].find((m) => m.r === last.r + vr && m.c === last.c + vc);
      if (ahead) opts = [ahead, ahead === A ? B : A];
    }
    for (const m of opts) {
      if (S.grid[m.r][m.c] && !P.some((x) => x.r === m.r && x.c === m.c)) { P.push(m); P.push({ r, c }); return; }
    }
  }
}
function tracePath(s, x0, y0, x1, y1) {
  const cell = G.cell;
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (cell * 0.2))), hf = Math.abs(x1 - x0) >= Math.abs(y1 - y0);
  for (let i = 1; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n, r = rowAt(y), c = colAt(x);
    if (Math.hypot(x - (c + 0.5) * cell, y - (r + 0.5) * cell) <= cell * 0.42) extendPath(s, r, c, hf);
  }
}

function onDown(e) {
  if (S.state !== 'playing' || S.busy) return;
  const p = pos(e), c0 = colAt(p.x), cell = G.cell;
  let r0 = null;
  if (S.mode === 'hard') { if (p.y >= (ROWS - 1) * cell - cell * 0.5) r0 = ROWS - 1; }   // solo la fila de abajo
  else { const r = rowAt(p.y); if (S.grid[r][c0]) r0 = r; }                              // cualquier letra
  e.preventDefault();
  try { cv.setPointerCapture(e.pointerId); } catch (_) { /* sin captura */ }
  if (r0 === null) {                                // celda vacía: posible toque para mover la ficha
    S.selCol = null;
    tap = { pid: e.pointerId, x: p.x, y: p.y, t: performance.now(), ok: true };
    return;
  }
  const diag = hook('onTraceEvaluate', { diagonal: false }).diagonal;
  S.sw = S.mode === 'easy'
    ? { pid: e.pointerId, path: [{ r: r0, c: c0 }], lx: p.x, ly: p.y, x0: p.x, y0: p.y, r0, c0, moved: false, diag }
    : { pid: e.pointerId, sx: p.x, sy: p.y, x0: p.x, y0: p.y, r0, c0, r1: r0, c1: c0, axis: S.mode === 'hard' ? 'h' : null, moved: false, diag };
}

function onMove(e) {
  const cell = G.cell;
  if (tap && e.pointerId === tap.pid) {
    const p = pos(e);
    if (Math.hypot(p.x - tap.x, p.y - tap.y) > cell * TAP_SLOP) tap.ok = false;
    return;
  }
  const s = S.sw;
  if (!s || e.pointerId !== s.pid) return;
  const p = pos(e);
  if (s.path) {
    const before = s.path.length;
    tracePath(s, s.lx, s.ly, p.x, p.y); s.lx = p.x; s.ly = p.y;
    if (s.path.length > before) emit('sfx', 'trace', s.path.length);
    s.moved = s.path.length > 1;
    return;
  }
  if (!s.axis) {
    const dx = p.x - s.sx, dy = p.y - s.sy;
    if (Math.hypot(dx, dy) < cell * 0.4) return;
    const ratio = Math.abs(dy) / Math.max(1, Math.abs(dx));
    // Con «Salto de Caballo» un trazo cercano a 45° fija una diagonal.
    if (s.diag && ratio > 0.5 && ratio < 2) { s.axis = 'd'; s.sr = Math.sign(dy); s.sc = Math.sign(dx); }
    else s.axis = Math.abs(dx) >= Math.abs(dy) ? 'h' : 'v';
  }
  if (s.axis === 'd') {
    const dx = p.x - s.sx, dy = p.y - s.sy;
    let k = Math.max(0, Math.round(Math.max(dx * s.sc, dy * s.sr) / cell));
    while (k > 0 && (s.r0 + k * s.sr < 0 || s.r0 + k * s.sr >= ROWS || s.c0 + k * s.sc < 0 || s.c0 + k * s.sc >= COLS)) k--;
    s.r1 = s.r0 + k * s.sr; s.c1 = s.c0 + k * s.sc; s.moved = k > 0;
    return;
  }
  if (s.axis === 'h') s.c1 = colAt(p.x);
  else { const top = ROWS - colStack(s.c0).length; s.r1 = Math.max(Math.min(top, s.r0), rowAt(p.y)); }
  s.moved = s.axis === 'h' ? s.c1 !== s.c0 : s.r1 !== s.r0;
}

function onEnd(e, cancel) {
  if (tap && e.pointerId === tap.pid) {
    const t = tap; tap = null;
    if (!cancel && t.ok && performance.now() - t.t < TAP_MAX_MS) tapAt(t.x / G.cell, t.y / G.cell);
    return;
  }
  const s = S.sw;
  if (!s || e.pointerId !== s.pid) return;
  S.sw = null; S.bar.until = 0; emit('bar:reset');
  if (cancel || S.state !== 'playing' || S.busy) return;
  if (!s.moved) {
    if (s.r0 === ROWS - 1) tapCol(s.c0);                 // fila de abajo: intercambiar / rotar columna
    else { S.selCol = null; tapAt(s.x0 / G.cell, s.y0 / G.cell); }   // otra letra: cuenta como toque sobre el tablero
  } else submitCells(swipeCells(s), { snake: !!s.path, orders: swipeReadings(s) });
}

export function initBoardInput(canvas) {
  cv = canvas;
  cv.addEventListener('pointerdown', onDown);
  cv.addEventListener('pointermove', onMove);
  cv.addEventListener('pointerup', (e) => onEnd(e, false));
  cv.addEventListener('pointercancel', (e) => onEnd(e, true));
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
}
