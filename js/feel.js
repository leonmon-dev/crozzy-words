// «Game feel»: sonidos generados con WebAudio (sin archivos) y temblor de pantalla.
// Escucha los eventos 'sfx' y 'shake' que emite el juego. Ambos se pueden apagar en Configuración.
import { on } from './events.js';
import * as store from './storage.js';
import { REDUCE } from './util.js';

export const feel = {
  sound: store.load('sound', '1') === '1',
  shake: store.load('shake', REDUCE ? '0' : '1') === '1',
};
export function setFeel(key, value) {
  if (!(key in feel)) return;
  feel[key] = !!value;
  store.save(key, feel[key] ? '1' : '0');
  if (key === 'sound' && feel.sound) { unlock(); play('coin'); }
}

/* ───────── Sonido ───────── */
let ac = null, master = null;
function unlock() {
  try {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC(); master = ac.createGain(); master.gain.value = 0.22; master.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
  } catch (e) { ac = null; }
}

// Un tono: frecuencia, duración (s), forma de onda, volumen, retraso (s), deslizamiento de frecuencia.
function tone(freq, dur, type = 'sine', vol = 0.5, delay = 0, slide = 0) {
  if (!ac) return;
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);

const SOUNDS = {
  move:    () => tone(520, 0.03, 'square', 0.08),
  rotate:  () => tone(700, 0.05, 'triangle', 0.15, 0, 200),
  lock:    () => tone(140, 0.08, 'sine', 0.35, 0, -60),
  drop:    () => { tone(180, 0.12, 'sine', 0.5, 0, -120); tone(90, 0.12, 'triangle', 0.3); },
  hold:    () => tone(440, 0.08, 'triangle', 0.2, 0, -120),
  swap:    () => tone(620, 0.05, 'triangle', 0.15),
  trace:   (n) => tone(NOTE(60 + Math.min(14, n * 2)), 0.05, 'triangle', 0.12),
  word:    (n) => { const base = 64 + Math.min(8, n); [0, 4, 7, 12].forEach((s, i) => tone(NOTE(base + s), 0.16, 'triangle', 0.25, i * 0.06)); },
  combo:   () => { [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => tone(NOTE(67 + s), 0.2, 'square', 0.18, i * 0.06)); },
  bad:     () => { tone(220, 0.15, 'sawtooth', 0.18, 0, -80); tone(180, 0.18, 'sawtooth', 0.15, 0.08, -60); },
  profane: () => { tone(110, 0.35, 'sawtooth', 0.3, 0, -50); tone(116, 0.35, 'square', 0.15); },
  coin:    () => { tone(NOTE(83), 0.07, 'square', 0.15); tone(NOTE(88), 0.14, 'square', 0.15, 0.07); },
  life:    () => { [0, 3, 7].forEach((s, i) => tone(NOTE(72 + s), 0.12, 'sine', 0.3, i * 0.05)); },
  level:   () => { [0, 5, 9, 12].forEach((s, i) => tone(NOTE(69 + s), 0.12, 'triangle', 0.25, i * 0.07)); },
  pop:     () => tone(900, 0.06, 'square', 0.15, 0, -500),
  over:    () => { [0, -3, -7, -12].forEach((s, i) => tone(NOTE(64 + s), 0.25, 'triangle', 0.25, i * 0.14)); },
  spin:    () => { for (let i = 0; i < 10; i++) tone(NOTE(72 + (i % 4) * 2), 0.04, 'square', 0.08, i * 0.08); },
  common:  () => tone(NOTE(76), 0.25, 'triangle', 0.3),
  rare:    () => { tone(NOTE(76), 0.2, 'triangle', 0.3); tone(NOTE(83), 0.3, 'triangle', 0.3, 0.1); },
  epic:    () => { [0, 4, 7, 11].forEach((s, i) => tone(NOTE(74 + s), 0.25, 'triangle', 0.28, i * 0.08)); },
  legendary: () => { [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => tone(NOTE(72 + s), 0.3, 'square', 0.16, i * 0.07)); },
  requiem: () => { [0, 7, 12, 15, 19, 24, 27, 31].forEach((s, i) => tone(NOTE(55 + s), 0.6, 'sawtooth', 0.12, i * 0.12)); },
  troll:   () => { [0, -1, -2, -6].forEach((s, i) => tone(NOTE(62 + s), i === 3 ? 0.6 : 0.25, 'sawtooth', 0.15, i * 0.28, i === 3 ? -30 : 0)); },
  buy:     () => { tone(NOTE(79), 0.08, 'square', 0.15); tone(NOTE(84), 0.08, 'square', 0.15, 0.08); tone(NOTE(91), 0.2, 'square', 0.15, 0.16); },
};

export function play(name, arg) {
  if (!feel.sound || !SOUNDS[name]) return;
  unlock();
  try { SOUNDS[name](arg); } catch (e) { /* audio no disponible */ }
}

/* ───────── Temblor ───────── */
let shakeEl = null;
export function shakeScreen(power = 1) {
  if (!feel.shake || REDUCE || !shakeEl) return;
  shakeEl.classList.remove('shake1', 'shake2', 'shake3');
  void shakeEl.offsetWidth;
  shakeEl.classList.add('shake' + Math.max(1, Math.min(3, power)));
}

export function initFeel(el) {
  shakeEl = el;
  on('sfx', play);
  on('shake', shakeScreen);
  // El audio solo puede empezar tras un gesto del usuario.
  const first = () => { if (feel.sound) unlock(); };
  window.addEventListener('pointerdown', first, { passive: true });
  window.addEventListener('keydown', first);
  if (el) el.addEventListener('animationend', () => el.classList.remove('shake1', 'shake2', 'shake3'));
}
