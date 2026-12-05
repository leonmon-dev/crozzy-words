// Banderas en SVG (no dependen de los emojis del sistema, que en algunos equipos no se ven).
const svg = (body) => '<svg class="flag" viewBox="0 0 30 20" aria-hidden="true">' + body + '</svg>';

function usa() {
  let s = '<rect width="30" height="20" fill="#b22234"/>';
  const h = 20 / 13;
  for (let i = 1; i < 13; i += 2) s += '<rect y="' + (i * h).toFixed(3) + '" width="30" height="' + h.toFixed(3) + '" fill="#fff"/>';
  s += '<rect width="13" height="' + (7 * h).toFixed(3) + '" fill="#3c3b6e"/>';
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) {
    s += '<circle cx="' + (1.4 + c * 2.55 + (r % 2) * 1.2).toFixed(2) + '" cy="' + (1.5 + r * 2.4).toFixed(2) + '" r=".55" fill="#fff"/>';
  }
  return svg(s);
}

export const FLAGS = {
  es: svg('<rect width="30" height="20" fill="#c60b1e"/><rect y="5" width="30" height="10" fill="#ffc400"/>'),
  en: usa(),
  fr: svg('<rect width="10" height="20" fill="#0055a4"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#ef4135"/>'),
  pt: svg('<rect width="30" height="20" fill="#009c3b"/><polygon points="15,2.4 27.6,10 15,17.6 2.4,10" fill="#ffdf00"/>' +
          '<circle cx="15" cy="10" r="4.3" fill="#002776"/><path d="M10.9 9.1 Q15 7.9 19.2 10.6" stroke="#fff" stroke-width=".7" fill="none"/>'),
};
