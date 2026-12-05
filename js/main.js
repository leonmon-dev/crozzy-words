// Punto de entrada: une los módulos y arranca el bucle.
import { MODES } from './config.js';
import { S, loadMode, loadBest, loadLang } from './state.js';
import { saveGame, loadSave, clearSave } from './save.js';
import { on, emit } from './events.js';
import { loadDict, isWord, isProfane, dict } from './dictionary.js';
import { initTheme } from './theme.js';
import { initRender, resize, draw, drawNext, drawHold } from './render.js';
import { initFeel } from './feel.js';
import { rule } from './perks/engine.js';
import { profile, resetProfile } from './profile.js';
import * as economy from './economy.js';
import { pullGacha, rollRarity } from './gacha.js';
import { PERKS } from './perks/catalog.js';
import { initUI, refreshBar, refreshScreen, showScreen } from './ui.js';
import { initBoardInput } from './input/board.js';
import { initControls } from './input/controls.js';
import { updateFx } from './effects.js';
import { genLetters } from './letters.js';
import { makePiece, rollSpecial } from './pieces.js';
import { colStack, settle, removeRows, removeCells } from './board.js';
import { rangeCols, swipeCells } from './selection.js';
import * as game from './game.js';
import { shieldOn } from './shield.js';

initTheme();
loadMode(); loadLang(); loadBest();

const $ = (id) => document.getElementById(id);
initRender({ board: $('board'), next: $('next'), wrap: $('boardWrap') });
initUI();
initBoardInput($('board'));
initControls();
on('next', drawNext);
initFeel($('boardWrap'));
// Botón GUARDAR: solo con «Bolsillo Táctico»; muestra la ficha guardada.
function refreshHold() {
  const btn = document.querySelector('.k-hold');
  const show = S.state !== 'menu' && rule('hold').length > 0;
  btn.hidden = !show;
  btn.classList.toggle('used', show && !S.canHold);
  if (show) drawHold($('holdCv'), S.hold);
}
on('hold', refreshHold); on('perks', refreshHold); on('next', refreshHold);

game.decorBoard();
emit('hud'); emit('lives');
resize();
emit('screen', 'home');
game.setBar('', 'idle');

function frame(ts) {
  const dt = S.lastTs ? Math.min(0.05, (ts - S.lastTs) / 1000) : 0; S.lastTs = ts;
  game.tick(dt, ts);
  updateFx(dt);
  refreshBar();
  draw(ts);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Al ocultar o cerrar la página: pausa y guarda la partida para «Continuar».
document.addEventListener('visibilitychange', () => { if (document.hidden && S.state === 'playing') game.togglePause(); else if (document.hidden) saveGame(); });
window.addEventListener('pagehide', () => saveGame());
loadDict(S.lang).then(refreshScreen);
if (document.fonts && document.fonts.load) {
  document.fonts.load('700 20px Fredoka').then(() => drawNext()).catch(() => {});
}

// Ganchos para pruebas automáticas (no se usan en el juego). Con el blindaje activo no se exponen.
if (!shieldOn) window.__tx = {
  S,
  get grid() { return S.grid; }, set grid(g) { S.grid = g; },
  get state() { return S.state; }, get mode() { return S.mode; },
  get score() { return S.score; }, set score(v) { S.score = v; emit('hud'); },
  get lives() { return S.lives; }, set lives(v) { S.lives = v; emit('lives'); },
  get level() { return S.level; }, get words() { return S.words; },
  get shield() { return S.shield; }, set shield(v) { S.shield = v; emit('lives'); },
  get freeze() { return S.freeze; }, set freeze(v) { S.freeze = v; },
  rollSpecial, wordEffects: game.wordEffects,
  get piece() { return S.piece; }, get busy() { return S.busy; }, get selCol() { return S.selCol; },
  setPiece(p) { S.piece = p; }, makePiece,
  genLetters: () => genLetters(MODES[S.mode].allVowelChance, S.lang),
  get lang() { return S.lang; }, profile, resetProfile, economy, pullGacha, rollRarity, PERKS, game,
  holdPiece: game.holdPiece, scoreWord: game.scoreWord, loadDict, showScreen, saveGame, loadSave, clearSave, continueGame: game.continueGame, toMenu: game.toMenu,
  isWord, isProfane, dict, get profanity() { return S.profanity; },
  newGame: game.newGame, tapCol: game.tapCol, tapAt: game.tapAt, submitCells: game.submitCells, submitRange: game.submitRange,
  stepDown: game.stepDown, hardDrop: game.hardDrop, move: game.move, rotate: game.rotate, finishBusy: game.finishBusy,
  rowsFor: game.rowsFor, pointsFor: game.pointsFor, penaltyFor: game.penaltyFor,
  swipeCells, rangeCols, removeRows, removeCells, settle, colStack,
};
