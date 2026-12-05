// Plataforma: las letras se apilan por columna (gravedad por columna).
// Una «altura» h = 0 es la fila de abajo; la fila en pantalla es ROWS - 1 - h.
import { COLS, ROWS } from './config.js';
import { S } from './state.js';

// Letras de una columna, de abajo hacia arriba.
export function colStack(c) {
  const s = [];
  for (let r = ROWS - 1; r >= 0; r--) if (S.grid[r][c]) s.push(S.grid[r][c]);
  return s;
}
export function setColStack(c, s) {
  for (let r = 0; r < ROWS; r++) S.grid[ROWS - 1 - r][c] = s[r] || null;
}
export function settle() {
  for (let c = 0; c < COLS; c++) setColStack(c, colStack(c));
}

// Quita las filas indicadas (índices de fila en pantalla) en todas las columnas; lo de arriba cae.
export function removeRows(rows) {
  const hs = new Set(rows.map((r) => ROWS - 1 - r));
  for (let c = 0; c < COLS; c++) setColStack(c, colStack(c).filter((_, h) => !hs.has(h)));
}

// Quita solo las celdas indicadas ({ r, c }); lo de arriba cae.
export function removeCells(cells) {
  const by = {};
  for (const x of cells) (by[x.c] || (by[x.c] = new Set())).add(ROWS - 1 - x.r);
  for (const c in by) setColStack(+c, colStack(+c).filter((_, h) => !by[c].has(h)));
}

export function swapBottom(a, b) {
  const t = S.grid[ROWS - 1][a];
  S.grid[ROWS - 1][a] = S.grid[ROWS - 1][b];
  S.grid[ROWS - 1][b] = t;
}

// Sube la siguiente letra de la columna a la fila de abajo (la de abajo pasa a la cima).
export function rotateColumn(c) {
  const s = colStack(c);
  s.push(s.shift());
  setColStack(c, s);
}

export function maxHeight() {
  let m = 0;
  for (let c = 0; c < COLS; c++) m = Math.max(m, colStack(c).length);
  return m;
}
