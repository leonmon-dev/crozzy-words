// Botones de la cruz (estilo WASD) con el botón CAER a la derecha, y teclado.
import { move, rotate, stepDown, hardDrop, togglePause, holdPiece } from '../game.js';
import { buzz } from '../util.js';

// Mantener pulsado repite la acción (izquierda, derecha y abajo). Cada pulsación vibra un instante.
function bindHold(btn, fn, repeat) {
  let tm = 0, iv = 0;
  const stop = () => { clearTimeout(tm); clearInterval(iv); btn.classList.remove('on'); };
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault(); try { btn.setPointerCapture(e.pointerId); } catch (_) { /* sin captura */ }
    btn.classList.add('on'); buzz(5); fn();
    if (repeat) tm = setTimeout(() => { iv = setInterval(fn, repeat); }, 180);
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => btn.addEventListener(ev, stop));
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
}

export function initControls() {
  const pad = document.getElementById('pad');
  const key = (act) => pad.querySelector('[data-act="' + act + '"]');
  bindHold(key('left'), () => move(-1), 75);
  bindHold(key('right'), () => move(1), 75);
  bindHold(key('down'), stepDown, 50);
  bindHold(key('rotate'), rotate, 0);
  bindHold(key('drop'), hardDrop, 0);
  bindHold(key('hold'), holdPiece, 0);

  // Teclado: flechas o WASD para mover (W gira), X gira, espacio cae, P o Esc pausa.
  const act = { arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', arrowdown: 'down', s: 'down', arrowup: 'rotate', w: 'rotate', x: 'rotate', ' ': 'drop', c: 'hold', q: 'hold' };
  const run = { left: () => move(-1), right: () => move(1), down: stepDown, rotate, drop: hardDrop, hold: holdPiece };
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key.toLowerCase();
    if (k === 'p' || k === 'escape') { togglePause(); e.preventDefault(); return; }
    const a = act[k]; if (!a) return;
    if (e.repeat && (a === 'rotate' || a === 'drop' || a === 'hold')) { e.preventDefault(); return; }
    key(a).classList.add('on'); run[a](); e.preventDefault();
  });
  window.addEventListener('keyup', (e) => {
    const a = act[e.key.toLowerCase()]; if (a) key(a).classList.remove('on');
  });
}
