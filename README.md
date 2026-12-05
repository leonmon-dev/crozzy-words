# Crozzy Words

Juego roguelite de palabras en HTML5 (interfaz en español). Se juega con palabras en español, inglés, francés o portugués (A1–B2). Sin compilador ni dependencias:
módulos ES nativos. Para probarlo en local: `python3 -m http.server` y abrir `index.html`.

## Estructura

```
index.html            marcado y enlaces (no lleva reglas ni colores)
css/
  base.css            estructura y componentes; solo usa variables
  fonts.css           familias de letra  → [data-font="..."]
  themes/noche.css    tema por defecto   → [data-theme="noche"]
  themes/claro.css    tema claro         → [data-theme="claro"]
js/
  main.js             arranque y bucle
  profile.js          perfil local (monedas, perks, espacios, Modo Dios) con schemaVersion
  economy.js gacha.js monedas, espacios, Jimbo y gachapón
  perks/catalog.js    los 50 perks (rareza, descripción, hooks)
  perks/engine.js     estado de la partida y ejecución de hooks
  feel.js             sonido (WebAudio) y temblor de pantalla
  langs.js            idiomas de juego y pesos de sus letras
  flags.js            banderas (SVG)
  save.js             partida guardada para «Continuar»
  config.js           constantes y MODES (modos de juego, probabilidad de fichas de vocales)
  state.js            estado compartido (S) y récords por modo
  game.js             reglas: fichas, palabras, puntos, vidas, estados (avisa por eventos)
  pieces.js letters.js board.js selection.js dictionary.js effects.js
  render.js           dibujo en canvas (lee los colores del tema)
  theme.js            elegir tema y letra, pasar los tokens al canvas
  ui.js screens.js    HUD, barra de palabra y tarjetas (inicio, nuevo juego, configuración, cómo jugar, pausa, fin)
  events.js           bus de eventos entre reglas e interfaz
  input/board.js      toques y deslizamientos sobre el tablero
  input/controls.js   cruz de botones, CAER y teclado
data/
  words.<id>.json     diccionario de cada idioma (es 96 615, en 34 566, fr 63 113, pt 83 437 palabras de 3 a 18 letras, con lugares)
  words2.js           palabras de 2 letras (perk Minimalista)
  words.<id>.fallback.js  copia por si no se puede leer el JSON
```

## Añadir un tema

1. Copia `css/themes/claro.css` a `css/themes/<nombre>.css` y cambia el selector a `[data-theme="<nombre>"]`.
2. Cambia los colores. Los que empiezan por `--cv`, `--tile-*` y los acentos (`--signal`, `--alert`, `--gold`, `--vowel`, `--ink`) deben ir en `#rrggbb`, porque el canvas los lee.
3. Añade el `<link>` en `index.html` y una entrada en `THEMES` (`js/theme.js`) con su `label` y el `color` de la barra del navegador.

## Añadir una letra (fuente)

1. Añade un bloque `[data-font="<nombre>"]` en `css/fonts.css` con `--display`, `--body`, `--tile-font` y `--tile-weight`.
2. Añade la entrada en `FONTS` (`js/theme.js`).
   Si la fuente viene de la web, enlázala en `index.html`.

## Ajustes de juego

Todo está en `js/config.js`: tamaño del tablero, vidas, penalización, velocidad y la tabla `MODES`
(`allVowelChance` es la probabilidad de una ficha solo de vocales: Fácil 1/400, Medio 1/200, Difícil 1/50).

## Controles

- Botones: cruz (↑ gira, ← ↓ →) y CAER a la derecha. Teclado: flechas o WASD, X gira, espacio cae, P o Esc pausa.
- Tablero (móvil): tocar a un lado de la ficha la mueve un lugar; encima la gira; debajo la baja una fila.
- Palabras: deslizar sobre las letras (Fácil: serpiente, Medio: recta, Difícil: fila de abajo).

## Idiomas y diccionarios

Las palabras van en minúscula y sin tildes (la ñ del español se conserva como letra propia).
Español, francés y portugués (Brasil): palabras con frecuencia de uso zipf ≥ 3,3 (wordfreq) que el corrector
Hunspell acepta en minúscula (así quedan fuera los nombres propios), sin groserías (lista LDNOOBW).
Inglés: SCOWL + wordfreq (ver el archivo). Las fuentes y licencias van dentro de cada JSON.

Para añadir un idioma: genera `data/words.<id>.json` y su `.fallback.js`, añade la entrada en `js/langs.js`
(con los pesos de sus letras) y su bandera en `js/flags.js`.

## Menú y partida guardada

Inicio: Continuar (si hay una partida a medias), Nuevo juego (elige dificultad), Configuración (idioma, tema, letra)
y Cómo jugar. La partida se guarda sola al pausar, al salir al menú, al cerrar la página y tras cada ficha o palabra;
se borra al perder o al empezar otra. Los récords se guardan por modo e idioma.

## Groserías

`data/blocked.js` tiene la lista de groserías de cada idioma (lista curada + LDNOOBW, normalizada sin tildes).
Ninguna está en los diccionarios. Si un jugador forma una:

- resta 10.000 puntos (el marcador puede quedar en negativo) y cuenta como intento fallido (−1 vida, o el escudo);
- en pantalla se tapa (primera letra y asteriscos);
- a la 3.ª grosería de la partida se pierde con 0 puntos.

Se revisa la lista del idioma en juego y, si la palabra no existe en ese idioma, también la de inglés
(así «negro» sigue siendo válido en español). Los valores están en `js/config.js` (`PROFANITY_PENALTY`, `PROFANITY_LIMIT`).

## v1.2 · Perks, monedas y Tienda (todo sin conexión)

- Perfil en `localStorage` (`crozzy.profile`, `schemaVersion: 1`): monedas, perks desbloqueados/equipados, repetidos, espacios y Modo Dios.
- Monedas: 1 por cada 100 puntos al terminar (sin negativos) + las de los perks. Perder por groserías o jugar en Modo Dios no da monedas.
- Gachapón (100 monedas): 1/999 «gold experience...requiem» (10 perks nuevos o 999.999 monedas si ya están todos),
  1/100 «ganaste....la oportunidad de seguir jugando», si no rareza 4/15/32/49 %. Repetidos devuelven 20/30/50/100.
- Espacios de perk: 1 al empezar; 2.º 500, 3.º 1.000, 4.º 2.000, 5.º 5.000 monedas.
- «La guarida de Jimbo» aparece con 1.000.000 de monedas y cuesta eso: Modo Dios (interruptor en Perks), invulnerable
  incluso ante groserías, sin récord ni monedas.
- Perks que no se combinan: Lluvia/Sequía de Vocales; Armadura Pesada/Más Vidas, Menos Puntaje.
- Hooks: onRunStart, onPieceSpawn, onTraceEvaluate, onPieceLock, onWordValid, onRowClear, onWordFailed, onGameOver, onRunEnd.
- Empaquetado futuro con Tauri: rutas relativas y sin servicios externos (la fuente Fredoka es opcional; hay alternativas del sistema).

## Diccionarios v1.3 (3 a 18 letras)

Lemas A1–B2 = formas base (Hunspell) de las palabras con zipf ≥ 3,3 (wordfreq). Se incluye toda palabra de la lista
grande de wordfreq que Hunspell acepta en minúscula y cuya forma base es uno de esos lemas: verbos (infinitivo y
conjugaciones, también con pronombres: «dímelo»), plurales, femeninos, adjetivos y comparativos. Además:
diminutivos regulares atestiguados en uso real (es -ito/-illo/-cito, pt -inho/-zinho, fr -ette/-et, en -y/-ie/-let/-ling),
una lista garantizada de colores con sus formas, y en inglés la ortografía de EE. UU. y del Reino Unido.
Las groserías y sus formas derivadas poco frecuentes quedan fuera. Generador: `build_v2.py` (fuera del artefacto).

### Ajuste 2026-12-04
- El nivel A1–B2 se mide por la frecuencia de la FAMILIA de cada palabra (todas sus formas juntas, zipf ≥ 3,3); para
  verbos (infinitivos) el umbral es 2,8, así entran verbos cotidianos poco escritos (susurrar, bostezar, roncar…).
- Groserías revisadas a mano contra washyourmouthoutwithsoap, @2toad/profanity, profanities y leo-profanity
  (tetas, chucha, orto, polla, mear, chimba, pirobo… y sus formas).

### Lugares (2026-12-04)
Los 250 países y territorios ISO, todas sus capitales y las 363 ciudades de 1 millón de habitantes o más (GeoNames),
con el nombre propio de cada idioma (Pekín / Beijing / Pékin / Pequim) y los compuestos juntos (COSTARICA, NUEVAYORK).
Se aceptan también sin artículo (ELCAIRO y CAIRO). Nombres de más de 18 letras quedan fuera; para los países importantes
se añadió su nombre corto de uso común (Emiratos, Centroáfrica, Bosnia…). Generador: build_geo.mjs + build_v2.py.
