// Generación de letras para las fichas: al menos una vocal y el resto consonantes,
// salvo con probabilidad `allVowelChance` (según el modo), donde todas son vocales.
import { LANGS } from './langs.js';

export function wchoice(map) {
  let total = 0;
  for (const k in map) total += map[k];
  let r = Math.random() * total;
  for (const k in map) { r -= map[k]; if (r <= 0) return k; }
  return Object.keys(map)[0];
}

// gen (opcional, lo ajustan los perks): vowelProb = probabilidad de vocal por letra; minVowels = mínimo de vocales.
export function genLetters(allVowelChance, lang = 'en', gen = null) {
  const { vow, con } = LANGS[lang] || LANGS.en;
  const allV = Math.random() < allVowelChance;
  let nv;
  if (allV) nv = 4;
  else if (gen && gen.vowelProb != null) { nv = 0; for (let i = 0; i < 4; i++) if (Math.random() < gen.vowelProb) nv++; }
  else nv = parseInt(wchoice({ 1: 60, 2: 32, 3: 8 }), 10);                // 1 a 3 vocales
  const minV = gen && gen.minVowels != null ? gen.minVowels : 1;
  nv = Math.min(4, Math.max(nv, minV));
  const a = [];
  for (let i = 0; i < nv; i++) a.push(wchoice(vow));
  for (let i = nv; i < 4; i++) a.push(wchoice(con));
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return { letters: a, allV };
}
