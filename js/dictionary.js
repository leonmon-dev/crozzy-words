// Diccionarios (lemas A1–B2 con todas sus formas, 3 a 18 letras), uno por idioma: data/words.<idioma>.json.
// Si el JSON no se puede leer, se usa la copia incluida en data/words.<idioma>.fallback.js.
// Las palabras van en minúscula y sin tildes (la ñ del español se conserva).
import { LANGS } from './langs.js';
import BLOCKED from '../data/blocked.js';
import WORDS2 from '../data/words2.js';

const TWO = {};
for (const l in WORDS2) TWO[l] = new Set(WORDS2[l]);
// Palabras de 2 letras (solo con el perk «Minimalista»).
export const isWord2 = (w) => !!(TWO[dict.lang] && TWO[dict.lang].has(w));

const BAD = {};
for (const l in BLOCKED) BAD[l] = new Set(BLOCKED[l]);

export const dict = { set: new Set(), source: '', lang: null };
const cache = {};          // idioma → { set, source }
const pending = {};        // idioma → promesa en curso

async function fetchLang(lang) {
  let list = null, source = '';
  try {
    const r = await fetch('data/words.' + lang + '.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error('http ' + r.status);
    const d = await r.json();
    list = Array.isArray(d) ? d : d.words; source = 'words.' + lang + '.json';
  } catch (e) {
    try {
      const m = await import('../data/words.' + lang + '.fallback.js');
      list = m.default; source = 'copia incluida';
    } catch (e2) { list = []; source = 'sin diccionario'; }
  }
  return { set: new Set((list || []).map((w) => String(w).toLowerCase())), source };
}

// Carga (o reutiliza) el diccionario de un idioma y lo deja activo.
export async function loadDict(lang) {
  if (!LANGS[lang]) lang = 'en';
  if (!cache[lang]) cache[lang] = await (pending[lang] || (pending[lang] = fetchLang(lang)));
  dict.set = cache[lang].set; dict.source = cache[lang].source; dict.lang = lang;
  return dict;
}

export const isReady = (lang) => dict.lang === lang && dict.set.size > 0;
export const isWord = (w) => dict.set.has(w);

// ¿Es una grosería? Se mira la lista del idioma en juego y, si la palabra no es válida en ese idioma, también
// la de inglés (así «negro» sigue siendo un color en español). Cubre además plurales simples (-s, -es).
export function isProfane(w) {
  const own = BAD[dict.lang] || BAD.en, en = BAD.en;
  if (own.has(w)) return true;
  if (isWord(w)) return false;
  if (en.has(w)) return true;
  for (const suf of ['s', 'es']) {
    if (w.length > suf.length + 2 && w.endsWith(suf)) { const b = w.slice(0, -suf.length); if (own.has(b) || en.has(b)) return true; }
  }
  return false;
}
