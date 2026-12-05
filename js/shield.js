// Blindaje anti-scraping (módulo opcional).
// Se activa o desactiva con SHIELD en .env (por defecto: activado). `npm run shield` o el build de Vercel
// copian ese valor a js/env.js, a index.html y a vercel.json (scripts/apply-env.mjs).
//
// Importante: todo lo que corre en el navegador es una barrera disuasoria, no una garantía. Quien tenga
// tiempo puede saltársela; el objetivo es frenar a los scrapers automáticos y a la curiosidad casual.
import { SHIELD } from './env.js';

export const shieldOn = SHIELD === true;

// Dentro de un iframe (visores, vistas previas) no se bloquea nada que dependa del tamaño o del depurador.
const framed = (() => { try { return window.top !== window.self; } catch (e) { return true; } })();

const AUTOMATION_UA = /HeadlessChrome|PhantomJS|Puppeteer|Playwright|Selenium|jsdom|Scrapy|python-requests|node-fetch|curl\/|wget\//i;

function automated() {
  const w = window, d = document.documentElement;
  return navigator.webdriver === true || AUTOMATION_UA.test(navigator.userAgent || '') ||
    !!(w._phantom || w.callPhantom || w.__nightmare || w.domAutomation || w.domAutomationController ||
       w.__playwright__binding__ || w.__pwInitScripts || w.__webdriver_evaluate || w.__selenium_evaluate ||
       d.getAttribute('webdriver'));
}

const SCREENS = {
  automation: ['Acceso automatizado no permitido', 'Esta página solo funciona en un navegador normal.'],
  devtools:   ['Inspector detectado', 'Cierra las herramientas de desarrollo para seguir jugando.'],
};

let lockedBy = '';

function lock(reason) {
  if (lockedBy) return;
  lockedBy = reason;
  window.requestAnimationFrame = () => 0;                 // detiene el bucle del juego
  const [title, text] = SCREENS[reason];
  const box = document.createElement('div');
  box.setAttribute('style', 'position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;align-items:center;' +
    'justify-content:center;gap:10px;padding:24px;text-align:center;background:#0d1020;color:#e8ebff;font:600 16px/1.4 system-ui,sans-serif');
  const h = document.createElement('div'); h.style.cssText = 'font-size:22px;font-weight:700'; h.textContent = title;
  const p = document.createElement('div'); p.style.opacity = '.75'; p.textContent = text;
  box.append(h, p);
  document.body.replaceChildren(box);
}

// ¿Está abierto el inspector? (1) `debugger` solo se detiene con el inspector abierto; (2) Chrome lee las
// propiedades de un objeto registrado en consola solo si el panel está abierto.
const probeLog = console.debug.bind(console);
function devtoolsOpen() {
  const t0 = performance.now();
  (function () {}).constructor('debugger')();
  if (performance.now() - t0 > 120) return true;
  let hit = false;
  const probe = new Image();
  Object.defineProperty(probe, 'id', { get() { hit = true; return ''; } });
  probeLog(probe);
  return hit;
}

function blockKeys(e) {
  const k = (e.key || '').toLowerCase(), mod = e.ctrlKey || e.metaKey;
  const bad = e.key === 'F12' ||
    (mod && e.shiftKey && k.length === 1 && 'ijcknm'.includes(k)) ||   // Ctrl/Cmd+Shift+I/J/C/K/N/M
    (e.metaKey && e.altKey && k.length === 1 && 'ijcu'.includes(k)) || // Cmd+Opt+I/J/C/U (Mac)
    (mod && (k === 'u' || k === 's'));                                 // ver código fuente · guardar página
  if (bad) { e.preventDefault(); e.stopImmediatePropagation(); }
}

function start() {
  if (automated()) { lock('automation'); return; }

  const stop = (e) => e.preventDefault();
  ['contextmenu', 'dragstart', 'selectstart', 'copy', 'cut'].forEach((t) => document.addEventListener(t, stop, true));
  document.addEventListener('keydown', blockKeys, true);

  const css = document.createElement('style');
  css.textContent = '*{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}' +
    'input,textarea{-webkit-user-select:text;user-select:text}@media print{html{display:none!important}}';
  document.head.appendChild(css);

  if (framed) return;                                      // sin detección del inspector dentro de iframes

  const quiet = () => {};
  ['log', 'info', 'warn', 'error', 'debug', 'table', 'dir', 'trace'].forEach((m) => { console[m] = quiet; });

  setInterval(() => {
    const open = devtoolsOpen();
    if (open) lock('devtools');
    else if (lockedBy === 'devtools') location.reload();   // se cerró el inspector: vuelve a cargar limpio
    try { console.clear(); } catch (e) {}
  }, 1000);
}

if (shieldOn) start();
