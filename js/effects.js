// Partículas y textos flotantes. Los colores se piden por nombre de token ('vowel', 'tile',
// 'gold', 'alert'...) y el render los resuelve con el tema activo.
import { S } from './state.js';

export function burst(cx, cy, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = 2 + Math.random() * 5;
    S.parts.push({
      x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 3,
      t: 0, max: 0.6 + Math.random() * 0.5, color, size: 0.1 + Math.random() * 0.1,
    });
  }
}

export function floatText(text, x, y, color) {
  S.fx.push({ text, x, y, t: 0, max: 1.1, color });
}

export function updateFx(dt) {
  for (const p of S.parts) { p.t += dt; p.vy += 14 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  S.parts = S.parts.filter((p) => p.t < p.max);
  for (const f of S.fx) f.t += dt;
  S.fx = S.fx.filter((f) => f.t < f.max);
}
