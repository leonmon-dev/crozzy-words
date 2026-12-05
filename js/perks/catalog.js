// Catálogo de los 50 perks (documento «Consolidado de Diseño», v1.2).
// Cada perk declara su rareza, una descripción para el jugador y las funciones de los «hooks» que usa.
// El motor (js/perks/engine.js) llama a los hooks desde el juego; aquí no se toca el DOM.
//
// Hooks y lo que reciben (run = estado de la partida, S = estado global):
//   onRunStart(run)            · run.maxLives, run.fall (velocidad: >1 más rápido)
//   onPieceSpawn(run, gen)     · gen.vowelProb, gen.minVowels, gen.shapeWeights, gen.goldChance
//   onTraceEvaluate(run, t)    · t.diagonal = true habilita diagonales (Fácil y Medio)
//   onPieceLock(run, l)        · l.hardDrop, l.droppedRows, l.add(pts), l.demolish
//   onWordValid(run, w)        · w.base, w.factors[], w.multAdd, w.add, w.coins, w.coinMult, w.healMin, w.healExtra…
//   onRowClear(run, w)         · w.rowsExtra, w.coins (tras decidir las filas)
//   onWordFailed(run, f)       · f.loseLife = false para evitar perder vida
//   onGameOver(run, g)         · g.rescue = true para evitar el fin (Segundo Aliento)
//   onRunEnd(run, e)           · e.coins (monedas extra al cerrar la partida)
// Reglas fijas: rules.minWord (mínimo de letras), rules.allow2 (palabras de 2 letras), rules.hold (botón GUARDAR).
import { S } from '../state.js';
import { profile } from '../profile.js';
import { COLS } from '../config.js';

const isPal = (w) => w === [...w].reverse().join('');
const unequippedUnlocked = () => profile.unlockedPerkIds.filter((id) => !(S.run ? S.run.perks : profile.equippedPerkIds).includes(id)).length;

export const RARITY = {
  legendary: { label: 'Legendario', order: 1 },
  epic:      { label: 'Épico',      order: 2 },
  rare:      { label: 'Raro',       order: 3 },
  common:    { label: 'Común',      order: 4 },
};

export const PERKS = [
  /* ───── Bloque A ───── */
  { id: 'vocalista', name: 'Vocalista', rarity: 'common',
    desc: '+15 puntos por cada vocal de la palabra.',
    onWordValid: (run, w) => { w.add += 15 * w.vowels; } },
  { id: 'eco-vocalico', name: 'Eco Vocálico', rarity: 'rare',
    desc: 'Si la palabra empieza y termina con la misma letra, rompe 1 fila más.',
    onRowClear: (run, w) => { if (w.len > 1 && w.word[0] === w.word[w.len - 1]) w.rowsExtra += 1; } },
  { id: 'doble-filo', name: 'Doble Filo', rarity: 'common',
    desc: 'Palabras con dos letras iguales seguidas (ll, ee, ss…) valen ×2.',
    onWordValid: (run, w) => { if (/(.)\1/.test(w.word)) w.factors.push(2); } },
  { id: 'aliteracion', name: 'Aliteración', rarity: 'rare',
    desc: 'Si una letra aparece 3 veces o más en la palabra: +10 monedas.',
    onWordValid: (run, w) => { const c = {}; for (const ch of w.word) c[ch] = (c[ch] || 0) + 1; if (Object.values(c).some((n) => n >= 3)) w.coins += 10; } },
  { id: 'coleccionista-e', name: 'Coleccionista de E', rarity: 'rare',
    desc: 'Cada E de la palabra suma +0,2 al multiplicador.',
    onWordValid: (run, w) => { w.multAdd += 0.2 * [...w.word].filter((c) => c === 'e').length; } },
  { id: 'minimalista', name: 'Minimalista', rarity: 'epic',
    desc: 'Permite palabras de 2 letras: no rompen filas, solo quitan esas 2 fichas y dan puntos.',
    rules: { allow2: true } },
  { id: 'salto-caballo', name: 'Salto de Caballo', rarity: 'rare',
    desc: 'En Fácil y Medio puedes unir letras en diagonal.',
    onTraceEvaluate: (run, t) => { if (S.mode !== 'hard') t.diagonal = true; } },
  { id: 'aislamiento', name: 'Aislamiento', rarity: 'rare',
    desc: 'Si ninguna letra toca la primera ni la última columna: +40 puntos por letra.',
    onWordValid: (run, w) => { if (w.cells.every((x) => x.c !== 0 && x.c !== COLS - 1)) w.add += 40 * w.len; } },
  { id: 'bolsillo', name: 'Bolsillo Táctico', rarity: 'rare',
    desc: 'Activa el botón GUARDAR: reserva la ficha y úsala después (una vez por ficha).',
    rules: { hold: true } },
  { id: 'monolito', name: 'Pieza Monolito', rarity: 'common',
    desc: 'Sale más a menudo la ficha recta de 4 (I).',
    onPieceSpawn: (run, gen) => { gen.shapeWeights.I *= 3; } },
  { id: 'iman-vocales', name: 'Imán de Vocales', rarity: 'common',
    desc: 'Cada ficha trae al menos 2 vocales.',
    onPieceSpawn: (run, gen) => { gen.minVowels = Math.max(gen.minVowels, 2); } },
  { id: 'demolicion', name: 'Demolición en Caída', rarity: 'rare',
    desc: 'Si una letra cae sobre otra igual, ambas desaparecen: +50 puntos.',
    onPieceLock: (run, l) => { l.demolish = true; } },
  { id: 'peso-muerto', name: 'Peso Muerto', rarity: 'epic',
    desc: 'Las fichas caen 25 % más rápido, pero las palabras dan ×1,5 puntos y monedas.',
    onRunStart: (run) => { run.fall *= 1.25; },
    onWordValid: (run, w) => { w.factors.push(1.5); w.coinMult *= 1.5; } },
  { id: 'corazon-hierro', name: 'Corazón de Hierro', rarity: 'common',
    desc: '+1 vida máxima al empezar.',
    onRunStart: (run) => { run.maxLives += 1; } },
  { id: 'segundo-aliento', name: 'Segundo Aliento', rarity: 'legendary',
    desc: 'Una vez por partida evita perder: limpia 4 filas de abajo y te deja con 2 vidas.',
    onGameOver: (run, g) => { if (!run.flags.secondWind && g.reason !== 'profanity') { run.flags.secondWind = true; g.rescue = true; } } },
  { id: 'adrenalina', name: 'Adrenalina', rarity: 'rare',
    desc: 'Con 1 sola vida, las palabras valen ×2,5.',
    onWordValid: (run, w) => { if (S.lives === 1) w.factors.push(2.5); } },
  { id: 'piel-gruesa', name: 'Piel Gruesa', rarity: 'common',
    desc: 'Un intento fallido de 3 letras tiene 50 % de no quitar vida.',
    onWordFailed: (run, f) => { if (!f.profane && f.len === 3 && Math.random() < 0.5) f.loseLife = false; } },
  { id: 'intercambio-vital', name: 'Intercambio Vital', rarity: 'epic',
    desc: 'Con las vidas llenas, una palabra de 7+ letras da +100 monedas.',
    onWordValid: (run, w) => { if (w.len >= 7 && S.lives >= S.maxLives) w.coins += 100; } },
  { id: 'armadura-pesada', name: 'Armadura Pesada', rarity: 'rare', conflicts: ['mas-vidas'],
    desc: 'Empiezas con 7 vidas, pero solo curas con palabras de 6+ letras.',
    onRunStart: (run) => { run.maxLives = Math.max(run.maxLives, 7); },
    onWordValid: (run, w) => { w.healMin = Math.max(w.healMin, 6); } },
  { id: 'metronomo', name: 'Metrónomo', rarity: 'rare',
    desc: 'Palabras seguidas del mismo largo suben el multiplicador (+1 cada vez, hasta ×5).',
    onWordValid: (run, w) => {
      run.flags.metro = run.prevWord && w.len === run.prevWord.length ? Math.min(5, (run.flags.metro || 1) + 1) : 1;
      if (run.flags.metro > 1) w.factors.push(run.flags.metro);
    } },
  { id: 'escalera', name: 'Escalera Ascendente', rarity: 'epic',
    desc: '4 palabras seguidas, cada una más larga que la anterior: la 4.ª vale ×4.',
    onWordValid: (run, w) => {
      run.flags.stair = run.prevWord && w.len > run.prevWord.length ? (run.flags.stair || 1) + 1 : 1;
      if (run.flags.stair >= 4) { w.factors.push(4); run.flags.stair = 0; }
    } },
  { id: 'fiebre-oro', name: 'Fiebre del Oro', rarity: 'rare',
    desc: '1 de cada 8 cubos sale dorado: +25 monedas por cada cubo dorado en una palabra.',
    onPieceSpawn: (run, gen) => { gen.goldChance = Math.max(gen.goldChance, 1 / 8); },
    onWordValid: (run, w) => { w.coins += 25 * w.tiles.filter((t) => t.gold).length; } },
  { id: 'ahorrador', name: 'Ahorrador', rarity: 'rare',
    desc: 'Al terminar la partida: +10 % de tus monedas (máximo 50).',
    onRunEnd: (run, e) => { e.coins += Math.min(50, Math.floor(profile.totalCoins * 0.1)); } },
  { id: 'beca', name: 'Beca Académica', rarity: 'common',
    desc: 'Palabras de 6+ letras: +20 monedas.',
    onWordValid: (run, w) => { if (w.len >= 6) w.coins += 20; } },
  { id: 'minero', name: 'Minero', rarity: 'common',
    desc: 'Romper la fila de abajo da +10 monedas.',
    onRowClear: (run, w) => { if (w.bottomRowCleared) w.coins += 10; } },
  { id: 'recibo', name: 'Recibo Fiscal', rarity: 'rare',
    desc: '+1 moneda por cada 50 puntos de la palabra.',
    onWordValid: (run, w) => { w.coinsPerPoint += 1 / 50; } },
  { id: 'dividendos', name: 'Dividendos', rarity: 'rare',
    desc: 'Al terminar: +5 monedas por cada perk equipado.',
    onRunEnd: (run, e) => { e.coins += 5 * run.perks.length; } },
  { id: 'lluvia-vocales', name: 'Lluvia de Vocales', rarity: 'epic', conflicts: ['sequia-vocales'],
    desc: 'Cerca del 70 % de las letras son vocales, pero las palabras necesitan 4+ letras.',
    rules: { minWord: 4 },
    onPieceSpawn: (run, gen) => { gen.vowelProb = 0.7; } },
  { id: 'sequia-vocales', name: 'Sequía de Vocales', rarity: 'legendary', conflicts: ['lluvia-vocales'],
    desc: 'Solo ~15 % de vocales, pero las palabras dan ×3 puntos y monedas.',
    onPieceSpawn: (run, gen) => { gen.vowelProb = 0.15; gen.minVowels = 0; },
    onWordValid: (run, w) => { w.factors.push(3); w.coinMult *= 3; } },

  /* ───── Bloque B ───── */
  { id: 'lexico-gigante', name: 'Léxico Gigante', rarity: 'rare',
    desc: 'Palabras de 7+ letras: +250 puntos y +25 monedas.',
    onWordValid: (run, w) => { if (w.len >= 7) { w.add += 250; w.coins += 25; } } },
  { id: 'sin-repetidas', name: 'Sin Repetidas', rarity: 'common',
    desc: 'Si ninguna letra se repite, la palabra vale ×1,2.',
    onWordValid: (run, w) => { if (new Set(w.word).size === w.len) w.factors.push(1.2); } },
  { id: 'espejo', name: 'Espejo Léxico', rarity: 'epic',
    desc: 'Palíndromos (se leen igual al revés): +200 puntos y +1 vida.',
    onWordValid: (run, w) => { if (w.len >= 3 && isPal(w.word)) { w.add += 200; w.healExtra += 1; } } },
  { id: 'escalon', name: 'Escalón +1', rarity: 'rare',
    desc: 'Si la palabra tiene exactamente 1 letra más que la anterior: ×1,75.',
    onWordValid: (run, w) => { if (run.prevWord && w.len === run.prevWord.length + 1) w.factors.push(1.75); } },
  { id: 'tres-iguales', name: 'Tres Iguales', rarity: 'rare',
    desc: 'Cada vez que usas una letra por 3.ª, 6.ª, 9.ª… vez en la partida: +150 puntos.',
    onWordValid: (run, w) => {
      for (const ch of new Set(w.word)) { run.letterUsage[ch] = (run.letterUsage[ch] || 0) + 1; if (run.letterUsage[ch] % 3 === 0) w.add += 150; }
    } },
  { id: 'caida-lenta', name: 'Caída Lenta', rarity: 'common',
    desc: 'Las fichas caen 20 % más despacio.',
    onRunStart: (run) => { run.fall *= 0.8; } },
  { id: 'golpe-seco', name: 'Golpe Seco', rarity: 'common',
    desc: 'Al usar CAER: +5 puntos por cada fila que recorre la ficha.',
    onPieceLock: (run, l) => { if (l.hardDrop) l.add(5 * (l.droppedRows || 0)); } },
  { id: 'corazon-extra', name: 'Corazón Extra', rarity: 'common',
    desc: '+1 vida máxima al empezar.',
    onRunStart: (run) => { run.maxLives += 1; } },
  { id: 'al-filo', name: 'Al Filo', rarity: 'rare',
    desc: 'Con el tablero lleno más del 80 %, las palabras valen ×1,35.',
    onWordValid: (run, w) => { if (w.occupancy > 0.8) w.factors.push(1.35); } },
  { id: 'reinicio-limpio', name: 'Reinicio Limpio', rarity: 'common',
    desc: 'Si terminas con menos de 5 palabras: +10 monedas de consuelo.',
    onRunEnd: (run, e) => { if (S.words < 5) e.coins += 10; } },
  { id: 'ahorro-run', name: 'Ahorro de Run', rarity: 'rare',
    desc: 'Al terminar: +1 moneda extra por cada 250 puntos.',
    onRunEnd: (run, e) => { e.coins += Math.floor(Math.max(0, S.score) / 250); } },
  { id: 'mezcla-rarezas', name: 'Mezcla de Rarezas', rarity: 'rare',
    desc: 'Con perks equipados de 3 rarezas distintas o más: ×1,3.',
    onWordValid: (run, w) => { if (new Set(run.perks.map((id) => PERK_BY_ID[id].rarity)).size >= 3) w.factors.push(1.3); } },
  { id: 'respaldo', name: 'Respaldo de Colección', rarity: 'epic',
    desc: 'Al romper filas: +1 moneda por cada 10 perks que tengas.',
    onRowClear: (run, w) => { w.coins += Math.floor(profile.unlockedPerkIds.length / 10); } },
  { id: 'archivo-abierto', name: 'Archivo Abierto', rarity: 'rare',
    desc: '+3 puntos por palabra por cada perk que tienes y NO llevas equipado.',
    onWordValid: (run, w) => { w.add += 3 * unequippedUnlocked(); } },
  { id: 'serpiente-agil', name: 'Serpiente Ágil', rarity: 'common',
    desc: '+15 puntos por cada giro del trazo (sobre todo en Fácil).',
    onWordValid: (run, w) => { w.add += 15 * w.turns; } },
  { id: 'maestria', name: 'Maestría Léxica', rarity: 'epic',
    desc: 'Cada 12 palabras: +200 puntos.',
    onWordValid: (run, w) => { if (w.wordsAfter > 0 && w.wordsAfter % 12 === 0) w.add += 200; } },
  { id: 'pausa-tactica', name: 'Pausa Táctica', rarity: 'common',
    desc: 'Las fichas caen 15 % más despacio.',
    onRunStart: (run) => { run.fall *= 0.85; } },
  { id: 'eficiencia', name: 'Eficiencia de Run', rarity: 'common',
    desc: 'Si terminas con 1.000 puntos o más: +25 monedas.',
    onRunEnd: (run, e) => { if (S.score >= 1000) e.coins += 25; } },
  { id: 'apuesta-letra', name: 'Apuesta de Letra', rarity: 'epic',
    desc: 'Palabras de 3 letras: +100 puntos. De 5 o más: ×0,8.',
    onWordValid: (run, w) => { if (w.len === 3) w.add += 100; else if (w.len >= 5) w.factors.push(0.8); } },
  { id: 'mas-vidas', name: 'Más Vidas, Menos Puntaje', rarity: 'rare', conflicts: ['armadura-pesada'],
    desc: 'Empiezas con 7 vidas, pero cada palabra vale ×0,85.',
    onRunStart: (run) => { run.maxLives = Math.max(run.maxLives, 7); },
    onWordValid: (run, w) => { w.factors.push(0.85); } },
  { id: 'vocales-maximo', name: 'Vocales al Máximo', rarity: 'epic',
    desc: 'Puntos base: +25 por vocal y −5 por consonante.',
    onWordValid: (run, w) => { w.base = Math.max(0, w.base + 25 * w.vowels - 5 * w.consonants); } },
];

export const PERK_BY_ID = Object.fromEntries(PERKS.map((p) => [p.id, p]));
