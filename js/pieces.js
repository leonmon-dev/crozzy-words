// Fichas (piezas de cuatro cubos con una letra por cubo): creación, colisiones y giro.
import { COLS, ROWS, MODES, SPECIALS } from './config.js';
import { S } from './state.js';
import { genLetters, wchoice } from './letters.js';
import { hook } from './perks/engine.js';

export const SHAPES = {
  I: [[-1, 0], [0, 0], [1, 0], [2, 0]],
  O: [[0, 0], [1, 0], [0, 1], [1, 1]],
  T: [[-1, 0], [0, 0], [1, 0], [0, 1]],
  S: [[0, 0], [1, 0], [-1, 1], [0, 1]],
  Z: [[-1, 0], [0, 0], [0, 1], [1, 1]],
  J: [[-1, 0], [0, 0], [1, 0], [-1, 1]],
  L: [[-1, 0], [0, 0], [1, 0], [1, 1]],
};
export const KEYS = Object.keys(SHAPES);
const KICKS = [[0, 0], [-1, 0], [1, 0], [0, -1], [-2, 0], [2, 0], [-1, -1], [1, -1]];

// Color especial de un cubo: 'blue' | 'red' | 'green' | undefined (una sola tirada por cubo).
export function rollSpecial() {
  let r = Math.random();
  for (const k in SPECIALS) { if (r < SPECIALS[k].chance) return k; r -= SPECIALS[k].chance; }
  return undefined;
}

export function makePiece(key) {
  // Los perks pueden cambiar la generación (onPieceSpawn): vocales, forma más frecuente, cubos dorados.
  const gen = hook('onPieceSpawn', { vowelProb: null, minVowels: 1, shapeWeights: Object.fromEntries(KEYS.map((k) => [k, 1])), goldChance: 0 });
  const g = genLetters(MODES[S.mode].allVowelChance, S.lang, gen);
  key = key || wchoice(gen.shapeWeights);
  return {
    key, allV: g.allV, px: 5, py: 0,
    cells: SHAPES[key].map((c, i) => {
      const cell = { x: c[0], y: c[1], ch: g.letters[i] };
      const fx = rollSpecial(); if (fx) cell.fx = fx;
      if (gen.goldChance && Math.random() < gen.goldChance) cell.gold = true;
      return cell;
    }),
  };
}

export function collides(p, cells, dx, dy) {
  for (const c of cells) {
    const x = p.px + c.x + dx, y = p.py + c.y + dy;
    if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return true;
    if (S.grid[y][x]) return true;
  }
  return false;
}

export function ghostDy(p) {
  let d = 0;
  while (!collides(p, p.cells, 0, d + 1)) d++;
  return d;
}

// Al girar, las letras avanzan una posición dentro de la ficha: el orden cambia.
// En la O (que no cambia de forma) las letras recorren el anillo en sentido horario.
// Tras 4 giros todo vuelve al punto de partida.
export function cycleLetters(cells, key) {
  const ring = key === 'O' ? [0, 1, 3, 2] : [0, 1, 2, 3];
  const old = cells.map((c) => ({ ch: c.ch, fx: c.fx }));   // el color viaja con su letra
  const out = cells.map((c) => ({ ...c }));
  ring.forEach((idx, k) => {
    const src = old[ring[(k + ring.length - 1) % ring.length]];
    out[idx].ch = src.ch;
    if (src.fx) out[idx].fx = src.fx; else delete out[idx].fx;
  });
  return out;
}

// Gira la forma 90° (salvo la O) y cambia el orden de las letras. Devuelve true si pudo girar.
export function tryRotate(p) {
  const turned = p.key === 'O' ? p.cells : p.cells.map((c) => ({ ...c, x: -c.y, y: c.x }));
  const next = cycleLetters(turned, p.key);
  const kicks = p.key === 'O' ? [[0, 0]] : KICKS;
  for (const [kx, ky] of kicks) {
    if (!collides(p, next, kx, ky)) { p.cells = next; p.px += kx; p.py += ky; return true; }
  }
  return false;
}
