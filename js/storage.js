// Acceso seguro a localStorage (puede fallar en modo privado o dentro de visores).
// Todas las claves llevan el prefijo «crozzy.» (los datos del nombre anterior se migran al cargar index.html).
import { STORAGE_PREFIX } from './config.js';

const full = (key) => STORAGE_PREFIX + '.' + key;

export function load(key, fallback = null) {
  try {
    const v = localStorage.getItem(full(key));
    return v === null ? fallback : v;
  } catch (e) {
    return fallback;
  }
}

export function save(key, value) {
  try { localStorage.setItem(full(key), String(value)); } catch (e) { /* sin almacenamiento */ }
}

export function remove(key) {
  try { localStorage.removeItem(full(key)); } catch (e) { /* sin almacenamiento */ }
}
