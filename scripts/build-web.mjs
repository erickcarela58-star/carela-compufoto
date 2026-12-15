// Genera las páginas públicas desde los datos del sitio. Uso: node scripts/build-web.mjs [--check]
//   --check  no escribe: falla si algún HTML publicado difiere de lo que generaría (sirve en CI).
import fs from 'node:fs';
import path from 'node:path';
import { CATEGORIAS } from './web/categorias.mjs';
import { RAIZ, escribir, leerJson } from './web/lib.mjs';
import { paginaAlbum } from './web/pagina-album.mjs';
import { paginaCategoria } from './web/pagina-categoria.mjs';
import { paginaContacto, paginaInicio } from './web/pagina-inicio.mjs';

export function generarPaginas() {
  const combos = leerJson('combos-data.json');
  const paginas = { 'index.html': paginaInicio(combos), 'inicio.html': paginaInicio(combos, { alterna: true }), 'contacto.html': paginaContacto(), 'album.html': paginaAlbum() };
  for (const cat of CATEGORIAS) paginas[cat.archivo] = paginaCategoria(cat, combos);
  return paginas;
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('build-web.mjs')) {
  const paginas = generarPaginas();
  const soloVerificar = process.argv.includes('--check');
  let difieren = 0;
  for (const [archivo, html] of Object.entries(paginas)) {
    const actual = fs.existsSync(path.join(RAIZ, archivo)) ? fs.readFileSync(path.join(RAIZ, archivo), 'utf8').replace(/\r\n/g, '\n') : null;
    if (actual !== html) difieren += 1;
    if (!soloVerificar) escribir(archivo, html);
  }
  if (soloVerificar) {
    if (difieren) {
      console.error(`${difieren} página(s) no coinciden con lo que genera build-web.mjs. Ejecuta: node scripts/build-web.mjs`);
      process.exit(1);
    }
    console.log(`OK: ${Object.keys(paginas).length} páginas coinciden con el generador.`);
  } else {
    console.log(`Generadas ${Object.keys(paginas).length} páginas: ${Object.keys(paginas).join(', ')}`);
  }
}
