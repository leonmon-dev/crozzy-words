// Dibujo del tablero y de la ficha siguiente en canvas. Todos los colores salen de los tokens del tema.
import { COLS, ROWS, VOWELS } from './config.js';
import { S } from './state.js';
import { tok, rgba } from './theme.js';
import { colStack, maxHeight } from './board.js';
import { ghostDy } from './pieces.js';
import { swipeCells } from './selection.js';

export const G = { cell: 28, dpr: 1 };
let cv, ctx, nx, nctx, wrap;

export function initRender(els) {
  cv = els.board; ctx = cv.getContext('2d');
  nx = els.next; nctx = nx.getContext('2d');
  wrap = els.wrap;
  if (window.ResizeObserver) new ResizeObserver(resize).observe(wrap);
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 150));
}

const fontFor = (px) => (tok['tile-weight'] || 700) + ' ' + px + 'px ' + (tok['tile-font'] || 'system-ui, sans-serif');

function rr(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

export function drawTile(c, x, y, s, ch, o) {
  o = o || {};
  const vow = VOWELS.includes(ch);
  const k = o.fx ? 'fx-' + o.fx : vow ? 'tile-v' : 'tile-c';   // cubo de color, vocal o consonante
  const pad = Math.max(1, s * 0.07), r = s * 0.22, lip = s * 0.07;
  c.save();
  c.translate(x + s / 2, y + s / 2);
  if (o.scale !== undefined && o.scale !== 1) c.scale(o.scale, o.scale);
  if (o.dx) c.translate(o.dx, 0);
  c.translate(-s / 2, -s / 2);
  c.globalAlpha = o.alpha === undefined ? 1 : o.alpha;
  rr(c, pad, pad + lip, s - 2 * pad, s - 2 * pad - lip, r); c.fillStyle = tok[k + '-edge']; c.fill();
  const g = c.createLinearGradient(0, pad, 0, s - pad - lip);
  g.addColorStop(0, tok[k + '-top']); g.addColorStop(1, tok[k + '-bot']);
  rr(c, pad, pad, s - 2 * pad, s - 2 * pad - lip, r); c.fillStyle = g; c.fill();
  if (o.glow) { c.lineWidth = Math.max(2, s * 0.09); c.strokeStyle = tok.signal; c.stroke(); }
  if (o.gold) {                            // cubo dorado («Fiebre del Oro»): borde dorado y destello
    rr(c, pad + s * 0.04, pad + s * 0.04, s - 2 * pad - s * 0.08, s - 2 * pad - lip - s * 0.08, r * 0.8);
    c.lineWidth = Math.max(1.5, s * 0.07); c.strokeStyle = tok.gold; c.stroke();
    c.fillStyle = tok.gold; c.beginPath();
    const sx = pad + s * 0.2, sy = pad + s * 0.2, k = s * 0.1;
    c.moveTo(sx, sy - k); c.lineTo(sx + k * 0.3, sy - k * 0.3); c.lineTo(sx + k, sy); c.lineTo(sx + k * 0.3, sy + k * 0.3);
    c.lineTo(sx, sy + k); c.lineTo(sx - k * 0.3, sy + k * 0.3); c.lineTo(sx - k, sy); c.lineTo(sx - k * 0.3, sy - k * 0.3); c.closePath(); c.fill();
  }
  if (o.fx && vow) {                       // en un cubo de color, la vocal se marca con un punto naranja
    c.beginPath(); c.arc(s - pad - s * 0.17, pad + s * 0.16, Math.max(1.5, s * 0.075), 0, Math.PI * 2);
    c.fillStyle = tok.vowel; c.fill(); c.lineWidth = Math.max(1, s * 0.03); c.strokeStyle = tok[k + '-edge']; c.stroke();
  }
  c.fillStyle = tok[k + '-ink'];
  c.font = fontFor(Math.round(s * 0.58));
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(ch.toUpperCase(), s / 2, pad + (s - 2 * pad - lip) / 2 + s * 0.04);
  c.restore();
}

// Flechita que apunta en la dirección (dx, dy).
export function arrowAt(ex, ey, dx, dy) {
  const t = G.cell * 0.2, px = -dy, py = dx;
  ctx.beginPath();
  ctx.moveTo(ex + dx * t * 0.2 + px * t, ey + dy * t * 0.2 + py * t);
  ctx.lineTo(ex + dx * t * 1.3, ey + dy * t * 1.3);
  ctx.lineTo(ex + dx * t * 0.2 - px * t, ey + dy * t * 0.2 - py * t);
  ctx.closePath(); ctx.fill();
}

// Ficha guardada («Bolsillo Táctico»), dibujada dentro del botón GUARDAR.
export function drawHold(canvas, piece) {
  if (!canvas) return;
  const dpr = G.dpr, w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  const c = canvas.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
  if (!piece) return;
  const xs = piece.cells.map((q) => q.x), ys = piece.cells.map((q) => q.y);
  const minx = Math.min(...xs), miny = Math.min(...ys), bw = Math.max(...xs) - minx + 1, bh = Math.max(...ys) - miny + 1;
  const s = Math.floor(Math.min(w / bw, h / bh, 14)), ox = (w - bw * s) / 2, oy = (h - bh * s) / 2;
  for (const q of piece.cells) drawTile(c, ox + (q.x - minx) * s, oy + (q.y - miny) * s, s, q.ch, { fx: q.fx, gold: q.gold });
}

export function drawNext() {
  if (!nx) return;
  const w = nx.clientWidth, h = nx.clientHeight;
  nctx.setTransform(G.dpr, 0, 0, G.dpr, 0, 0); nctx.clearRect(0, 0, w, h);
  const p = S.nextP;
  if (!p) return;
  const xs = p.cells.map((c) => c.x), ys = p.cells.map((c) => c.y);
  const minx = Math.min(...xs), maxx = Math.max(...xs), miny = Math.min(...ys), maxy = Math.max(...ys);
  const bw = maxx - minx + 1, bh = maxy - miny + 1;
  const s = Math.floor(Math.min(w / bw, h / bh, 17));
  const ox = (w - bw * s) / 2, oy = (h - bh * s) / 2;
  for (const c of p.cells) drawTile(nctx, ox + (c.x - minx) * s, oy + (c.y - miny) * s, s, c.ch, { fx: c.fx, gold: c.gold });
}

export function resize() {
  if (!wrap) return;
  const r = wrap.getBoundingClientRect();
  const size = Math.max(COLS * 14, Math.floor(Math.min(r.width, r.height, COLS * 60) / COLS) * COLS);
  G.cell = size / COLS;
  G.dpr = Math.min(window.devicePixelRatio || 1, 3);
  cv.style.width = size + 'px'; cv.style.height = size + 'px';
  cv.width = Math.round(size * G.dpr); cv.height = Math.round(size * G.dpr);
  ctx.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
  nx.width = Math.round(nx.clientWidth * G.dpr); nx.height = Math.round(nx.clientHeight * G.dpr);
  drawNext();
}

export function draw(ts) {
  const cell = G.cell, W = cell * COLS, H = cell * ROWS;
  const { grid, piece, busy, sw } = S;
  ctx.clearRect(0, 0, W, H);
  rr(ctx, 0, 0, W, H, 12); ctx.fillStyle = tok['cv-board']; ctx.fill();
  ctx.save(); rr(ctx, 0, 0, W, H, 12); ctx.clip();

  // columnas alternas muy tenues + cuadrícula
  for (let c = 0; c < COLS; c += 2) { ctx.fillStyle = rgba(tok['cv-grid'], 0.035); ctx.fillRect(c * cell, 0, cell, H); }
  ctx.strokeStyle = rgba(tok['cv-grid'], 0.1); ctx.lineWidth = 1; ctx.beginPath();
  for (let i = 1; i < COLS; i++) { ctx.moveTo(i * cell + 0.5, 0); ctx.lineTo(i * cell + 0.5, H); }
  for (let i = 1; i < ROWS; i++) { ctx.moveTo(0, i * cell + 0.5); ctx.lineTo(W, i * cell + 0.5); }
  ctx.stroke();

  // fila de palabras (la de abajo)
  const gy = (ROWS - 1) * cell;
  const rg = ctx.createLinearGradient(0, gy, 0, H);
  rg.addColorStop(0, rgba(tok.gold, 0.16)); rg.addColorStop(1, rgba(tok.gold, 0.06));
  ctx.fillStyle = rg; ctx.fillRect(0, gy, W, cell);
  ctx.fillStyle = rgba(tok.gold, 0.55); ctx.fillRect(0, gy, W, Math.max(1.5, cell * 0.05));

  // zona de peligro arriba
  if (maxHeight() >= ROWS - 3) {
    const a = 0.12 + 0.1 * Math.sin(ts / 150), dg = ctx.createLinearGradient(0, 0, 0, cell * 2.5);
    dg.addColorStop(0, rgba(tok.alert, a * 2)); dg.addColorStop(1, rgba(tok.alert, 0));
    ctx.fillStyle = dg; ctx.fillRect(0, 0, W, cell * 2.5);
  }

  // ficha fantasma
  if (piece && S.state === 'playing') {
    const d = ghostDy(piece);
    if (d > 0) {
      ctx.save(); ctx.setLineDash([cell * 0.14, cell * 0.12]); ctx.lineWidth = Math.max(1.5, cell * 0.06); ctx.strokeStyle = rgba(tok.signal, 0.55);
      for (const c of piece.cells) { rr(ctx, (piece.px + c.x) * cell + cell * 0.1, (piece.py + c.y + d) * cell + cell * 0.1, cell * 0.8, cell * 0.8, cell * 0.2); ctx.stroke(); }
      ctx.restore();
    }
  }

  // letras apiladas
  const p = busy ? Math.min(1, (ts - busy.t0) / busy.dur) : 0;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const g = grid[r][c]; if (!g) continue;
    const o = { fx: g.fx, gold: g.gold };
    if (busy && busy.kind === 'clear' && busy.rowSet.has(r)) o.scale = p < 0.55 ? 1 : Math.max(0, 1 - (p - 0.55) / 0.45);
    if (busy && busy.kind === 'bad' && busy.keys.has(r * COLS + c)) o.dx = Math.sin(p * 38) * cell * 0.07 * (1 - p);
    if (busy && busy.kind === 'two' && busy.keys.has(r * COLS + c)) o.scale = Math.max(0, 1 - p);
    drawTile(ctx, c * cell, r * cell, cell, g.ch, o);
  }
  // destello al romper filas
  if (busy && busy.kind === 'clear') {
    const a = (0.25 + 0.35 * Math.abs(Math.sin(p * 14))) * (1 - p * 0.6);
    ctx.fillStyle = rgba(tok['cv-flash'], a);
    for (const r of busy.rows) ctx.fillRect(0, r * cell, W, cell);
    for (const x of busy.cells) { ctx.lineWidth = Math.max(2, cell * 0.08); ctx.strokeStyle = tok.signal; rr(ctx, x.c * cell + 2, x.r * cell + 2, cell - 4, cell - 4, cell * 0.2); ctx.stroke(); }
  }
  if (busy && busy.kind === 'bad') {
    ctx.fillStyle = rgba(tok.alert, 0.5 * (1 - p));
    for (const x of busy.cells) { rr(ctx, x.c * cell + 2, x.r * cell + 2, cell - 4, cell - 4, cell * 0.2); ctx.fill(); }
  }

  // ficha activa
  if (piece && S.state !== 'menu' && S.state !== 'over') {
    for (const c of piece.cells) drawTile(ctx, (piece.px + c.x) * cell, (piece.py + c.y) * cell, cell, c.ch, { glow: true, fx: c.fx, gold: c.gold });
  }

  // selección para intercambiar
  if (S.selCol !== null && grid[ROWS - 1][S.selCol] && S.state === 'playing') {
    const pulse = 0.55 + 0.45 * Math.sin(ts / 180);
    ctx.lineWidth = Math.max(2, cell * 0.09); ctx.strokeStyle = rgba(tok.gold, 0.6 + 0.4 * pulse);
    rr(ctx, S.selCol * cell + 1.5, gy + 1.5, cell - 3, cell - 3, cell * 0.22); ctx.stroke();
  }
  // deslizamiento en curso
  if (sw && sw.moved) {
    ctx.fillStyle = rgba(tok.gold, 0.22); ctx.strokeStyle = tok.gold; ctx.lineWidth = Math.max(2, cell * 0.07);
    for (const x of swipeCells(sw)) { rr(ctx, x.c * cell + 1.5, x.r * cell + 1.5, cell - 3, cell - 3, cell * 0.2); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = tok.gold;
    if (sw.path) {
      const P = sw.path;
      ctx.save(); ctx.lineWidth = cell * 0.08; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = rgba(tok.gold, 0.6);
      ctx.beginPath(); P.forEach((x, k) => { const px = (x.c + 0.5) * cell, py = (x.r + 0.5) * cell; if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py); }); ctx.stroke(); ctx.restore();
      const h = P[P.length - 1], q = P[P.length - 2], dr = h.r - q.r, dc = h.c - q.c;
      arrowAt((h.c + 0.5) * cell + dc * cell / 2, (h.r + 0.5) * cell + dr * cell / 2, dc, dr);
    } else if (sw.axis === 'd') {
      const lft = sw.c1 >= sw.c0 ? 1 : -1;
      arrowAt((sw.c1 + 0.5 + lft * 0.5) * cell, (sw.r1 + 0.5 + sw.sr * 0.5) * cell, sw.sc / Math.SQRT2, sw.sr / Math.SQRT2);
    } else if (sw.axis === 'v') {
      const dir = sw.r1 >= sw.r0 ? 1 : -1;
      arrowAt(sw.c0 * cell + cell / 2, (sw.r1 + (dir > 0 ? 1 : 0)) * cell, 0, dir);
    } else {
      const dir = sw.c1 >= sw.c0 ? 1 : -1;
      arrowAt((sw.c1 + (dir > 0 ? 1 : 0)) * cell, sw.r0 * cell + cell / 2, dir, 0);
    }
  }

  // tiempo parado (cubo verde): marco verde que respira
  if (S.freeze > 0 && S.state === 'playing') {
    const a = 0.55 + 0.25 * Math.sin(ts / 260);
    ctx.lineWidth = Math.max(3, cell * 0.14); ctx.strokeStyle = rgba(tok['fx-green-bot'], a);
    rr(ctx, ctx.lineWidth / 2, ctx.lineWidth / 2, W - ctx.lineWidth, H - ctx.lineWidth, 12); ctx.stroke();
  }

  // partículas y puntos
  for (const q of S.parts) {
    ctx.globalAlpha = Math.max(0, 1 - q.t / q.max); ctx.fillStyle = tok[q.color] || q.color;
    const s = q.size * cell; ctx.fillRect(q.x * cell - s / 2, q.y * cell - s / 2, s, s);
  }
  ctx.globalAlpha = 1;
  for (const f of S.fx) {
    const k = f.t / f.max; ctx.globalAlpha = 1 - k * k;
    ctx.font = fontFor(Math.round(cell * 1.1)); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = Math.max(3, cell * 0.12); ctx.strokeStyle = rgba(tok.ink, 0.85); ctx.fillStyle = tok[f.color] || f.color || tok.gold;
    const x = f.x * cell, y = (f.y - k * 2.5) * cell; ctx.strokeText(f.text, x, y); ctx.fillText(f.text, x, y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}
