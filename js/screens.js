// Texto (HTML) de las tarjetas: inicio, nuevo juego, configuración, cómo jugar, pausa y fin. Solo devuelven cadenas;
// ui.js las muestra y maneja los botones (data-act).
import { MODES, MODE_ORDER, MAX_LIVES, MIN_WORD, SPECIALS, RED_MULT, COMBO_MULT, SHIELD_MIN_WORD, PROFANITY_PENALTY, PROFANITY_LIMIT } from './config.js';
import { S } from './state.js';
import { dict, isReady } from './dictionary.js';
import { LANGS, LANG_ORDER } from './langs.js';
import { FLAGS } from './flags.js';
import { loadSave } from './save.js';
import { profile } from './profile.js';
import { PERKS, PERK_BY_ID, RARITY } from './perks/catalog.js';
import { GACHA_PULL_COST, POINTS_PER_COIN, MAX_SLOTS, JIMBO_PRICE, DUPLICATE_REFUND, nextSlotPrice, jimboVisible, equipBlock, fmt } from './economy.js';
import { feel } from './feel.js';
import { THEMES, FONTS, current } from './theme.js';

const chance = (m) => '1/' + Math.round(1 / MODES[m].allVowelChance);
const cls = { easy: 'e', medium: 'm', hard: 'd' };   // color del nombre del modo dentro de las reglas
const odds = (k) => '1/' + Math.round(1 / SPECIALS[k].chance);
const cube = (k) => '<span class="cube ' + k + '"></span>';
const tag = (m) => '<b class="' + cls[m] + '">' + MODES[m].label + '</b>';

// Chips para elegir tema y fuente. Se actualizan en ui.js con aria-pressed.
export function appearanceHTML() {
  const chips = (group, map, cur) => Object.keys(map).map((k) =>
    '<button class="chip" data-act="' + group + '" data-value="' + k + '" aria-pressed="' + (k === cur) + '">' + map[k].label + '</button>').join('');
  return '<div class="appearance"><small class="sect">Apariencia</small>' +
    '<div class="chips-row"><span>Tema</span><div class="chips">' + chips('theme', THEMES, current.theme) + '</div></div>' +
    '<div class="chips-row"><span>Letra</span><div class="chips">' + chips('font', FONTS, current.font) + '</div></div></div>';
}

const flag = (l) => '<span class="flagbox">' + FLAGS[l] + '</span>';
const langChip = (l) => flag(l) + '<span>' + LANGS[l].label + '</span>';
const back = '<button class="secondary back" data-act="home">‹ Volver</button>';
const COIN = '<span class="coin" aria-hidden="true"></span>';
export const coins = (n) => '<span class="coins">' + COIN + fmt(n) + '</span>';
const rar = (r) => '<span class="rar ' + r + '">' + RARITY[r].label + '</span>';

function dictLine(lang) {
  return '<p class="dict">' + (isReady(lang)
    ? 'Diccionario: ' + dict.set.size.toLocaleString('es') + ' palabras A1–B2 en ' + LANGS[lang].name + ' · ' + dict.source
    : 'Cargando diccionario en ' + LANGS[lang].name + '…') + '</p>';
}

// Reglas completas (pantalla «Cómo jugar»).
function rulesBody() {
  return '<ul class="rules">' +
    '<li><i>1</i><span>Mueve la ficha con la cruz de botones (<b>↑</b> gira, <b>←</b> <b>↓</b> <b>→</b> mueven) y suéltala con <b>CAER</b>. También puedes tocar el tablero: a un lado de la ficha la mueve un lugar, encima la gira y debajo la baja.</span></li>' +
    '<li><i>2</i><span>Cada ficha trae letras y al menos una <b class="v">vocal</b> (naranja). Al girarla, las letras cambian de lugar dentro de la ficha.</span></li>' +
    '<li><i>3</i><span>Las letras se apilan por columna. En la fila de abajo, toca una letra y luego su vecina para intercambiarlas, o tócala otra vez para subir la siguiente letra de su columna.</span></li>' +
    '<li><i>4</i><span>Desliza el dedo para formar una palabra en ' + LANGS[S.lang].name + ' de ' + MIN_WORD + ' a 18 letras (valen verbos conjugados, adjetivos, colores, plurales, diminutivos y también países, capitales y grandes ciudades, con los nombres compuestos juntos: COSTARICA; las de más de 12 solo caben en serpiente, en Fácil). En línea recta se lee de izquierda a derecha y, en vertical, de arriba abajo, sin importar hacia dónde deslices. ' +
    tag('easy') + ': también en serpiente, siguiendo letras vecinas (arriba, abajo, izquierda, derecha) por cualquier camino; vale en cualquiera de los dos sentidos del recorrido (por ejemplo, subir y luego ir a la derecha, o empezar por la última letra). ' +
    tag('medium') + ': en línea recta, horizontal o vertical, en cualquier parte del tablero. ' +
    tag('hard') + ': solo horizontal, sobre la fila de abajo.</span></li>' +
    '<li><i>5</i><span>Si existe, se rompen filas: en ' + tag('easy') + ' y ' + tag('medium') + ' todas las que toca la palabra; en ' + tag('hard') + ', letras ÷ 2 desde abajo, hasta 6. Si no existe, se borran solo esas letras, pierdes <b class="h">1 vida</b> y puntos según el largo del intento.</span></li>' +
    '<li><i>6</i><span>Tienes ' + MAX_LIVES + ' vidas. Una palabra de 5 letras o más repone 1. Pierdes sin vidas o si la plataforma se llena.</span></li>' +
    '<li><i>7</i><span>Cubos de color (úsalos dentro de una palabra válida): ' +
    cube('blue') + '<b>azul</b> con palabra de ' + SHIELD_MIN_WORD + '+ letras te da un <b>escudo</b> (máx. 1) que se gasta en lugar de una vida. ' +
    cube('red') + '<b>rojo</b> multiplica la palabra ×' + RED_MULT + '. ' +
    cube('green') + '<b>verde</b> para el tiempo: la ficha en juego no baja sola hasta que la coloques. ' +
    'Con <b>los tres</b> en una palabra: <b>×' + COMBO_MULT + '</b> y estallan <b>todas las filas</b>.</span></li>' +
    '<li><i>8</i><span>Las <b class="h">groserías</b> nunca valen: cada una resta <b class="h">' + PROFANITY_PENALTY.toLocaleString('es') + ' puntos</b> (aunque quedes en negativo) y cuenta como intento fallido. A la ' + PROFANITY_LIMIT + 'ª pierdes la partida con 0 puntos.</span></li>' +
    '<li><i>9</i><span>Al terminar ganas <b>1 moneda por cada 100 puntos</b>. En la <b>Tienda</b> gastas 100 monedas por tirada del gachapón para conseguir <b>perks</b> (50, de común a legendario) y compras más espacios para equiparlos (hasta 5). Los perks se eligen en <b>Perks</b> y valen para la siguiente partida.</span></li>' +
    '</ul>' +
    '<div class="scale">Cubos de color: ' + Object.keys(SPECIALS).map((k) => cube(k) + '<strong>' + odds(k) + '</strong>').join(' · ') + ' <span>(por cubo)</span></div>' +
    '<div class="scale">Ficha solo de vocales: ' + MODE_ORDER.map((m) => tag(m) + ' <strong>' + chance(m) + '</strong>').join(' · ') + '</div>' +
    '<div class="scale">' + tag('hard') + ' · filas rotas: <span><strong>3</strong> letras = 1</span><span><strong>5</strong> = 2</span><span><strong>8</strong> = 4</span><span><strong>12</strong> = 6</span></div>' +
    '<div class="scale">' + tag('easy') + ' y ' + tag('medium') + ' · filas rotas: <span>las que toca la palabra</span><span>(horizontal = <strong>1</strong>, vertical = <strong>1 por letra</strong>)</span></div>' +
    '<div class="scale">Intento fallido: <span><strong>−20</strong> pts por letra y <strong>−1</strong> vida</span></div>';
}

// Menú de inicio: continuar (si hay partida a medias), nuevo juego, configuración y cómo jugar.
export function homeHTML() {
  const sv = loadSave();
  const cont = sv
    ? '<button class="primary menubtn" data-act="continue">Continuar<small>' + MODES[sv.mode].label + ' · ' + sv.score + ' pts · ' +
      '<span class="flagbox sm">' + FLAGS[sv.lang] + '</span> ' + LANGS[sv.lang].label + '</small></button>'
    : '';
  return '<div class="titlerow"><div><p class="kicker">Juego roguelite de palabras · A1–B2</p>' +
    '<h2>Crozzy Words</h2></div>' + coins(profile.totalCoins) + '</div>' +
    '<div class="body"><button class="langnow" data-act="settings" aria-label="Idioma de las palabras: ' + LANGS[S.lang].label + '. Cambiar en Configuración">' +
    '<small>Palabras en</small>' + langChip(S.lang) + '<span class="chev">›</span></button></div>' +
    '<div class="foot"><div class="menu">' + cont +
    '<button class="' + (sv ? 'secondary' : 'primary') + ' menubtn" data-act="new">Nuevo juego</button>' +
    '<div class="btnrow"><button class="secondary" data-act="shop">Tienda</button><button class="secondary" data-act="perks">Perks <small class="pill">' + profile.equippedPerkIds.length + '/' + profile.slots + '</small></button></div>' +
    '<div class="btnrow"><button class="secondary" data-act="settings">Configuración</button><button class="secondary" data-act="rules">Cómo jugar</button></div>' +
    '</div>' + dictLine(S.lang) + '</div>';
}

// Elegir la dificultad de una partida nueva.
export function newGameHTML() {
  const dis = isReady(S.lang) ? '' : ' disabled';
  const buttons = MODE_ORDER.map((m) =>
    '<button class="modebtn ' + m + '" data-act="play" data-mode="' + m + '"' + dis + '>' + MODES[m].label + '<small>' + MODES[m].sub + '</small></button>').join('');
  return '<p class="kicker">Nuevo juego · ' + flag(S.lang) + ' ' + LANGS[S.lang].label + '</p><h2>Elige la dificultad</h2>' +
    '<div class="body"><ul class="modes-info">' +
    '<li><b class="e">Fácil</b> · une letras vecinas en serpiente; cada palabra rompe las filas que toca.</li>' +
    '<li><b class="m">Medio</b> · palabras en línea recta, horizontal o vertical, en cualquier parte.</li>' +
    '<li><b class="d">Difícil</b> · solo en la fila de abajo; rompe letras ÷ 2 filas.</li></ul>' +
    (loadSave() ? '<p class="warn">Empezar una partida nueva reemplaza la que tienes guardada.</p>' : '') + '</div>' +
    '<div class="foot"><div class="modebtns">' + buttons + '</div>' + back + dictLine(S.lang) + '</div>';
}

// Configuración: idioma de las palabras y apariencia.
export function settingsHTML() {
  const langs = LANG_ORDER.map((l) =>
    '<button class="langbtn" data-act="lang" data-value="' + l + '" aria-pressed="' + (l === S.lang) + '">' + langChip(l) + '</button>').join('');
  return '<p class="kicker">Configuración</p><h2>Ajustes</h2>' +
    '<div class="body"><div class="appearance"><small class="sect">Idioma de las palabras</small>' +
    '<div class="langgrid">' + langs + '</div>' +
    '<p class="note">Las letras de las fichas y el diccionario cambian con el idioma. Los récords se guardan por idioma.</p></div>' +
    appearanceHTML() + feelHTML() + '</div>' +
    '<div class="foot">' + back + dictLine(S.lang) + '</div>';
}

/* ───────── Tienda ───────── */
// gacha: { phase: 'spin' | 'show', res } · estado de la última tirada (lo maneja ui.js)
export function shopHTML(gacha) {
  const can = profile.totalCoins >= GACHA_PULL_COST;
  const price = nextSlotPrice();
  let stage = '<div class="capsule idle"><span>?</span></div>';
  if (gacha && gacha.phase === 'spin') stage = '<div class="capsule spin"><span>?</span></div>';
  else if (gacha && gacha.res) {
    const r = gacha.res;
    if (r.type === 'perk') stage = '<div class="reveal ' + r.perk.rarity + (r.isNew ? ' new' : '') + '">' + rar(r.perk.rarity) +
      '<b>' + r.perk.name + '</b><p>' + r.perk.desc + '</p><small>' + (r.isNew ? '¡Nuevo! Equípalo en Perks.' : 'Repetido · +' + r.refund + ' monedas') + '</small></div>';
    else if (r.type === 'secret_requiem') stage = '<div class="reveal requiem"><b>gold experience...requiem</b><p>' + r.detail +
      (r.perks && r.perks.length ? ': ' + r.perks.map((p) => p.name).join(', ') : '') + '</p></div>';
    else if (r.type === 'nothing_troll') stage = '<div class="reveal troll"><b>ganaste....</b><p>la oportunidad de seguir jugando</p></div>';
    else stage = '<div class="reveal troll"><p>' + r.message + '</p></div>';
  }
  const jimbo = jimboVisible()
    ? '<div class="shopitem jimbo"><div><b>La guarida de Jimbo</b><p>Modo Dios: invulnerable. Sin récord ni monedas mientras esté activo.</p></div>' +
      (profile.godOwned ? '<span class="owned">Comprado</span>'
        : '<button class="buy" data-act="buy-jimbo"' + (profile.totalCoins >= JIMBO_PRICE ? '' : ' disabled') + '>' + coins(JIMBO_PRICE) + '</button>') + '</div>'
    : '';
  return '<div class="titlerow"><div><p class="kicker">Tienda</p><h2>Gachapón</h2></div>' + coins(profile.totalCoins) + '</div>' +
    '<div class="body"><div class="gacha">' + stage +
    '<button class="primary pull" data-act="pull"' + (can && !(gacha && gacha.phase === 'spin') ? '' : ' disabled') + '>Tirar · ' + coins(GACHA_PULL_COST) + '</button>' +
    '<p class="note center">Legendario 4 % · Épico 15 % · Raro 32 % · Común 49 %. Repetido: devuelve ' +
    DUPLICATE_REFUND.common + '/' + DUPLICATE_REFUND.rare + '/' + DUPLICATE_REFUND.epic + '/' + DUPLICATE_REFUND.legendary + ' monedas según rareza.</p></div>' +
    '<div class="shopitem"><div><b>Espacios de perk · ' + profile.slots + '/' + MAX_SLOTS + '</b><p>' +
    (price === null ? 'Tienes todos los espacios.' : 'El ' + (profile.slots + 1) + '.º espacio te deja equipar un perk más.') + '</p></div>' +
    (price === null ? '<span class="owned">Completo</span>' : '<button class="buy" data-act="buy-slot"' + (profile.totalCoins >= price ? '' : ' disabled') + '>' + coins(price) + '</button>') + '</div>' +
    jimbo +
    '<p class="note">Ganas 1 moneda por cada ' + POINTS_PER_COIN + ' puntos al terminar una partida, más lo que den tus perks.</p></div>' +
    '<div class="foot">' + back + '</div>';
}

/* ───────── Perks ───────── */
export function perksHTML() {
  const eq = profile.equippedPerkIds, owned = new Set(profile.unlockedPerkIds);
  const god = profile.godOwned
    ? '<label class="switch god"><input type="checkbox" data-act="god"' + (profile.godOn ? ' checked' : '') + '><span>Modo Dios</span><small>Invulnerable · sin récord ni monedas</small></label>' : '';
  const slots = Array.from({ length: MAX_SLOTS }, (_, i) => {
    if (i >= profile.slots) return '<span class="slot locked" title="Cómpralo en la Tienda">🔒</span>';
    const id = eq[i];
    return id ? '<button class="slot full ' + PERK_BY_ID[id].rarity + '" data-act="equip" data-id="' + id + '" aria-label="Quitar ' + PERK_BY_ID[id].name + '">' + PERK_BY_ID[id].name + '</button>'
      : '<span class="slot empty">Libre</span>';
  }).join('');
  const groups = Object.keys(RARITY).map((r) => {
    const list = PERKS.filter((p) => p.rarity === r);
    const have = list.filter((p) => owned.has(p.id)).length;
    const items = list.map((p) => {
      if (!owned.has(p.id)) return '<li class="perk locked"><div><b>' + p.name + '</b><p>' + p.desc + '</p></div><span class="lock">Bloqueado</span></li>';
      const on = eq.includes(p.id), why = on ? null : equipBlock(p.id);
      const dup = profile.duplicateCounts[p.id] ? ' <small class="dup">×' + (profile.duplicateCounts[p.id] + 1) + '</small>' : '';
      return '<li class="perk' + (on ? ' on' : '') + '"><div><b>' + p.name + dup + '</b><p>' + p.desc + '</p>' + (why && why !== 'Sin espacios libres' ? '<small class="why">' + why + '</small>' : '') + '</div>' +
        '<button class="eq" data-act="equip" data-id="' + p.id + '"' + (on || !why ? '' : ' disabled') + ' aria-pressed="' + on + '">' + (on ? 'Quitar' : 'Equipar') + '</button></li>';
    }).join('');
    return '<section class="perkgroup"><h3>' + rar(r) + ' <small>' + have + '/' + list.length + '</small></h3><ul>' + items + '</ul></section>';
  }).join('');
  return '<div class="titlerow"><div><p class="kicker">Perks · ' + profile.unlockedPerkIds.length + '/' + PERKS.length + '</p><h2>Tu equipo</h2></div>' + coins(profile.totalCoins) + '</div>' +
    '<div class="body">' + god + '<div class="slots">' + slots + '</div>' +
    (loadSave() ? '<p class="note">Los cambios se aplican en la próxima partida nueva; la guardada sigue con su equipo.</p>' : '') +
    groups + '</div><div class="foot">' + back + '</div>';
}

export function rulesHTML() {
  return '<p class="kicker">Cómo jugar</p><h2>Forma palabras,<br>rompe filas</h2>' +
    '<div class="body">' + rulesBody() + '</div><div class="foot">' + back + '</div>';
}

export function pauseHTML() {
  const perks = S.run && S.run.perks.length ? '<div class="appearance"><small class="sect">Perks de esta partida</small><p class="note">' +
    S.run.perks.map((id) => PERK_BY_ID[id].name).join(' · ') + '</p></div>' : '';
  return '<p class="kicker">En pausa · ' + MODES[S.mode].label + ' · ' + flag(S.lang) + ' ' + LANGS[S.lang].label + '</p><h2>Respira un momento</h2>' +
    '<div class="body">' + (S.run && S.run.god ? '<p class="warn god">Modo Dios activo</p>' : '') + perks + appearanceHTML() + feelHTML() + '</div>' +
    '<div class="foot"><button class="primary" data-act="resume">Seguir</button><p class="note center">Si sales al menú, la partida queda guardada para continuar.</p>' +
    '<div class="btnrow"><button class="secondary" data-act="play">Reiniciar</button><button class="secondary" data-act="menu">Menú principal</button></div></div>';
}

export function overHTML(reason) {
  return '<p class="kicker">' + (reason === 'lives' ? 'Sin vidas' : reason === 'profanity' ? 'Demasiadas groserías' : 'Plataforma llena') + ' · ' + MODES[S.mode].label + ' · ' + flag(S.lang) + '</p><h2>Fin de la partida</h2>' +
    '<div class="body"><div class="result">' +
    '<div><small>PUNTOS</small><b>' + S.score + '</b></div>' +
    '<div><small>RÉCORD</small><b>' + Math.max(S.best, S.score) + '</b></div>' +
    '<div><small>PALABRAS</small><b>' + S.words + '</b></div>' +
    '<div><small>MÁS LARGA</small><b>' + (S.longest ? S.longest.toUpperCase() : '—') + '</b></div>' +
    '</div>' + coinSummary() + '</div>' +
    '<div class="foot"><div class="btnrow main"><button class="primary" data-act="play">Jugar otra vez</button><button class="secondary" data-act="menu">Menú principal</button></div></div>';
}

// Resumen de monedas de la última partida.
function coinSummary() {
  const L = S.lastRun;
  if (!L) return '';
  if (L.god) return '<p class="warn god">Modo Dios: esta partida no cuenta para récords ni da monedas.</p>';
  if (L.reason === 'profanity') return '<p class="warn">Perder por groserías no da monedas.</p>';
  return '<div class="earn"><div><small>MONEDAS GANADAS</small><b>' + coins(L.total) + '</b></div>' +
    '<p>' + fmt(L.fromScore) + ' por puntos' + (L.fromPerks ? ' + ' + fmt(L.fromPerks) + ' por perks' : '') + ' · saldo ' + fmt(L.balance) + '</p></div>';
}

// Interruptores de sonido y temblor de pantalla.
export function feelHTML() {
  const sw = (key, label, on) => '<button class="chip" data-act="feel" data-value="' + key + '" aria-pressed="' + on + '">' + label + (on ? ': sí' : ': no') + '</button>';
  return '<div class="appearance"><small class="sect">Sonido y efectos</small><div class="chips">' +
    sw('sound', 'Sonido', feel.sound) + sw('shake', 'Temblor', feel.shake) + '</div></div>';
}
