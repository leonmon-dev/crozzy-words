// Motor de perks: crea el estado de la partida (run) con los perks equipados y ejecuta sus hooks.
// Los perks quedan fijos durante la partida: cambiar el equipo en el menú afecta a la siguiente.
import { S } from '../state.js';
import { MAX_LIVES } from '../config.js';
import { profile } from '../profile.js';
import { PERK_BY_ID } from './catalog.js';

export function newRun() {
  return {
    perks: profile.equippedPerkIds.filter((id) => PERK_BY_ID[id]),
    god: !!(profile.godOwned && profile.godOn),   // Modo Dios: invulnerable, sin récord ni monedas
    flags: {}, coinsEarned: 0, fall: 1, maxLives: MAX_LIVES,
    prevWord: null, letterUsage: {},
  };
}

// Ejecuta un hook en todos los perks equipados que lo tengan. Devuelve el mismo objeto (ya modificado).
export function hook(name, x) {
  const run = S.run;
  if (!run) return x;
  for (const id of run.perks) {
    const p = PERK_BY_ID[id];
    if (p && typeof p[name] === 'function') p[name](run, x);
  }
  return x;
}

export const hasPerk = (id) => !!(S.run && S.run.perks.includes(id));
export const rule = (key) => (S.run ? S.run.perks.map((id) => PERK_BY_ID[id] && PERK_BY_ID[id].rules && PERK_BY_ID[id].rules[key]).filter((v) => v !== undefined && v !== false) : []);
export const isGod = () => !!(S.run && S.run.god);
