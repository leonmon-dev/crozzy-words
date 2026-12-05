// Temas y fuentes. Los estilos viven en css/themes/*.css y css/fonts.css (variables CSS);
// este módulo solo elige cuál se aplica y le pasa al canvas los mismos valores (tokens).
//
// Para añadir un tema:  1) css/themes/<nombre>.css con [data-theme="<nombre>"] { ...tokens... }
//                       2) <link> en index.html   3) una entrada en THEMES.
// Para añadir una fuente: lo mismo con css/fonts.css y FONTS.
import { emit } from './events.js';
import * as store from './storage.js';

export const THEMES = {
  noche: { label: 'Noche', color: '#0d1020' },     // color = barra del navegador (theme-color)
  claro: { label: 'Claro', color: '#eef1fb' },
};
export const FONTS = {
  redonda: { label: 'Redonda' },
  sistema: { label: 'Sistema' },
  serif:   { label: 'Serif' },
};
export const DEFAULT_THEME = 'noche';
export const DEFAULT_FONT = 'redonda';

export const current = { theme: DEFAULT_THEME, font: DEFAULT_FONT };

// Valores ya resueltos de las variables CSS que usa el canvas. Siempre en hexadecimal (#rrggbb).
const TOKENS = [
  'ink', 'board', 'line', 'text', 'muted', 'panel',
  'tile', 'tile-ink', 'vowel', 'vowel-ink', 'signal', 'alert', 'gold',
  'cv-board', 'cv-grid', 'cv-flash',
  'tile-c-top', 'tile-c-bot', 'tile-c-edge', 'tile-c-ink',
  'tile-v-top', 'tile-v-bot', 'tile-v-edge', 'tile-v-ink',
  'fx-blue-top', 'fx-blue-bot', 'fx-blue-edge', 'fx-blue-ink',
  'fx-red-top', 'fx-red-bot', 'fx-red-edge', 'fx-red-ink',
  'fx-green-top', 'fx-green-bot', 'fx-green-edge', 'fx-green-ink',
  'tile-font', 'tile-weight',
];
export const tok = {};

export function readTokens() {
  const cs = getComputedStyle(document.documentElement);
  for (const name of TOKENS) tok[name] = cs.getPropertyValue('--' + name).trim();
}

// '#rrggbb' o '#rgb' + opacidad → 'rgba(...)'
export function rgba(hex, a) {
  let h = String(hex || '').replace('#', '');
  if (h.length === 3) h = h.split('').map((x) => x + x).join('');
  const n = parseInt(h, 16) || 0;
  return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
}

function paint() {
  const root = document.documentElement;
  root.dataset.theme = current.theme;
  root.dataset.font = current.font;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', THEMES[current.theme].color);
  readTokens();
}

export function setTheme(name) {
  if (!THEMES[name]) return;
  current.theme = name;
  store.save('theme', name);
  paint();
  emit('theme');
}

export function setFont(name) {
  if (!FONTS[name]) return;
  current.font = name;
  store.save('font', name);
  paint();
  emit('theme');
}

export function initTheme() {
  const t = store.load('theme'), f = store.load('font');
  if (THEMES[t]) current.theme = t;
  if (FONTS[f]) current.font = f;
  paint();
}
