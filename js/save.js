// Partida guardada (para «Continuar»). Se guarda al pausar, al salir al menú, al ocultar la página y tras cada
// ficha o palabra. Se borra al terminar la partida o al empezar una nueva.
import { S } from './state.js';
import { MODES } from './config.js';
import { LANGS } from './langs.js';
import * as store from './storage.js';

const KEY = 'save';
const VERSION = 1;

export function saveGame() {
  if (S.state !== 'playing' && S.state !== 'paused') return;
  if (S.busy) return;                       // a mitad de una animación: se guarda al terminarla
  const data = {
    v: VERSION, mode: S.mode, lang: S.lang,
    grid: S.grid, piece: S.piece, nextP: S.nextP,
    score: S.score, level: S.level, words: S.words, longest: S.longest,
    lives: S.lives, shield: S.shield, profanity: S.profanity,
    run: S.run, maxLives: S.maxLives, hold: S.hold, canHold: S.canHold, freeze: S.freeze, speed: S.speed,
    at: Date.now(),
  };
  store.save(KEY, JSON.stringify(data));
}

export function loadSave() {
  try {
    const d = JSON.parse(store.load(KEY, 'null'));
    if (!d || d.v !== VERSION || !MODES[d.mode] || !LANGS[d.lang] || !Array.isArray(d.grid)) return null;
    return d;
  } catch (e) { return null; }
}

export const hasSave = () => !!loadSave();
export function clearSave() { store.remove(KEY); }
