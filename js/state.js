// Estado compartido del juego. Los demás módulos leen y modifican este objeto (S).
// Importante: S.grid se reemplaza a veces, así que siempre se lee como S.grid[...] y nunca se guarda una copia.
import { COLS, ROWS, MAX_LIVES, START_SPEED, DEFAULT_MODE, MODES } from './config.js';
import * as store from './storage.js';
import { LANGS, DEFAULT_LANG } from './langs.js';

export const emptyGrid = () => Array.from({ length: ROWS }, () => Array(COLS).fill(null));

export const S = {
  mode: DEFAULT_MODE,           // easy | medium | hard
  lang: DEFAULT_LANG,           // idioma de las palabras: es | en | fr | pt
  state: 'menu',                // menu | playing | paused | over
  grid: emptyGrid(),            // grid[fila][columna] = { ch } | null  (fila 0 = arriba)
  piece: null, nextP: null,
  score: 0, level: 1, words: 0, longest: '', best: 0, lives: MAX_LIVES,
  shield: 0,                    // escudos (cubo azul): absorben la próxima vida perdida
  freeze: 0,                    // fichas que se colocan sin gravedad (cubo verde)
  profanity: 0,                 // groserías usadas en esta partida
  maxLives: MAX_LIVES,          // vidas máximas de la partida (algunos perks las suben)
  run: null,                    // estado de la partida para los perks (js/perks/engine.js)
  hold: null, canHold: true,    // ficha guardada con «Bolsillo Táctico»
  lastRun: null,                // resumen de la última partida terminada (monedas ganadas)
  gravAcc: 0, speed: START_SPEED, lastTs: 0,
  busy: null,                   // animación en curso: { kind: 'clear' | 'bad', ... }
  selCol: null,                 // columna elegida para intercambiar / rotar (fila de abajo)
  sw: null,                     // gesto activo sobre el tablero
  parts: [], fx: [],            // partículas y textos flotantes
  bar: { text: '', cls: '', until: 0 },
};

// Récord por modo e idioma. Inglés conserva las claves de antes para no perder récords guardados.
export const bestKey = (mode = S.mode, lang = S.lang) => MODES[mode].bestKey + (lang === 'en' ? '' : '.' + lang);
export function loadBest() { S.best = parseInt(store.load(bestKey(), '0'), 10) || 0; }
export function saveBest() { store.save(bestKey(), S.best); }
export function loadMode() {
  const m = store.load('mode2');
  if (MODES[m]) S.mode = m;
}
export function saveMode() { store.save('mode2', S.mode); }
export function loadLang() { const l = store.load('lang'); if (LANGS[l]) S.lang = l; }
export function saveLang() { store.save('lang', S.lang); }
