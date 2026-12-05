// Gachapón (Tienda). Cada tirada cuesta 100 monedas.
//  1/999 → «gold experience...requiem»: 10 perks nuevos al azar (o los que falten); si ya están todos, 999.999 monedas.
//  1/100 → «ganaste....la oportunidad de seguir jugando»: nada.
//  Si no: rareza legendaria 4 %, épica 15 %, rara 32 %, común 49 % (≈ 3,9 / 15 / 32 / 48 % del total).
//  Un perk repetido devuelve monedas según su rareza.
import { profile, saveProfile } from './profile.js';
import { PERKS } from './perks/catalog.js';
import { GACHA_PULL_COST, DUPLICATE_REFUND, REQUIEM_PERKS, REQUIEM_COINS, fmt } from './economy.js';
import { emit } from './events.js';

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export function rollRarity(roll = Math.random() * 100) {
  if (roll < 4) return 'legendary';
  if (roll < 19) return 'epic';
  if (roll < 51) return 'rare';
  return 'common';
}

export function pullGacha() {
  if (profile.totalCoins < GACHA_PULL_COST) return { type: 'poor', message: 'Te faltan monedas para tirar.' };
  profile.totalCoins -= GACHA_PULL_COST;
  profile.gachaPullsCount += 1;
  let res;

  if (Math.floor(Math.random() * 999) === 0) {
    profile.requiemCount++;
    const missing = PERKS.filter((p) => !profile.unlockedPerkIds.includes(p.id));
    if (missing.length === 0) {
      profile.totalCoins += REQUIEM_COINS; profile.lifetimeCoins += REQUIEM_COINS;
      res = { type: 'secret_requiem', message: 'gold experience...requiem', detail: '+' + fmt(REQUIEM_COINS) + ' monedas', coins: REQUIEM_COINS, perks: [] };
    } else {
      const got = [];
      while (got.length < REQUIEM_PERKS && missing.length) got.push(missing.splice(Math.floor(Math.random() * missing.length), 1)[0]);
      for (const p of got) profile.unlockedPerkIds.push(p.id);
      res = { type: 'secret_requiem', message: 'gold experience...requiem', detail: got.length + ' perks nuevos', perks: got };
    }
  } else if (Math.floor(Math.random() * 100) === 0) {
    res = { type: 'nothing_troll', message: 'ganaste....la oportunidad de seguir jugando' };
  } else {
    const rarity = rollRarity();
    const perk = pick(PERKS.filter((p) => p.rarity === rarity));
    const isNew = !profile.unlockedPerkIds.includes(perk.id);
    let refund = 0;
    if (isNew) profile.unlockedPerkIds.push(perk.id);
    else {
      profile.duplicateCounts[perk.id] = (profile.duplicateCounts[perk.id] || 0) + 1;
      refund = DUPLICATE_REFUND[rarity];
      profile.totalCoins += refund;
    }
    res = { type: 'perk', perk, isNew, refund,
      message: isNew ? '¡Nuevo perk: ' + perk.name + '!' : 'Repetido: ' + perk.name + ' · +' + refund + ' monedas' };
  }
  saveProfile(); emit('coins');
  return res;
}
