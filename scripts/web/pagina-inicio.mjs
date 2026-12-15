// Inicio y contacto.
import { CATEGORIAS, INICIO } from './categorias.mjs';
import { tablasBoda } from './combos.mjs';
import { cierre, encabezado, head, pasos, pie, preguntas, sucursales, MENSAJE_GENERAL } from './layout.mjs';
import { WA, enlaceWa, esc, foto, leer, precioNumero, rd } from './lib.mjs';

const FOTO_INICIO = 'img/pf_xv_4.webp';
const ALT_INICIO = 'Quinceañera con vestido rojo dentro de un marco de rosas';

/** Precio más bajo por categoría, calculado de los mismos datos de las tablas. */
function desdePorCategoria(combos) {
  const r = {};
  for (const c of CATEGORIAS) {
    r[c.clave] = c.datosCombos
      ? Math.min(...combos[c.datosCombos].map((x) => precioNumero(x.price)))
      : tablasBoda().desde;
  }
  return r;
}

/** Combos navideños publicados (se lee de la página de Navidad, sin duplicar datos). */
function desdeNavidad() {
  const m = /const PACKAGES=(\[.*?\]);/s.exec(leer('navidad/index.html'));
  return m ? Math.min(...JSON.parse(m[1]).map((p) => p.price)) : null;
}

export function paginaInicio(combos, { alterna = false } = {}) {
  const desde = desdePorCategoria(combos);
  const navidad = desdeNavidad();
  const tarjetas = CATEGORIAS.map((c) => `<li><a class="tarjeta-sesion" href="${c.archivo}">
    ${foto(c.hero, c.heroAlt, { sizes: '(max-width:700px) 92vw, (max-width:1100px) 46vw, 360px' })}
    <span class="tarjeta-texto"><b>${c.nav}</b><span>${c.subtitulo}</span><span class="tarjeta-desde">Combos desde ${rd(desde[c.clave])}</span></span></a></li>`).join('');
  const cuerpo = `<section class="portada"><div class="envoltorio portada-grid">
  <div class="portada-texto">
    <h1>Captamos tus mejores momentos</h1>
    <p class="entrada">Estudio fotográfico en La Romana. XV años, infantil, graduación, cumpleaños, embarazo y bodas. Luz, dirección y edición profesional para recuerdos que se quedan contigo para siempre.</p>
    <div class="acciones"><a class="boton boton-wa" href="${enlaceWa(WA.negocio, MENSAJE_GENERAL)}" target="_blank" rel="noopener">Reservar por WhatsApp</a><a class="boton boton-borde" href="#sesiones">Ver sesiones y precios</a></div>
  </div>
  <figure class="portada-foto">${foto(FOTO_INICIO, ALT_INICIO, { eager: true, sizes: '(max-width:900px) 92vw, 520px' })}</figure>
</div></section>
<section class="seccion seccion-tinte" id="sesiones"><div class="envoltorio"><span id="categorias"></span><span id="portafolio"></span>
  <h2 class="titulo">Una sesión para cada ocasión</h2>
  <p class="bajada">Cada categoría tiene su página con todos los combos, qué incluye cada uno y su precio.</p>
  <ul class="tarjetas-sesion">${tarjetas}</ul>
</div></section>
${navidad ? `<section class="seccion seccion-chica" id="navidad"><div class="envoltorio banda-navidad">
  <div><h2 class="titulo">Navidad 2026</h2><p>Elige tu ambiente navideño y prepara tu solicitud. Combos desde ${rd(navidad)}.</p></div>
  <a class="boton boton-borde" href="navidad/">Ver combos de Navidad</a>
</div></section>` : ''}
${pasos()}
${sucursales()}
${preguntas(INICIO.faq)}
${cierre({ titulo: '¿Lista para tu sesión?', mensaje: "Hola D' Carela, quiero reservar mi sesión 📸" })}`;
  const inicioHref = alterna ? 'inicio.html' : 'index.html';
  return (
    head({
      titulo: INICIO.title, descripcion: INICIO.desc, canonical: '/', imagenOg: INICIO.ogimg,
      jsonld: alterna ? [] : INICIO.ldjson,
    }) +
    '\n' + encabezado({ activo: 'inicio', inicioHref }) + '\n' + cuerpo + '\n' + pie({ conApps: true }) + '\n'
  );
}

export function paginaContacto() {
  const cuerpo = `<section class="portada portada-simple"><div class="envoltorio">
  <h1>Contacto</h1>
  <p class="entrada">Escríbenos por WhatsApp o visítanos en cualquiera de nuestras dos sucursales de La Romana.</p>
  <div class="acciones"><a class="boton boton-wa" href="${enlaceWa(WA.negocio, MENSAJE_GENERAL)}" target="_blank" rel="noopener">Reservar por WhatsApp</a></div>
</div></section>
<section class="seccion seccion-chica"><div class="envoltorio">
  <h2 class="titulo">Números de WhatsApp</h2>
  <dl class="telefonos">
    <div><dt>La Central · Villa Hermosa</dt><dd><a href="${enlaceWa(WA.central, MENSAJE_GENERAL)}" target="_blank" rel="noopener">849-524-5620</a></dd></div>
    <div><dt>Plaza Artesanal</dt><dd><a href="${enlaceWa(WA.plaza, MENSAJE_GENERAL)}" target="_blank" rel="noopener">809-833-7809</a></dd></div>
    <div><dt>Línea del negocio</dt><dd><a href="${enlaceWa(WA.negocio, MENSAJE_GENERAL)}" target="_blank" rel="noopener">809-757-5644</a></dd></div>
  </dl>
  <p class="nota-tabla">Instagram: <a href="https://instagram.com/dcarela_compufoto" target="_blank" rel="noopener">@dcarela_compufoto</a></p>
</div></section>
${sucursales({ titulo: 'Dónde estamos' })}`;
  return (
    head({
      titulo: "Contacto y sucursales · D' Carela Compufoto",
      descripcion: "Sucursales de D' Carela Compufoto en La Romana: La Central (Villa Hermosa) y Plaza Artesanal. Escríbenos por WhatsApp.",
      canonical: '/contacto.html', imagenOg: 'img/pf_xv_4.webp',
    }) +
    '\n' + encabezado({ activo: 'contacto' }) + '\n' + cuerpo + '\n' + pie() + '\n'
  );
}

export { esc };
