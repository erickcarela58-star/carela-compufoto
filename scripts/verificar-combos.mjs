// Verifica que las páginas publicadas muestren EXACTAMENTE los combos y precios de la fuente.
//   node scripts/verificar-combos.mjs                  compara HTML <-> combos-data.json <-> línea base congelada
//   node scripts/verificar-combos.mjs --linea-base     (re)crea scripts/combos-linea-base.json desde un commit (por defecto el de origen)
//   node scripts/verificar-combos.mjs --caja <ruta>    además compara nombre y precio contra la migración SQL de la Caja
// Sale con código 1 si algo difiere.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { CATEGORIAS } from './web/categorias.mjs';
import { RAIZ, leer, leerJson, precioNumero, rd } from './web/lib.mjs';
import { generarPaginas } from './build-web.mjs';

const LINEA_BASE = path.join(RAIZ, 'scripts', 'combos-linea-base.json');
const COMMIT_ORIGEN = '65c1729'; // origin/main al empezar el rediseño
const errores = [];
const falla = (m) => errores.push(m);
const desescapar = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

function navidadDe(html) {
  const m = /const PACKAGES=(\[.*?\]);/s.exec(html);
  if (!m) throw new Error('No encontré PACKAGES en navidad/index.html');
  return JSON.parse(m[1]).map((p) => ({ id: p.id, name: p.name, price: p.price, photos: p.photos }));
}

function instantanea(combos, boda, navidad) {
  return {
    combos: Object.entries(combos).flatMap(([cat, lista]) => lista.map((c) => ({
      cat, name: c.name, precio: precioNumero(c.price), digitales: Number(/\d+/.exec(c.total_chip || '')?.[0] ?? NaN),
      items: c.items, incluye: c.incluye || '',
    }))),
    boda: Object.entries(boda.categorias).map(([cat, g]) => ({ cat, combos: g.combos.map((c) => ({ digitales: c.digitales, precios: c.precios_por_cuadro })) })),
    navidad,
  };
}

if (process.argv.includes('--linea-base')) {
  const git = (f) => execFileSync('git', ['show', `${COMMIT_ORIGEN}:${f}`], { cwd: RAIZ, encoding: 'utf8' });
  const datos = instantanea(JSON.parse(git('combos-data.json')), JSON.parse(git('combos-boda-data.json')), navidadDe(git('navidad/index.html')));
  fs.writeFileSync(LINEA_BASE, JSON.stringify({ fuente: `origin/main ${COMMIT_ORIGEN}`, ...datos }, null, 1) + '\n');
  console.log(`Línea base escrita: ${datos.combos.length} combos, ${datos.boda.reduce((n, g) => n + g.combos.length, 0)} de boda, ${datos.navidad.length} de Navidad.`);
  process.exit(0);
}

const base = JSON.parse(fs.readFileSync(LINEA_BASE, 'utf8'));
const combos = leerJson('combos-data.json');
const boda = leerJson('combos-boda-data.json');
const ahora = instantanea(combos, boda, navidadDe(leer('navidad/index.html')));

// 1) La fuente no cambió respecto a la línea base congelada
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
if (!igual(base.combos, ahora.combos)) falla('combos-data.json difiere de la línea base (' + base.fuente + ')');
if (!igual(base.boda, ahora.boda)) falla('combos-boda-data.json difiere de la línea base');
if (!igual(base.navidad, ahora.navidad)) falla('PACKAGES de navidad/index.html difiere de la línea base');

// 2) Las páginas publicadas muestran exactamente esos datos
let coinciden = 0;
for (const cat of CATEGORIAS.filter((c) => c.datosCombos)) {
  const html = leer(cat.archivo);
  const esperados = base.combos.filter((c) => c.cat === cat.datosCombos);
  const filas = [...html.matchAll(/<tr data-combo="([^"]*)" data-cat="([^"]*)" data-precio="(\d+)" data-digitales="(\d*)">(.*?)<\/tr>/gs)];
  if (filas.length !== esperados.length) falla(`${cat.archivo}: ${filas.length} filas, se esperaban ${esperados.length}`);
  for (const e of esperados) {
    const f = filas.filter((x) => desescapar(x[1]) === e.name);
    if (f.length !== 1) { falla(`${cat.archivo}: «${e.name}» aparece ${f.length} veces`); continue; }
    const [, , dcat, precio, dig, cuerpo] = f[0];
    const items = [...cuerpo.matchAll(/<li data-item="([^"]*)">/g)].map((m) => desescapar(m[1]));
    const textoPrecio = /<b class="precio">([^<]*)<\/b>/.exec(cuerpo)?.[1];
    const problemas = [];
    if (dcat !== e.cat) problemas.push(`categoría ${dcat}`);
    if (Number(precio) !== e.precio) problemas.push(`precio ${precio} != ${e.precio}`);
    if (textoPrecio !== rd(e.precio)) problemas.push(`texto de precio «${textoPrecio}» != «${rd(e.precio)}»`);
    if (Number(dig) !== e.digitales) problemas.push(`digitales ${dig} != ${e.digitales}`);
    if (!igual([...items].sort(), [...e.items].sort())) problemas.push(`items ${JSON.stringify(items)} != ${JSON.stringify(e.items)}`);
    if (e.incluye && !desescapar(html).includes(e.incluye.replace(/\.$/, ''))) problemas.push(`falta el texto «incluye»: ${e.incluye}`);
    if (!/href="https:\/\/wa\.me\/18495245620\?text=[^"]*"/.test(cuerpo) || !decodeURIComponent(/text=([^"]*)"/.exec(cuerpo)?.[1] || '').includes(e.name)) problemas.push('el botón de WhatsApp no trae el nombre del combo');
    if (problemas.length) falla(`${cat.archivo} · ${e.name}: ${problemas.join('; ')}`); else coinciden += 1;
  }
}

// 3) Bodas: cada precio por tamaño de cuadro
const htmlBoda = leer('boda.html');
let celdasBoda = 0;
for (const g of base.boda) for (const [i, c] of g.combos.entries()) {
  const fila = [...htmlBoda.matchAll(/<tr data-boda-combo="[^"]*" data-grupo="([^"]*)" data-digitales="(\d+)">(.*?)<\/tr>/gs)].filter((m) => m[1] === g.cat)[i];
  if (!fila) { falla(`boda.html: falta la fila ${i + 1} de ${g.cat}`); continue; }
  if (Number(fila[2]) !== c.digitales) falla(`boda.html ${g.cat}#${i + 1}: digitales ${fila[2]} != ${c.digitales}`);
  for (const [q, p] of Object.entries(c.precios)) {
    const m = new RegExp(`data-cuadro="${q}" data-precio="(\\d+)"><b class="precio">([^<]*)</b>`).exec(fila[3]);
    if (!m || Number(m[1]) !== p || m[2] !== rd(p)) falla(`boda.html ${g.cat}#${i + 1} cuadro ${q}: ${m ? m[1] + ' / ' + m[2] : 'sin celda'} != ${p}`);
    else celdasBoda += 1;
  }
}

// 4) Navidad: el asistente conserva sus 22 paquetes y precios (no se rehace su lógica)
if (ahora.navidad.length !== 22) falla(`Navidad: ${ahora.navidad.length} paquetes, se esperaban 22`);

// 5) Las páginas generadas son reproducibles (nadie editó los HTML a mano)
const generadas = generarPaginas();
for (const [archivo, html] of Object.entries(generadas)) {
  if (!fs.existsSync(path.join(RAIZ, archivo)) || fs.readFileSync(path.join(RAIZ, archivo), 'utf8').replace(/\r\n/g, '\n') !== html) falla(`${archivo} no coincide con build-web.mjs (ejecuta node scripts/build-web.mjs)`);
}

// 6) Opcional: Caja
const iCaja = process.argv.indexOf('--caja');
if (iCaja > 0) {
  const sql = fs.readFileSync(process.argv[iCaja + 1], 'utf8');
  const caja = new Map([...sql.matchAll(/\('dcarela', '(COMBO-[^']+)', '([^']+)', '([^']+)', (\d+),/g)].map((m) => [m[3], Number(m[4]) / 100]));
  let enCaja = 0;
  for (const c of base.combos) {
    if (!caja.has(c.name)) falla(`Caja: no existe «${c.name}»`);
    else if (caja.get(c.name) !== c.precio) falla(`Caja: «${c.name}» (${c.cat}) cuesta ${rd(caja.get(c.name))} en la Caja y ${rd(c.precio)} en la web`);
    else enCaja += 1;
  }
  console.log(`Caja: ${enCaja}/${base.combos.length} combos con el mismo nombre y precio.`);
}

const total = base.combos.length;
console.log(`Combos de combos-data.json que coinciden en las páginas: ${coinciden}/${total}`);
console.log(`Precios de boda (13 combos × 5 cuadros) que coinciden: ${celdasBoda}/${base.boda.reduce((n, g) => n + g.combos.length * 5, 0)}`);
console.log(`Paquetes de Navidad intactos: ${ahora.navidad.length}`);
if (errores.length) { console.error('\nDIFERENCIAS:\n- ' + errores.join('\n- ')); process.exit(1); }
console.log('OK: sin diferencias.');
