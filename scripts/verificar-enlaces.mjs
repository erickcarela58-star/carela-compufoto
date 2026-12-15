// Recorre las páginas públicas y comprueba: enlaces y recursos internos, anclas, números de WhatsApp,
// píxel, canonical, JSON-LD y que no queden frases sin prueba. Sale con código 1 si algo falla.
//   node scripts/verificar-enlaces.mjs
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { RAIZ } from './web/lib.mjs';

const PAGINAS = ['index.html', 'inicio.html', 'contacto.html', 'album.html', 'xv.html', 'cumple.html', 'infantil.html', 'graduacion.html', 'embarazadas.html', 'boda.html', 'navidad/index.html', '404.html'];
const SIN_PIXEL = new Set(['album.html', '404.html']);
const NUMEROS = { '18495245620': 'La Central y ventas web', '18097575644': 'línea del negocio', '18098337809': 'Plaza Artesanal' };
const PROHIBIDAS = [/cientos de familias/i, /cupos limitados/i, /cupos por semana/i, /\+\s*15 años/i, /entrega r[aá]pida/i];
const ORIGEN = '65c1729';
const errores = [];
const falla = (pag, m) => errores.push(`${pag}: ${m}`);
let internos = 0, wa = 0;

const leer = (r) => fs.readFileSync(path.join(RAIZ, r), 'utf8');
const idsDe = (html) => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
const des = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"');

function resolver(pagina, valor) {
  const limpio = des(valor).split('#')[0].split('?')[0];
  return path.posix.normalize(path.posix.join(path.posix.dirname(pagina), decodeURI(limpio)));
}

function revisarReferencia(pagina, html, ids, valor, etiqueta) {
  const v = des(valor.trim());
  if (v.includes('${')) return; // plantilla de JavaScript, se revisa por nombre de archivo
  if (!v || /^(mailto:|tel:|data:|javascript:)/.test(v)) return;
  if (/^https?:\/\//.test(v) || v.startsWith('//')) return;
  internos += 1;
  if (v.startsWith('#')) { if (v.length > 1 && !ids.has(v.slice(1))) falla(pagina, `ancla ${v} sin destino (${etiqueta})`); return; }
  const destino = resolver(pagina, v);
  if (!fs.existsSync(path.join(RAIZ, destino))) { falla(pagina, `${etiqueta} roto: ${v}`); return; }
  const ancla = v.split('#')[1];
  if (ancla && destino.endsWith('.html') && !idsDe(leer(destino)).has(ancla)) falla(pagina, `ancla #${ancla} no existe en ${destino}`);
}

function revisarWa(pagina, etiquetaA, href) {
  const m = /^https:\/\/wa\.me\/(\d+)(?:\?text=(.*))?$/.exec(des(href));
  if (!m) { falla(pagina, `enlace de WhatsApp mal formado: ${href}`); return; }
  wa += 1;
  if (!NUMEROS[m[1]]) falla(pagina, `número de WhatsApp no permitido: ${m[1]}`);
  if (m[2] !== undefined) {
    let texto; try { texto = decodeURIComponent(m[2]); } catch { falla(pagina, `mensaje mal codificado: ${href}`); return; }
    if (!/^Hola/.test(texto)) falla(pagina, `mensaje inesperado: ${texto}`);
    if (/data-combo|data-boda/.test(etiquetaA)) {
      const nombre = /data-(?:combo|boda-combo)="([^"]+)"/.exec(etiquetaA)?.[1];
      if (nombre && !texto.includes(des(nombre))) falla(pagina, `el mensaje no lleva el nombre del combo ${nombre}`);
      if (m[1] !== '18495245620') falla(pagina, `combo ${nombre} va a ${m[1]}, debía ir al 18495245620`);
    }
  }
}

for (const pagina of PAGINAS) {
  if (!fs.existsSync(path.join(RAIZ, pagina))) { falla(pagina, 'no existe'); continue; }
  const html = leer(pagina);
  const ids = idsDe(html);
  for (const m of html.matchAll(/<a\b([^>]*)>/g)) {
    const hr = /\shref="([^"]*)"/.exec(m[1]);
    if (!hr) { falla(pagina, `<a> sin href: ${m[0].slice(0, 100)}`); continue; }
    if (hr[1].startsWith('https://wa.me/')) revisarWa(pagina, m[1], hr[1]); else revisarReferencia(pagina, html, ids, hr[1], 'enlace');
  }
  for (const m of html.matchAll(/<(?:img|source|video|script|link|iframe)\b[^>]*?\s(?:src|href|poster)="([^"]*)"/g)) revisarReferencia(pagina, html, ids, m[1], 'recurso');
  for (const m of html.matchAll(/\ssrcset="([^"]*)"/g)) for (const parte of m[1].split(',')) revisarReferencia(pagina, html, ids, parte.trim().split(/\s+/)[0], 'srcset');
  for (const m of html.matchAll(/<img\b[^>]*>/g)) {
    if (!/\salt="/.test(m[0])) falla(pagina, `imagen sin alt: ${m[0].slice(0, 90)}`);
    if (pagina.startsWith('navidad/')) continue; // el asistente de Navidad pone las imágenes desde JS con proporción en CSS
    if (!/\swidth="\d+"/.test(m[0]) || !/\sheight="\d+"/.test(m[0])) falla(pagina, `imagen sin width/height: ${m[0].slice(0, 90)}`);
  }
  if (pagina === 'navidad/index.html') for (const m of html.matchAll(/assets\/([\w.-]+\.(?:webp|png|jpg))/g)) revisarReferencia(pagina, html, ids, 'assets/' + m[1], 'recurso (JS)');
  if (!/<link rel="canonical" href="https:\/\/dcarelacompufoto\.com\//.test(html) && pagina !== '404.html' && pagina !== 'navidad/index.html') falla(pagina, 'sin canonical');
  for (const m of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) { try { JSON.parse(m[1]); } catch { falla(pagina, 'JSON-LD inválido'); } }
  const pixel = pagina.startsWith('navidad/') ? '<script defer src="../assets/pixel-dcarela.js?v=1"></script>' : '<script defer src="assets/pixel-dcarela.js?v=1"></script>';
  if (!SIN_PIXEL.has(pagina) && !html.includes(pixel)) falla(pagina, 'falta la etiqueta exacta del píxel');
  const visible = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ');
  for (const re of PROHIBIDAS) if (re.test(visible)) falla(pagina, `texto sin prueba: ${re}`);
  if (!pagina.startsWith('navidad') && /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(visible.replace(/<a[^>]*wa\.me[^>]*>/g, ''))) falla(pagina, 'emoji en el contenido visible');
}

// Enlaces ENTRANTES: páginas que no se rehicieron (portafolio, apps, combos, 404, fondos...) y apuntan a las rehechas.
const REHECHAS = new Set(PAGINAS.filter((p) => p !== '404.html'));
let entrantes = 0;
for (const origen of fs.readdirSync(RAIZ).filter((f) => f.endsWith('.html') && !PAGINAS.includes(f))) {
  const html = leer(origen);
  const lista = [...html.matchAll(/(?:href|src)=["']([^"']+)["']/g)].map((m) => m[1]);
  for (const v of lista) {
    if (v.startsWith('#') || /^(mailto:|tel:|data:|javascript:)/.test(v)) continue;
    const abs = v.replace(/^https:\/\/dcarelacompufoto\.com\/?/, '');
    if (/^https?:|^\/\//.test(abs) || abs.includes('${')) continue;
    const destino = path.posix.normalize(path.posix.join('.', abs.split('#')[0].split('?')[0] || 'index.html')) || 'index.html';
    const ancla = abs.split('#')[1];
    if (!REHECHAS.has(destino === '.' ? 'index.html' : destino)) continue;
    entrantes += 1;
    if (ancla && !idsDe(leer(destino === '.' ? 'index.html' : destino)).has(ancla)) falla(origen, `enlaza a ${destino}#${ancla} y esa ancla ya no existe`);
  }
}

// Anclas que existían en origin/main y podrían estar en anuncios o mensajes ya enviados.
const SOLO_JS = new Set(['nav', 'draggrid', 'dragwrap', 'gal3d', 'exg']); // andamiaje del carrusel/arrastre y cuadrícula generada por JS
let anclas = 0;
for (const p of PAGINAS.filter((x) => !['404.html', 'navidad/index.html'].includes(x))) {
  let viejo; try { viejo = execFileSync('git', ['show', `${ORIGEN}:${p}`], { cwd: RAIZ, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { continue; }
  const ahora = idsDe(leer(p));
  for (const id of idsDe(viejo)) { if (SOLO_JS.has(id)) continue; anclas += 1; if (!ahora.has(id)) falla(p, `se perdió la ancla #${id} que existía en origin/main`); }
}

// Acoplamiento con el CRM: vestidosXvWeb lee xv.html -> <script src=...site.js> -> DRESSES para el PDF de XV.
{
  const xv = leer('xv.html');
  const m = xv.match(/<script\b[^>]*\bsrc=["']([^"']*site\.js(?:\?[^"']*)?)["'][^>]*>/i);
  if (!m) falla('xv.html', 'ya no enlaza site.js: el CRM (vestidosXvWeb) no podrá leer los vestidos');
  else {
    const js = leer('assets/site.js');
    const bloque = js.match(/\b(?:const|let|var)\s+DRESSES\s*=\s*\[([\s\S]*?)\]\s*;/);
    const enJs = bloque ? [...bloque[1].matchAll(/\['[^']+','([a-z0-9_-]+)'/gi)].map((x) => x[1]).sort() : [];
    const enHtml = [...new Set([...xv.matchAll(/img\/(vestido_[a-z_]+)\.webp/g)].map((x) => x[1]))].sort();
    if (!enJs.length || enJs.join() !== enHtml.join()) falla('xv.html', `vestidos de la página (${enHtml.length}) distintos a DRESSES de site.js (${enJs.length})`);
    if (/<script(?![^>]*type="text\/plain")[^>]*site\.js/.test(xv)) falla('xv.html', 'site.js no debe ejecutarse en la página nueva');
  }
}

// Archivos de SEO y dominio que no deben cambiar respecto al origen
for (const f of ['robots.txt', 'CNAME', '_headers', '_redirects']) {
  try { execFileSync('git', ['diff', '--quiet', ORIGEN, '--', f], { cwd: RAIZ }); } catch { falla(f, 'cambió respecto a origin/main'); }
}
const mapa = leer('sitemap.xml');
const antes = execFileSync('git', ['show', `${ORIGEN}:sitemap.xml`], { cwd: RAIZ, encoding: 'utf8' });
for (const u of antes.match(/<loc>[^<]+<\/loc>/g)) if (!mapa.includes(u)) falla('sitemap.xml', `se perdió ${u}`);
for (const p of PAGINAS.filter((x) => !['404.html', 'inicio.html', 'navidad/index.html', 'index.html'].includes(x))) if (!mapa.includes(`/${p}</loc>`)) falla('sitemap.xml', `falta ${p}`);

console.log(`Páginas revisadas: ${PAGINAS.length} · referencias internas: ${internos} · enlaces de WhatsApp: ${wa} · enlaces entrantes: ${entrantes} · anclas de origin conservadas: ${anclas}`);
if (errores.length) { console.error('\nFALLOS:\n- ' + errores.join('\n- ')); process.exit(1); }
console.log('OK: sin enlaces rotos, números de WhatsApp correctos.');
