// Página de una categoría de sesión (XV, cumpleaños, infantiles, graduaciones, embarazadas, bodas).
import { tablaCombos, tablasBoda } from './combos.mjs';
import { cierre, encabezado, head, pasos, pie, preguntas, sucursales } from './layout.mjs';
import { WA, enlaceWa, esc, foto, leerJson, precioNumero, rd } from './lib.mjs';

// La función vestidosXvWeb del CRM (crm/firebase-functions/src/index.js) descarga xv.html, busca la etiqueta
// <script src="...site.js"> y lee de ahí la lista DRESSES para armar el PDF de XV. Con type="text/plain" el navegador
// no la descarga ni la ejecuta, pero esa lectura sigue funcionando. Mientras el CRM no cambie, no quitar.
const COMPAT_VESTIDOS_CRM = '\n<script type="text/plain" src="assets/site.js?v=20261004pf1" data-compat="crm-vestidos"></script>';

const VESTIDOS = [
  ['Vestido Rojo', 'vestido_rojo', 'Un clásico intenso que resalta en cámara.'],
  ['Vestido Morado', 'vestido_morado', 'Elegante y real, para un look de gala.'],
  ['Vestido Azul', 'vestido_azul', 'Fresco y luminoso, ideal para exteriores.'],
  ['Vestido Gris', 'vestido_gris', 'Sobrio y moderno, con personalidad.'],
  ['Vestido Rosa', 'vestido_rosado', 'Dulce y romántico, el favorito de muchas.'],
  ['Vestido Azul Corto', 'vestido_azul_corto', 'Cómodo y juvenil para el 2º cambio.'],
  ['Vestido Rosa Corto', 'vestido_rosado_corto', 'Coqueto y ligero para poses divertidas.'],
];

const FOTOS_VISIBLES = 12;
const SIZES_GALERIA = '(max-width:700px) 46vw, (max-width:1100px) 31vw, 280px';

const numeroDe = (src) => Number(/_(\d+)\.webp$/.exec(src)?.[1] ?? 0);

/** Fotos aprobadas de la categoría (portfolio-data.json). Las del mismo prefijo van primero. */
export function fotosDeCategoria(cat) {
  const lista = leerJson('portfolio-data.json')
    .filter((x) => x.category === cat.clave && x.status === 'approved' && x.public !== false && x.approved !== false && x.image && !x.video)
    .map((x) => x.image)
    .filter((src) => src !== cat.hero);
  const propias = lista.filter((s) => s.startsWith(`img/${cat.prefijo}`)).sort((a, b) => numeroDe(a) - numeroDe(b));
  const otras = lista.filter((s) => !s.startsWith(`img/${cat.prefijo}`)).sort();
  return [...propias, ...otras];
}

function galeria(cat, fotos) {
  const alt = `Sesión real de ${cat.etiqueta} · D' Carela`;
  const una = (src) => `<li>${foto(src, alt, { sizes: SIZES_GALERIA })}</li>`;
  const primeras = fotos.slice(0, FOTOS_VISIBLES);
  const resto = fotos.slice(FOTOS_VISIBLES);
  return `<section class="seccion" id="portafolio"><div class="envoltorio">
  <h2 class="titulo">Sesiones ${cat.de === 'de boda' ? 'de boda' : cat.de}</h2>
  <p class="bajada">Fotos reales de nuestro estudio.</p>
  <ul class="galeria" data-categoria="${cat.clave}">${primeras.map(una).join('')}</ul>
  ${resto.length ? `<details class="mas-fotos"><summary><span class="cerrado">Ver ${resto.length} fotos más</span><span class="abierto">Ver menos fotos</span></summary><ul class="galeria">${resto.map(una).join('')}</ul></details>` : ''}
</div></section>`;
}

function vestidos() {
  const tarjetas = VESTIDOS.map(([nombre, archivo]) => `<li><a href="img/${archivo}.webp" target="_blank" rel="noopener" aria-label="${nombre}: abrir imagen completa">${foto(`img/${archivo}.webp`, `${nombre} de gala para XV años`, { sizes: '(max-width:700px) 46vw, 250px' })}</a></li>`).join('');
  return `<section class="seccion" id="vestidos"><div class="envoltorio">
  <h2 class="titulo">Elige el vestido de gala</h2>
  <p class="bajada">Todos incluidos en los combos de XV, junto con corona, cretona, tutú y maquillaje. Toca un vestido para verlo completo.</p>
  <ul class="vestidos">${tarjetas}</ul>
</div></section>`;
}

function videos(cat) {
  const archivos = [...new Set((cat.videos || []).map((v) => v.replace(/#.*$/, '')))];
  if (!archivos.length) return '';
  const items = archivos.map((v, i) => `<li><video src="${v}#t=0.1" controls playsinline preload="metadata" width="360" height="640" aria-label="Video ${i + 1} de sesiones ${cat.de}"></video></li>`).join('');
  return `<section class="seccion" id="videos"><div class="envoltorio">
  <h2 class="titulo">Momentos ${cat.de === 'de boda' ? 'de boda' : cat.de} en video</h2>
  <p class="bajada">Clips reales de nuestras sesiones.</p>
  <ul class="videos">${items}</ul>
</div></section>`;
}

function listaIncluye(texto) {
  const lista = texto.split(/\s+[—-]\s+todo incluido/i)[0].split(/,\s*/).map((s) => s.trim()).filter(Boolean);
  return `<ul class="incluye-sesion">${lista.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>`;
}

function seccionCombos(cat, combos) {
  if (cat.clave === 'boda') {
    const b = tablasBoda();
    return {
      desde: b.desde,
      cantidad: Object.values(leerJson('combos-boda-data.json').categorias).reduce((n, g) => n + g.combos.length, 0),
      html: `<section class="seccion seccion-tinte" id="combos"><div class="envoltorio"><span id="combos-groups"></span><span id="boda-grid"></span><span id="boda-pills"></span>
  <h2 class="titulo">Combos y precios de boda</h2>
  <p class="bajada">Elige la cobertura y el tamaño del cuadro. Todos los precios publicados son finales e incluyen el 18% de ITBIS.</p>
  <div class="incluye-caja"><h3>En todos los combos de boda</h3><ul class="incluye-sesion">${b.incluyeFijo.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>
  ${b.html}
</div></section>`,
    };
  }
  const t = tablaCombos(cat, combos);
  const comun = t.incluyeComun ? `<div class="incluye-caja"><h3>En todos los combos de ${cat.etiqueta}</h3><p>${esc(t.incluyeComun.replace(/\.$/, ''))}</p></div>` : '';
  return {
    desde: t.desde,
    cantidad: t.cantidad,
    html: `<section class="seccion seccion-tinte" id="combos"><div class="envoltorio"><span id="combos-groups"></span>
  <h2 class="titulo">Combos y precios de ${cat.etiqueta}</h2>
  <p class="bajada">Cada combo muestra cuántas fotos digitales, impresiones, cuadros y detalles incluye. Precios en pesos dominicanos.</p>
  ${comun}
  ${t.html}
</div></section>`,
  };
}

export function paginaCategoria(cat, combos) {
  const c = seccionCombos(cat, combos);
  const fotos = fotosDeCategoria(cat);
  const incluye = cat.clave === 'boda' ? '' : `<section class="seccion seccion-chica" id="incluye"><div class="envoltorio">
  <h2 class="titulo">${esc(cat.incl_title)}</h2>
  ${listaIncluye(cat.incl_lead)}
  <p class="nota-tabla">Todo incluido en tu sesión, sin costo extra.</p>
</div></section>`;
  const cuerpo = [
    `<section class="portada"><div class="envoltorio portada-grid">
  <div class="portada-texto">
    <h1>${esc(cat.h1)}</h1>
    <p class="entrada">${esc(cat.lead)}</p>
    <div class="acciones"><a class="boton boton-wa" href="${enlaceWa(WA.negocio, cat.waHero)}" target="_blank" rel="noopener">Reservar por WhatsApp</a><a class="boton boton-borde" href="#combos">Ver combos y precios</a></div>
    <p class="dato-portada">${c.cantidad} combos · desde ${rd(c.desde)}</p>
  </div>
  <figure class="portada-foto">${foto(cat.hero, cat.heroAlt, { eager: true, sizes: '(max-width:900px) 92vw, 520px' })}</figure>
</div></section>`,
    c.html,
    incluye,
    galeria(cat, fotos),
    cat.clave === 'xv' ? vestidos() : '',
    videos(cat),
    pasos(),
    sucursales(),
    preguntas(cat.faq),
    cierre({ titulo: cat.final_h, mensaje: cat.final_wa }),
  ].filter(Boolean).join('\n');
  return (
    head({ titulo: cat.title, descripcion: cat.desc, canonical: `/${cat.archivo}`, imagenOg: cat.ogimg, jsonld: cat.ldjson }) +
    '\n' + encabezado({ activo: cat.clave }) + '\n' + cuerpo + '\n' + pie() +
    '\n'
  ).replace('</body></html>', `<script defer src="assets/premium.js?v=2026121501"></script>${cat.clave === 'xv' ? COMPAT_VESTIDOS_CRM : ''}\n</body></html>`);
}

export { precioNumero };
