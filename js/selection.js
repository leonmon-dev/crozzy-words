// Celdas elegidas con el dedo y la palabra que forman.
import { S } from './state.js';

export function rangeCols(a, b) {
  const out = [];
  for (let c = Math.min(a, b); c <= Math.max(a, b); c++) out.push(c);
  return out;
}

// Devuelve las celdas en orden de lectura:
//  · trazo en serpiente (s.path): recto horizontal → izquierda a derecha; recto vertical → arriba
//    a abajo; con giros → en el orden en que se trazó.
//  · línea recta (s.axis): horizontal de izquierda a derecha; vertical de arriba abajo.
export function swipeCells(s) {
  if (s.path) {
    const P = s.path;
    if (P.every((x) => x.r === P[0].r)) return P.slice().sort((a, b) => a.c - b.c);
    if (P.every((x) => x.c === P[0].c)) return P.slice().sort((a, b) => a.r - b.r);
    return P.slice();
  }
  const out = [];
  if (s.axis === 'd') {                       // diagonal («Salto de Caballo»): se lee de izquierda a derecha
    const k = Math.abs(s.c1 - s.c0);
    for (let i = 0; i <= k; i++) out.push({ r: s.r0 + i * s.sr, c: s.c0 + i * s.sc });
    return out.sort((a, b) => a.c - b.c);
  }
  if (s.axis === 'v') {
    for (let r = Math.min(s.r0, s.r1); r <= Math.max(s.r0, s.r1); r++) out.push({ r, c: s.c0 });
  } else {
    for (let c = Math.min(s.c0, s.c1); c <= Math.max(s.c0, s.c1); c++) out.push({ r: s.r0, c });
  }
  return out;
}

// Fácil (serpiente): una misma huella puede leerse en los dos sentidos. Devuelve las lecturas posibles,
// primero la habitual (izquierda→derecha / arriba→abajo en rectas, orden del trazo con giros) y luego la inversa.
export function swipeReadings(s) {
  const main = swipeCells(s);
  if (!s.path || main.length < 2) return [main];
  return [main, main.slice().reverse()];
}

export const wordOf = (cells) => cells.map((x) => S.grid[x.r][x.c].ch).join('');
export const hasGap = (cells) => cells.some((x) => !S.grid[x.r][x.c]);
