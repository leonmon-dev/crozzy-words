// Economía: conversión de puntos a monedas, espacios de perk, Modo Dios y equipar perks.
import { profile, saveProfile } from './profile.js';
import { PERK_BY_ID } from './perks/catalog.js';
import { emit } from './events.js';

export const POINTS_PER_COIN = 100;
export const GACHA_PULL_COST = 100;
export const MAX_SLOTS = 5;
export const SLOT_PRICES = { 2: 500, 3: 1000, 4: 2000, 5: 5000 };      // precio de cada espacio nuevo
export const DUPLICATE_REFUND = { common: 20, rare: 30, epic: 50, legendary: 100 };
export const JIMBO_PRICE = 1000000;          // «La guarida de Jimbo» aparece al tener 1.000.000 de monedas
export const REQUIEM_PERKS = 10;             // evento 1/999: 10 perks nuevos al azar
export const REQUIEM_COINS = 999999;         // … o 999.999 monedas si ya los tiene todos

export const fmt = (n) => Math.round(n).toLocaleString('es');
export const nextSlotPrice = () => (profile.slots >= MAX_SLOTS ? null : SLOT_PRICES[profile.slots + 1]);
export const jimboVisible = () => profile.godOwned || profile.totalCoins >= JIMBO_PRICE;

export function addCoins(n) {
  n = Math.max(0, Math.floor(n));
  profile.totalCoins += n; profile.lifetimeCoins += n;
  saveProfile(); emit('coins');
  return n;
}

export function buySlot() {
  const price = nextSlotPrice();
  if (price === null || profile.totalCoins < price) return false;
  profile.totalCoins -= price; profile.slots++;
  saveProfile(); emit('coins');
  return true;
}

export function buyJimbo() {
  if (profile.godOwned || profile.totalCoins < JIMBO_PRICE) return false;
  profile.totalCoins -= JIMBO_PRICE; profile.godOwned = true; profile.godOn = true;
  saveProfile(); emit('coins');
  return true;
}

export function setGod(on) {
  if (!profile.godOwned) return;
  profile.godOn = !!on; saveProfile();
}

// ¿Se puede equipar este perk? Devuelve null si sí, o el motivo si no.
export function equipBlock(id) {
  const perk = PERK_BY_ID[id];
  if (!perk || !profile.unlockedPerkIds.includes(id)) return 'Aún no lo tienes';
  if (profile.equippedPerkIds.includes(id)) return null;
  const clash = (perk.conflicts || []).find((c) => profile.equippedPerkIds.includes(c));
  if (clash) return 'No se combina con ' + PERK_BY_ID[clash].name;
  if (profile.equippedPerkIds.length >= profile.slots) return 'Sin espacios libres';
  return null;
}

export function toggleEquip(id) {
  const i = profile.equippedPerkIds.indexOf(id);
  if (i >= 0) profile.equippedPerkIds.splice(i, 1);
  else if (!equipBlock(id)) profile.equippedPerkIds.push(id);
  else return false;
  saveProfile();
  return true;
}

// Monedas de una partida terminada: 1 por cada 100 puntos (sin negativos) + las que dieron los perks.
export function coinsFromScore(score) { return Math.floor(Math.max(0, score) / POINTS_PER_COIN); }
