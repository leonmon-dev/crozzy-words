// Constantes y definición de los modos. Casi todo lo que se quiera ajustar del juego está aquí.
export const COLS = 12, ROWS = 12;          // plataforma de 12 × 12
export const MIN_WORD = 3;                   // largo mínimo de una palabra
export const MAX_BREAK = 6;                  // Difícil: máximo de filas que rompe una palabra
export const MAX_LIVES = 5;
export const LIFE_MIN_WORD = 5;              // una palabra de 5 letras o más repone 1 vida
export const PENALTY_PER_LETTER = 20;        // puntos que resta un intento fallido, por letra

export const START_SPEED = 850;              // ms por fila al empezar
export const MIN_SPEED = 130;
export const SPEED_FACTOR = 0.9;             // cada nivel multiplica el tiempo por este factor
export const WORDS_PER_LEVEL = 3;

export const VOWELS = 'aeiou';
// Pesos de aparición de cada letra: ver js/langs.js (uno por idioma).

// Cubos de color: cada cubo de una ficha puede salir de color (independiente del modo).
//  blue  → si la palabra tiene 4+ letras, ganas un escudo (absorbe la próxima vida perdida; máx. 1)
//  red   → la palabra vale ×1.5
//  green → «para el tiempo»: la ficha en juego no baja sola hasta que la coloques
//  los tres en una misma palabra → ×5 y estallan todas las filas
export const SPECIALS = {
  blue:  { chance: 1 / 10, label: 'azul' },
  red:   { chance: 1 / 20, label: 'rojo' },
  green: { chance: 1 / 30, label: 'verde' },
};
export const RED_MULT = 1.5;
export const COMBO_MULT = 5;
export const SHIELD_MIN_WORD = 4;
export const MAX_SHIELD = 1;

// Groserías (data/blocked.js): nunca son válidas. Cada una resta PROFANITY_PENALTY puntos (el marcador puede quedar
// en negativo) y cuenta como intento fallido (−1 vida). A la PROFANITY_LIMIT-ésima se pierde la partida con 0 puntos.
export const PROFANITY_PENALTY = 10000;
export const PROFANITY_LIMIT = 3;

// Prefijo de las claves de localStorage.
export const STORAGE_PREFIX = 'crozzy';   // los datos de la versión «Tetrixionary» se migran en index.html


// Modos de juego.
//  input: 'snake'  → trazo por letras vecinas (también rectas)
//         'line'   → solo rectas, horizontal o vertical, desde cualquier letra
//         'bottom' → solo horizontal sobre la fila de abajo
//  rows:  'touched' → se destruyen todas las filas que toca la palabra
//         'half'    → letras ÷ 2 filas desde abajo (máx. MAX_BREAK)
//  allVowelChance: probabilidad de que una ficha traiga solo vocales
//  bestKey: clave del récord (Medio conserva la del antiguo «Fácil»)
export const MODES = {
  easy:   { label: 'Fácil',   sub: 'En serpiente',    input: 'snake',  rows: 'touched', allVowelChance: 1 / 400, bestKey: 'best.snake' },
  medium: { label: 'Medio',   sub: 'En línea recta',  input: 'line',   rows: 'touched', allVowelChance: 1 / 200, bestKey: 'best.easy' },
  hard:   { label: 'Difícil', sub: 'Fila de abajo',   input: 'bottom', rows: 'half',    allVowelChance: 1 / 50,  bestKey: 'best' },
};
export const MODE_ORDER = ['easy', 'medium', 'hard'];
export const DEFAULT_MODE = 'easy';
