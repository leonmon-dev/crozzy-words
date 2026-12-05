// Perfil local del jugador (100 % sin conexión): monedas, perks desbloqueados y equipados, espacios, Modo Dios.
// Se guarda en localStorage con un número de esquema para poder migrar versiones futuras sin romper datos.
import * as store from './storage.js';

export const SCHEMA_VERSION = 1;
const KEY = 'profile';

export function defaultProfile() {
  return {
    schemaVersion: SCHEMA_VERSION,
    totalCoins: 0,
    unlockedPerkIds: [],
    equippedPerkIds: [],
    duplicateCounts: {},
    gachaPullsCount: 0,
    slots: 1,              // espacios de perk comprados (1 a 5)
    godOwned: false,       // «La guarida de Jimbo» comprada
    godOn: false,          // Modo Dios activo para las próximas partidas
    requiemCount: 0,
    lifetimeCoins: 0,
  };
}

// Pasa un perfil guardado de cualquier versión anterior a la actual.
function migrate(d) {
  const p = Object.assign(defaultProfile(), d || {});
  // (aquí irán los pasos de migración cuando SCHEMA_VERSION suba: if (p.schemaVersion < 2) { ... })
  p.schemaVersion = SCHEMA_VERSION;
  p.slots = Math.max(1, Math.min(5, p.slots | 0));
  p.totalCoins = Math.max(0, Math.floor(p.totalCoins) || 0);
  p.unlockedPerkIds = [...new Set(p.unlockedPerkIds || [])];
  p.equippedPerkIds = [...new Set(p.equippedPerkIds || [])].filter((id) => p.unlockedPerkIds.includes(id)).slice(0, p.slots);
  return p;
}

export function loadProfile() {
  let d = null;
  try { d = JSON.parse(store.load(KEY, 'null')); } catch (e) { d = null; }
  return migrate(d);
}

export const profile = loadProfile();

export function saveProfile() { store.save(KEY, JSON.stringify(profile)); }

// Reemplaza el perfil en memoria (pruebas y «borrar progreso»).
export function resetProfile(data) {
  const p = migrate(data || null);
  for (const k of Object.keys(profile)) delete profile[k];
  Object.assign(profile, p);
  saveProfile();
}
