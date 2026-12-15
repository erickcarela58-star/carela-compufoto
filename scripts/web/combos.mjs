// Tablas de precios. Los datos vienen de combos-data.json / combos-boda-data.json sin tocarlos:
// el nombre, el precio y cada línea de "incluye" se copian tal cual y quedan marcados con
// atributos data-* para que scripts/verificar-combos.mjs pueda compararlos con las fuentes.
import { WA, enlaceWa, esc, leerJson, precioNumero, rd } from './lib.mjs';
import { BODA_NOMBRES } from './boda-nombres.mjs';

const GRUPOS = [
  ['completos', 'Los combos más completos', 'Todo el paquete: impresiones, cuadros, álbum y detalles, más tus fotos digitales editadas.'],
  ['clasicos', 'Combos clásicos', 'El equilibrio entre impresiones, cuadro y digitales. Los favoritos de siempre.'],
  ['digitales', 'Solo digitales', 'Para quien quiere sus fotos editadas para redes e imprimir por su cuenta.'],
  ['economicos', 'Opciones económicas', 'La entrada más accesible, con la misma calidad de estudio.'],
];

/** Misma regla de agrupación que usaba la web anterior (site.js, groupCombos). */
function agrupar(lista) {
  const g = { completos: [], clasicos: [], digitales: [], economicos: [] };
  for (const c of lista) {
    const n = c.name.toLowerCase();
    if (/eco/.test(n)) g.economicos.push(c);
    else if (/digital/.test(n)) g.digitales.push(c);
    else if (/COMPLETO/i.test(c.badge || '') || /deluxe|premium|diamante|golden|luxury|glamour|plan popi/.test(n)) g.completos.push(c);
    else g.clasicos.push(c);
  }
  return g;
}

const porPrecioDesc = (lista) => [...lista].sort((a, b) => precioNumero(b.price) - precioNumero(a.price));

/** "10 - fotos impresas 5x7" -> { cant: '10', texto: 'fotos impresas 5x7' } */
function partirLinea(raw) {
  const m = /^(\d+)\s*-\s*(.*)$/.exec(raw);
  return m ? { cant: m[1], texto: m[2] } : { cant: '', texto: raw };
}

function clasificar(raw) {
  const { texto } = partirLinea(raw);
  if (/[áa]lbum digital/i.test(texto)) return 'detalles';
  if (/impres|^fotos?\s+\d/i.test(texto)) return 'impresas';
  if (/enmarcad|cuadro|[áa]lbum\s+\d/i.test(texto)) return 'cuadros';
  return 'detalles';
}

function lineaItem(raw) {
  const { cant, texto } = partirLinea(raw);
  const contenido = /[áa]lbum digital online/i.test(texto)
    ? `<a href="album.html">${esc(texto)}</a>`
    : esc(texto);
  return `<li data-item="${esc(raw)}">${cant ? `<b>${cant}</b> ` : ''}${contenido}</li>`;
}

const vacio = '<span class="sin" aria-label="No incluye">—</span>';

function celdaLista(lista) {
  return lista.length ? `<ul class="lista-celda">${lista.map(lineaItem).join('')}</ul>` : vacio;
}

function mensajeCombo(cat, c) {
  return `Hola D' Carela, quiero reservar el combo ${c.name} de ${cat.etiqueta} (desde ${rd(precioNumero(c.price))}).`;
}

function fila(cat, c, incluyeComun) {
  const partes = { impresas: [], cuadros: [], detalles: [] };
  for (const raw of c.items || []) partes[clasificar(raw)].push(raw);
  // el álbum digital online va siempre al final de "detalles"
  partes.detalles.sort((a, b) => Number(/[áa]lbum digital/i.test(a)) - Number(/[áa]lbum digital/i.test(b)));
  const digitales = /\d+/.exec(c.total_chip || '')?.[0] ?? '';
  const precio = precioNumero(c.price);
  const destacado = /COMPLETO/i.test(c.badge || '');
  const incluyeFila = !incluyeComun && c.incluye ? `<p class="incluye-fila">Incluye ${esc(c.incluye.replace(/\.$/, ''))}</p>` : '';
  return `<tr data-combo="${esc(c.name)}" data-cat="${cat.datosCombos}" data-precio="${precio}" data-digitales="${digitales}">
  <th scope="row" class="c-combo"><span class="nombre">${esc(c.name)}</span>${destacado ? '<span class="sello">Más completo</span>' : ''}</th>
  <td class="c-digitales" data-etiqueta="Fotos digitales"><b class="num">${digitales}</b><span class="solo-lector"> fotos digitales</span></td>
  <td class="c-impresas" data-etiqueta="Impresas">${celdaLista(partes.impresas)}</td>
  <td class="c-cuadros" data-etiqueta="Cuadros y álbumes">${celdaLista(partes.cuadros)}</td>
  <td class="c-detalles" data-etiqueta="Detalles">${celdaLista(partes.detalles)}${incluyeFila}</td>
  <td class="c-precio"><div class="precio-bloque"><span class="desde">desde</span><b class="precio">${rd(precio)}</b></div><a class="boton boton-wa boton-chico" href="${enlaceWa(WA.central, mensajeCombo(cat, c))}" target="_blank" rel="noopener">Reservar por WhatsApp<span class="solo-lector"> · ${esc(c.name)}</span></a></td>
</tr>`;
}

const ENCABEZADO = `<thead><tr>
  <th scope="col">Combo</th><th scope="col">Fotos digitales</th><th scope="col">Impresas</th><th scope="col">Cuadros y álbumes</th><th scope="col">Detalles</th><th scope="col">Precio y reserva</th>
</tr></thead>`;

/** Tabla de precios de una categoría de combos-data.json. */
export function tablaCombos(cat, combos) {
  const lista = combos[cat.datosCombos] || [];
  const incluyes = new Set(lista.map((c) => c.incluye || ''));
  const incluyeComun = incluyes.size === 1 && [...incluyes][0] ? [...incluyes][0] : '';
  const cuerpo = cat.agrupar
    ? (() => {
        const g = agrupar(lista);
        return GRUPOS.filter(([k]) => g[k].length)
          .map(([k, titulo, texto]) => `<tbody class="grupo-combos" id="${cat.clave}-${k}">
<tr class="fila-grupo"><th colspan="6" scope="colgroup"><span class="grupo-titulo">${titulo}</span><span class="grupo-texto">${texto}</span></th></tr>
${porPrecioDesc(g[k]).map((c) => fila(cat, c, incluyeComun)).join('\n')}
</tbody>`)
          .join('\n');
      })()
    : `<tbody>\n${porPrecioDesc(lista).map((c) => fila(cat, c, incluyeComun)).join('\n')}\n</tbody>`;
  return {
    html: `<div class="tabla-envoltorio"><table class="tabla-precios">
<caption class="solo-lector">Combos y precios de ${cat.etiqueta}</caption>
${ENCABEZADO}
${cuerpo}
</table></div>`,
    incluyeComun,
    cantidad: lista.length,
    desde: Math.min(...lista.map((c) => precioNumero(c.price))),
  };
}

/** Tabla de bodas: filas = combos, columnas = tamaño del cuadro (precios finales con ITBIS). */
export function tablasBoda() {
  const boda = leerJson('combos-boda-data.json');
  const cabeza = boda.cuadros.map((q) => `<th scope="col">Cuadro ${q}</th>`).join('');
  const cat = { etiqueta: 'boda' };
  const bloques = Object.entries(boda.categorias).map(([clave, grupo]) => {
    const filas = grupo.combos.map((c, i) => {
      const id = BODA_NOMBRES[clave]?.[i] || { titulo: 'Historia de Boda', etiqueta: 'Experiencia nupcial', texto: '' };
      const celdas = boda.cuadros
        .map((q) => `<td class="c-precio-boda" data-etiqueta="Cuadro ${q}" data-cuadro="${q}" data-precio="${c.precios_por_cuadro[q]}"><b class="precio">${rd(c.precios_por_cuadro[q])}</b></td>`)
        .join('');
      const msg = `Hola D' Carela, quiero reservar la boda ${id.titulo} · ${c.digitales} fotos digitales (${grupo.label}). Quiero elegir el tamaño del cuadro.`;
      return `<tr data-boda-combo="${esc(id.titulo)}" data-grupo="${clave}" data-digitales="${c.digitales}">
  <th scope="row" class="c-combo"><span class="nombre">${esc(id.titulo)}</span><span class="etiqueta-fila">${esc(id.etiqueta)}</span><span class="texto-fila">${esc(id.texto)}</span></th>
  <td class="c-digitales" data-etiqueta="Fotos digitales"><b class="num">${c.digitales}</b><span class="solo-lector"> fotos digitales editadas</span></td>
  ${celdas}
  <td class="c-reservar"><a class="boton boton-wa boton-chico" href="${enlaceWa(WA.central, msg)}" target="_blank" rel="noopener">Reservar por WhatsApp<span class="solo-lector"> · ${esc(id.titulo)}</span></a></td>
</tr>`;
    });
    return `<div class="bloque-boda" id="boda-${clave}"><h3>${esc(grupo.label)}</h3>
<div class="tabla-envoltorio"><table class="tabla-precios tabla-boda">
<caption class="solo-lector">Precios de ${esc(grupo.label)} por tamaño de cuadro</caption>
<thead><tr><th scope="col">Combo</th><th scope="col">Fotos digitales</th>${cabeza}<th scope="col"><span class="solo-lector">Reservar</span></th></tr></thead>
<tbody>
${filas.join('\n')}
</tbody></table></div></div>`;
  });
  const desde = Math.min(...Object.values(boda.categorias).flatMap((g) => g.combos.map((c) => c.desde)));
  return { html: bloques.join('\n'), incluyeFijo: boda.incluye_fijo, desde, cat };
}
