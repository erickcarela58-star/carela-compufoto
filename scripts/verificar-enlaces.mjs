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

// Archivos de SEO y dominio que no deben cambiar respecto al origen
const ORIGEN = '65c1729';
for (const f of ['robots.txt', 'CNAME', '_headers', '_redirects']) {
  try { execFileSync('git', ['diff', '--quiet', ORIGEN, '--', f], { cwd: RAIZ }); } catch { falla(f, 'cambió respecto a origin/main'); }
}
const mapa = leer('sitemap.xml');
const antes = execFileSync('git', ['show', `${ORIGEN}:sitemap.xml`], { cwd: RAIZ, encoding: 'utf8' });
for (const u of antes.match(/<loc>[^<]+<\/loc>/g)) if (!mapa.includes(u)) falla('sitemap.xml', `se perdió ${u}`);
for (const p of PAGINAS.filter((x) => !['404.html', 'inicio.html', 'navidad/index.html', 'index.html'].includes(x))) if (!mapa.includes(`/${p}</loc>`)) falla('sitemap.xml', `falta ${p}`);

console.log(`Páginas revisadas: ${PAGINAS.length} · referencias internas: ${internos} · enlaces de WhatsApp: ${wa}`);
if (errores.length) { console.error('\nFALLOS:\n- ' + errores.join('\n- ')); process.exit(1); }
console.log('OK: sin enlaces rotos, números de WhatsApp correctos.');
