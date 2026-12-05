// Interfaz HTML: puntos, vidas, barra de palabra y tarjetas. Escucha los eventos del juego.
import { MIN_WORD, COMBO_MULT } from './config.js';
import { S, saveLang } from './state.js';
import { on, emit } from './events.js';
import { now, REDUCE } from './util.js';
import { swipeCells, wordOf, hasGap } from './selection.js';
import { newGame, togglePause, toMenu, wordEffects, continueGame, decorBoard, pickReading, swipeReadings } from './game.js';
import { loadDict } from './dictionary.js';
import { loadSave } from './save.js';
import { setTheme, setFont, current } from './theme.js';
import { homeHTML, newGameHTML, settingsHTML, rulesHTML, pauseHTML, overHTML, shopHTML, perksHTML } from './screens.js';
import { pullGacha } from './gacha.js';
import { buySlot, buyJimbo, setGod, toggleEquip } from './economy.js';
import { setFeel, feel, play } from './feel.js';

const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';
const SHIELD = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 4 5v6c0 5.1 3.4 9.6 8 11 4.6-1.4 8-5.9 8-11V5z"/></svg>';
const $ = (id) => document.getElementById(id);
let ov, card, wb, wt, lv, el;

function renderHud() {
  el.score.textContent = S.score; el.level.textContent = S.level; el.words.textContent = S.words;
  el.best.textContent = Math.max(S.best, S.score);
}

function renderLives(gainIdx, hit, shieldGain) {
  let h = '';
  for (let i = 0; i < S.maxLives; i++) h += '<span class="' + (i < S.lives ? 'on' : 'off') + (i === gainIdx ? ' gain' : '') + '">' + HEART + '</span>';
  h += '<span class="shield ' + (S.shield > 0 ? 'on' : 'off') + (shieldGain ? ' gain' : '') + '">' + SHIELD + '</span>';
  lv.innerHTML = h;
  lv.classList.toggle('many', S.maxLives > 5);
  lv.setAttribute('aria-label', 'Vidas: ' + S.lives + ' de ' + S.maxLives + (S.shield ? ', con escudo' : ''));
  lv.classList.remove('hit');
  if (hit && !REDUCE) { void lv.offsetWidth; lv.classList.add('hit'); }
}

function applyBar() { wt.textContent = S.bar.text; wb.className = S.bar.cls; }

// Texto de la barra: la palabra que se va formando, o la pista del momento.
export function refreshBar() {
  const set = (text, cls) => { if (wt.textContent !== text || wb.className !== cls) { wt.textContent = text; wb.className = cls; } };
  if (S.sw && S.sw.moved) {
    const cells = pickReading(swipeReadings(S.sw));     // en Fácil, la lectura que vale (en cualquier sentido)
    if (hasGap(cells)) return set('Hay un hueco', 'hint');
    const w = wordOf(cells).toUpperCase();
    if (w.length < MIN_WORD) return set(w, 'live');
    const e = wordEffects(cells, w.length), tags = [w, w.length + ' letras'];
    if (e.combo) tags.push('COMBO ×' + COMBO_MULT);
    else if (e.mult !== 1) tags.push('×' + e.mult);
    if (e.shield) tags.push('escudo');
    if (e.freeze) tags.push('tiempo');
    return set(tags.join(' · '), 'live');
  }
  if (S.bar.until && now() < S.bar.until) return;
  S.bar.until = 0;
  if (S.state === 'playing' && S.freeze > 0) return set('Tiempo parado · coloca la ficha a tu gusto y suéltala con CAER', 'freeze');
  if (S.state === 'playing' && S.selCol !== null) return set('Toca una vecina para intercambiar, o la misma letra para rotar su columna', 'hint');
  set(S.mode === 'easy' ? 'Fácil · une letras vecinas en serpiente, en cualquier sentido'
    : S.mode === 'medium' ? 'Medio · desliza sobre las letras, → o ↓, para formar una palabra'
    : 'Difícil · desliza sobre la fila de abajo para formar una palabra', 'idle');
}

/* ───────── Tarjetas ───────── */
// Pantallas del menú (se redibujan al cambiar idioma o al terminar de cargar un diccionario).
let gacha = null;   // última tirada del gachapón: { phase: 'spin' | 'show', res }
const MENU = { home: homeHTML, newgame: newGameHTML, settings: settingsHTML, rules: rulesHTML, perks: perksHTML, shop: () => shopHTML(gacha) };
let screen = null, overReason = null;
const show = (html) => { card.innerHTML = html; ov.classList.remove('hide'); };
const hide = () => { screen = null; ov.classList.add('hide'); };

export function showScreen(name, arg) {
  if (name === 'menu') name = 'home';
  if (name === 'hide') return hide();
  if (name !== 'shop' && screen === 'shop' && (!gacha || gacha.phase !== 'spin')) gacha = null;
  screen = name;
  if (name === 'over') overReason = arg;
  const html = MENU[name] ? MENU[name]() : name === 'pause' ? pauseHTML() : name === 'over' ? overHTML(overReason) : '';
  const keepScroll = card.querySelector('.body');
  const top = keepScroll && card.dataset.screen === name ? keepScroll.scrollTop : 0;
  show(html); card.dataset.screen = name;
  const body = card.querySelector('.body'); if (body) body.scrollTop = top;
}
export const refreshScreen = () => { if (screen) showScreen(screen); };

// Cambia el idioma de las palabras y carga su diccionario.
function setLang(l) {
  if (S.lang === l) return;
  S.lang = l; saveLang();
  if (S.state === 'menu') { decorBoard(); emit('next'); }
  refreshScreen();
  loadDict(l).then(refreshScreen);
}

// Gachapón: tirada con una breve animación de cápsula y luego el resultado.
function pull() {
  if (gacha && gacha.phase === 'spin') return;
  const res = pullGacha();
  if (res.type === 'poor') return;
  gacha = { phase: 'spin', res };
  play('spin'); showScreen('shop');
  setTimeout(() => {
    gacha.phase = 'show';
    play(res.type === 'perk' ? res.perk.rarity : res.type === 'secret_requiem' ? 'requiem' : 'troll');
    if (screen === 'shop') showScreen('shop');
  }, REDUCE ? 250 : 900);
}

// Retoma la partida guardada (carga antes el diccionario de su idioma).
function resume() {
  const sv = loadSave(); if (!sv) return refreshScreen();
  if (sv.lang !== S.lang) { S.lang = sv.lang; saveLang(); }
  loadDict(sv.lang).then(() => continueGame());
}

function updateChips() {
  for (const b of card.querySelectorAll('[data-act="theme"]')) b.setAttribute('aria-pressed', String(b.dataset.value === current.theme));
  for (const b of card.querySelectorAll('[data-act="font"]')) b.setAttribute('aria-pressed', String(b.dataset.value === current.font));
}

export function initUI() {
  ov = $('overlay'); card = $('card'); wb = $('wordbar'); wt = $('wordText'); lv = $('lives');
  el = { score: $('score'), level: $('level'), words: $('words'), best: $('best') };

  on('hud', renderHud);
  on('lives', renderLives);
  on('bar', applyBar);
  on('bar:reset', () => { wb.className = ''; });
  on('theme', updateChips);
  on('screen', showScreen);

  ov.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
    const a = b.dataset.act;
    if (a === 'play') newGame(b.dataset.mode);
    else if (a === 'resume') togglePause();
    else if (a === 'menu') toMenu();
    else if (a === 'continue') resume();
    else if (a === 'home' || a === 'new' || a === 'settings' || a === 'rules' || a === 'shop' || a === 'perks') showScreen(a === 'new' ? 'newgame' : a);
    else if (a === 'pull') pull();
    else if (a === 'buy-slot') { if (buySlot()) { play('buy'); refreshScreen(); } }
    else if (a === 'buy-jimbo') { if (buyJimbo()) { play('legendary'); refreshScreen(); } }
    else if (a === 'equip') { if (toggleEquip(b.dataset.id)) { play('swap'); refreshScreen(); } }
    else if (a === 'feel') { setFeel(b.dataset.value, !feel[b.dataset.value]); refreshScreen(); }
    else if (a === 'lang') setLang(b.dataset.value);
    else if (a === 'theme') setTheme(b.dataset.value);
    else if (a === 'font') setFont(b.dataset.value);
  });
  ov.addEventListener('change', (e) => {
    const t = e.target;
    if (t && t.dataset && t.dataset.act === 'god') { setGod(t.checked); play(t.checked ? 'legendary' : 'swap'); refreshScreen(); }
  });
  $('btnPause').addEventListener('click', togglePause);
}
