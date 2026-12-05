// Bus de eventos mínimo. Permite que el juego (reglas) avise a la interfaz sin importarla.
// Eventos usados: 'hud', 'lives', 'bar', 'bar:reset', 'screen', 'next', 'theme'.
const listeners = {};

export function on(event, fn) {
  (listeners[event] || (listeners[event] = [])).push(fn);
}

export function emit(event, ...args) {
  for (const fn of listeners[event] || []) fn(...args);
}
