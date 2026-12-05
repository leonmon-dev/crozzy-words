// Aplica el .env al proyecto (sin dependencias). Se ejecuta con `npm run shield` o como build en Vercel.
//   SHIELD=true   (por defecto) activa el blindaje anti-scraping
//   SHIELD=false  lo desactiva
// Una variable de entorno SHIELD (por ejemplo, la de Vercel) tiene prioridad sobre el archivo .env.
//
// Escribe: js/env.js · el bloque <!--shield:begin/end--> de index.html · vercel.json
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const at = (p) => join(root, p);

function readDotEnv() {
  const out = {};
  if (!existsSync(at('.env'))) return out;
  for (const line of readFileSync(at('.env'), 'utf8').split(/\r?\n/)) {
    if (line.trim().startsWith('#')) continue;
    const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
  return out;
}

const env = readDotEnv();
const raw = process.env.SHIELD !== undefined ? process.env.SHIELD : env.SHIELD;
const on = !/^(0|false|off|no|disabled?)$/i.test(String(raw ?? 'true').trim());

// 1) js/env.js
writeFileSync(at('js/env.js'),
  '// Generado por scripts/apply-env.mjs a partir de .env. No editar a mano.\n' +
  `export const SHIELD = ${on};\n`);

// 2) index.html: metaetiquetas de no indexación + carga del módulo (solo si está activo)
const BLOCK_ON =
  '<!--shield:begin-->\n' +
  '<meta name="robots" content="noindex, nofollow, noarchive, nosnippet, noimageindex, notranslate">\n' +
  '<meta name="googlebot" content="noindex, nofollow, noarchive, nosnippet">\n' +
  '<meta name="referrer" content="no-referrer">\n' +
  '<script type="module" src="js/shield.js"></script>\n' +
  '<!--shield:end-->';
const html = readFileSync(at('index.html'), 'utf8');
const re = /<!--shield:begin-->[\s\S]*?<!--shield:end-->/;
if (!re.test(html)) throw new Error('index.html no tiene el bloque <!--shield:begin--> … <!--shield:end-->');
writeFileSync(at('index.html'), html.replace(re, on ? BLOCK_ON : '<!--shield:begin-->\n<!--shield:end-->'));

// 3) vercel.json: reglas de servidor (rutas bloqueadas, bots, cabeceras)
const UA = 'googlebot|bingbot|baiduspider|yandex|duckduckbot|slurp|facebookexternalhit|semrush|ahrefs|mj12bot|dotbot|petalbot|' +
  'bytespider|gptbot|ccbot|claudebot|anthropic-ai|perplexitybot|amazonbot|applebot|crawler|spider|scrapy|curl|wget|' +
  'python-requests|python-urllib|aiohttp|httpx|httpie|libwww|okhttp|axios|node-fetch|go-http-client|java/|headlesschrome|' +
  'phantomjs|selenium|puppeteer|playwright|httrack|webcopier|offline explorer';
const base = {
  $schema: 'https://openapi.vercel.sh/vercel.json',
  buildCommand: 'node scripts/apply-env.mjs',
  outputDirectory: '.',
};
const shieldRoutes = [
  // Nada de robots.txt, mapas del sitio ni archivos de metadatos: 404.
  { src: '/(robots\\.txt|sitemap[^/]*\\.xml|humans\\.txt|ads\\.txt|security\\.txt|\\.well-known/.*)', status: 404 },
  // Archivos del repositorio que no son parte del juego.
  { src: '/(scripts/.*|package\\.json|vercel\\.json|README\\.md|\\.env.*|\\.git.*)', status: 404 },
  // Rastreadores y clientes de línea de comandos conocidos.
  { src: '/(.*)', has: [{ type: 'header', key: 'user-agent', value: `(?i).*(${UA}).*` }], status: 403 },
  // Peticiones sin User-Agent.
  { src: '/(.*)', missing: [{ type: 'header', key: 'user-agent' }], status: 403 },
  // Código, estilos y datos: solo se sirven a la propia página. Se bloquea la navegación directa («none»),
  // las peticiones de otros sitios y los clientes que no envían Sec-Fetch-Site (curl, scripts).
  { src: '/(js|css|data)/.*', has: [{ type: 'header', key: 'sec-fetch-site', value: '(none|cross-site|same-site)' }], status: 403 },
  { src: '/(js|css|data)/.*', missing: [{ type: 'header', key: 'sec-fetch-site' }], status: 403 },
  // Cabeceras para todas las respuestas.
  { src: '/(.*)', continue: true, headers: {
    'X-Robots-Tag': 'noindex, nofollow, noarchive, nosnippet, noimageindex',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
  } },
  { handle: 'filesystem' },
];
writeFileSync(at('vercel.json'), JSON.stringify(on ? { ...base, routes: shieldRoutes } : base, null, 2) + '\n');

console.log(`[shield] ${on ? 'ACTIVADO' : 'DESACTIVADO'} (${raw === undefined ? 'valor por defecto' : 'SHIELD=' + raw})`);
