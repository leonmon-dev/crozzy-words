// Utilidades pequeñas compartidas por varios módulos.
export const now = () => performance.now();
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Vibración corta (si el dispositivo la tiene). Nunca lanza error.
export function buzz(pattern) {
  try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (e) { /* sin vibración */ }
}
export const REDUCE = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
