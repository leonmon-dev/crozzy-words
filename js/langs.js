// Idiomas de juego. Cada uno trae su diccionario (data/words.<id>.json) y los pesos de aparición de sus letras.
// Los pesos de español, francés y portugués salen de la frecuencia de cada letra en su propio diccionario;
// los de inglés son los de la primera versión. Las vocales son siempre a, e, i, o, u (la ñ cuenta como consonante).
//
// Para añadir un idioma: genera data/words.<id>.json (+ .fallback.js), añade aquí su entrada y su bandera en js/flags.js.
export const LANGS = {
  es: { label: 'Español', name: 'español',
    vow: { e: 10.6, a: 13.3, o: 9.4, i: 8.5, u: 3.0 },
    con: { r: 8.2, s: 7.3, n: 6.9, c: 5.5, t: 5.3, d: 4.6, l: 3.9, m: 2.9, p: 2.7, g: 1.5, b: 1.5, v: 1.4, f: 1.0, h: 0.6, j: 0.5, z: 0.4, q: 0.3, x: 0.2, y: 0.2, 'ñ': 0.2, k: 0.1, w: 0.1 } },
  en: { label: 'English', name: 'inglés',
    vow: { e: 12, a: 9, o: 8, i: 7, u: 3 },
    con: { t: 9, n: 7, s: 7, r: 7, h: 5, l: 5, d: 5, c: 4, m: 4, p: 3, b: 3, g: 3, f: 2.5, w: 2.5, y: 2.5, k: 1.5, v: 1.2, j: 0.5, x: 0.4, z: 0.4, q: 0.25 } },
  fr: { label: 'Français', name: 'francés',
    vow: { e: 16.6, a: 7.7, o: 5.8, i: 8.7, u: 4.5 },
    con: { r: 8.4, s: 7.8, t: 7.5, n: 7.4, c: 4.2, l: 4.1, p: 3.0, m: 3.0, d: 2.3, g: 1.6, v: 1.5, f: 1.4, b: 1.4, h: 1.1, q: 0.6, x: 0.4, y: 0.3, j: 0.2, z: 0.2, k: 0.1, w: 0.1 } },
  pt: { label: 'Português', name: 'portugués',
    vow: { e: 10.3, a: 14.0, o: 9.8, i: 8.3, u: 3.3 },
    con: { r: 8.2, s: 7.5, n: 5.6, t: 5.4, c: 5.3, d: 4.7, m: 3.6, l: 3.1, p: 2.7, v: 1.7, g: 1.6, b: 1.2, f: 1.2, h: 0.9, x: 0.4, z: 0.4, q: 0.3, j: 0.3, k: 0.1, w: 0.1, y: 0.1 } },
};
export const LANG_ORDER = ['es', 'en', 'fr', 'pt'];
export const DEFAULT_LANG = 'en';
