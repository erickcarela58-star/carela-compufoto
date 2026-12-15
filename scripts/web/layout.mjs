// Piezas comunes: <head>, encabezado, pie, sucursales, preguntas y cierre.
import { CATEGORIAS } from './categorias.mjs';
import { SITIO, VERSION_ACTIVOS, WA, enlaceWa, esc, foto } from './lib.mjs';

const FUENTES =
  'https://fonts.googleapis.com/css2?family=Montserrat:wght@600;700;800&family=Roboto:wght@400;500;700&display=swap';

export const MENSAJE_GENERAL = "Hola D' Carela, quiero reservar una sesión 📸";

export function head({ titulo, descripcion, canonical, imagenOg, jsonld = [], raiz = '', robots = '', pixel = true }) {
  const ld = jsonld.map((j) => `<script type="application/ld+json">${j}</script>`).join('\n');
  const url = canonical.startsWith('http') ? canonical : SITIO + canonical;
  const og = imagenOg.startsWith('http') ? imagenOg : SITIO + '/' + imagenOg.replace(/^\//, '');
  return `<!doctype html>
<html lang="es"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Cache-Control" content="no-cache, must-revalidate">${robots ? `\n<meta name="robots" content="${robots}">` : ''}
<title>${esc(titulo)}</title>
<meta name="theme-color" content="#ffffff">
<meta name="description" content="${esc(descripcion)}">
<link rel="icon" type="image/webp" href="${raiz}img/logo.webp">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="D' Carela Compufoto">
<meta property="og:url" content="${esc(url)}">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(descripcion)}">
<meta property="og:image" content="${esc(og)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(titulo)}">
<meta name="twitter:description" content="${esc(descripcion)}">
<meta name="twitter:image" content="${esc(og)}">${ld ? '\n' + ld : ''}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="${FUENTES}" rel="stylesheet">
<link rel="stylesheet" href="${raiz}assets/premium.css?v=${VERSION_ACTIVOS}">
${pixel ? `<script defer src="${raiz}assets/pixel-dcarela.js?v=1"></script>\n` : ''}</head>`;
}

function navegacion(activo, raiz, inicioHref) {
  const items = [['Inicio', inicioHref, 'inicio'], ...CATEGORIAS.map((c) => [c.nav, raiz + c.archivo, c.clave])];
  return items
    .map(([t, h, k]) => `<a href="${h}"${k === activo ? ' aria-current="page"' : ''}>${t}</a>`)
    .join('');
}

export function encabezado({ activo = '', raiz = '', inicioHref = null } = {}) {
  const inicio = inicioHref || raiz + 'index.html';
  const nav = navegacion(activo, raiz, inicio);
  return `<body>
<a class="saltar" href="#contenido">Saltar al contenido</a>
<header class="cabecera"><div class="barra envoltorio">
  <a class="marca" href="${inicio}"><img src="${raiz}img/logo.webp" width="401" height="405" alt=""><span class="marca-texto"><b>D' Carela</b><small>Compufoto</small></span></a>
  <nav class="menu-escritorio" aria-label="Principal">${nav}</nav>
  <a class="boton boton-wa boton-chico" href="${enlaceWa(WA.negocio, MENSAJE_GENERAL)}" target="_blank" rel="noopener">Reservar</a>
  <details class="menu-movil"><summary>Menú</summary><nav aria-label="Principal (móvil)">${nav}<a href="${raiz}navidad/">Navidad 2026</a><a href="${raiz}contacto.html">Contacto</a></nav></details>
</div></header>
<main id="contenido">`;
}

export function pie({ raiz = '', conApps = false } = {}) {
  const sesiones = CATEGORIAS.map((c) => `<a href="${raiz}${c.archivo}">${c.nav}</a>`).join('');
  return `</main>
<footer class="pie"><div class="envoltorio pie-cols">
  <div class="pie-marca"><b>D' Carela Compufoto</b><span>La Romana, R.D. · Estudio propio</span></div>
  <div><b>Sesiones</b>${sesiones}</div>
  <div><b>Más</b><a href="${raiz}navidad/">Navidad 2026</a><a href="${raiz}album.html">Álbum digital online</a>${conApps ? `<a href="${raiz}apps.html">Aplicaciones</a>` : ''}</div>
  <div><b>Contacto</b><a href="${enlaceWa(WA.negocio, MENSAJE_GENERAL)}" target="_blank" rel="noopener">WhatsApp</a><a href="https://instagram.com/dcarela_compufoto" target="_blank" rel="noopener">@dcarela_compufoto</a><a href="${raiz}contacto.html">Sucursales y contacto</a></div>
</div><p class="envoltorio pie-legal">© D' Carela Compufoto · Todos los derechos reservados</p></footer>
</body></html>`;
}

const MENSAJE_SUC = "Hola D' Carela, quiero reservar una sesión 📸";

/** Dos sucursales con los datos y enlaces que ya estaban publicados. */
export function sucursales({ titulo = 'Nuestras sucursales', nivel = 2 } = {}) {
  const h = `h${nivel}`;
  return `<section class="seccion" id="sucursales"><div class="envoltorio">
  <${h} class="titulo">${titulo}</${h}>
  <p class="bajada">Dos ubicaciones en La Romana. ¿Prefieres tu sesión fuera del estudio? También vamos a tu locación.</p>
  <div class="sucursales">
    <article class="sucursal"><h3>La Central · Villa Hermosa</h3>
      <p>Sucursal principal. Estudio equipado con luz y fondos profesionales.</p>
      <p class="dato">Villa Hermosa 22000, La Romana · Plus Code <b>CXWM+FM</b></p>
      <div class="acciones"><a class="boton boton-wa" href="${enlaceWa(WA.central, MENSAJE_SUC)}" target="_blank" rel="noopener">WhatsApp La Central</a><a class="boton boton-borde" href="https://maps.app.goo.gl/HwabKLVeUr7czfp16" target="_blank" rel="noopener">Ver en Maps</a></div></article>
    <article class="sucursal"><h3>Plaza Artesanal</h3>
      <p>Nuestra segunda sucursal en Plaza Artesanal, La Romana.</p>
      <p class="dato">Calle Dr. Teófilo Ferry esq., La Romana 22000 · Plus Code <b>C2FJ+QX</b></p>
      <div class="acciones"><a class="boton boton-wa" href="${enlaceWa(WA.plaza, MENSAJE_SUC)}" target="_blank" rel="noopener">WhatsApp Plaza</a><a class="boton boton-borde" href="https://maps.app.goo.gl/u1TQ9NmXCeVwQxUp7" target="_blank" rel="noopener">Ver en Maps</a></div></article>
  </div></div></section>`;
}

export function preguntas(lista) {
  const items = lista
    .map(([q, a]) => `<details class="pregunta"><summary>${q}</summary><p>${a}</p></details>`)
    .join('\n');
  return `<section class="seccion" id="faq"><div class="envoltorio angosto">
  <h2 class="titulo">Antes de reservar</h2>
  <div class="preguntas">
${items}
  </div></div></section>`;
}

export function cierre({ titulo, mensaje, texto = 'Reservar por WhatsApp' }) {
  return `<section class="cierre"><div class="envoltorio">
  <h2>${titulo}</h2>
  <p>Escríbenos por WhatsApp, elegimos juntos el combo y la fecha, y con un abono dejamos tu cita apartada.</p>
  <a class="boton boton-wa" href="${enlaceWa(WA.negocio, mensaje)}" target="_blank" rel="noopener">${texto}</a>
</div></section>`;
}

/** Pasos para reservar (texto que ya existía, sin numeración decorativa). */
export function pasos() {
  return `<section class="seccion"><div class="envoltorio">
  <h2 class="titulo">Cómo reservar</h2>
  <ol class="pasos">
    <li><h3>Reservas</h3><p>Nos escribes por WhatsApp, elegimos el combo y la fecha. Con un abono queda apartada tu cita.</p></li>
    <li><h3>Sesión dirigida</h3><p>En el estudio te guiamos pose por pose. Vestuario y ambientación incluidos según tu combo.</p></li>
    <li><h3>Entrega</h3><p>Editamos con cuidado y te entregamos impresiones, cuadros y digitales listos para presumir.</p></li>
  </ol></div></section>`;
}

export { foto };
