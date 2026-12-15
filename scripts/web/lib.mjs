// Utilidades compartidas del generador de la web pública (sin dependencias).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const SITIO = 'https://dcarelacompufoto.com';
export const VERSION_ACTIVOS = '2026121501';

// Números de WhatsApp que ya existen en la web publicada. No se inventa ninguno.
export const WA = {
  negocio: '18097575644', // línea del negocio (botones generales, igual que site.js)
  central: '18495245620', // La Central · Villa Hermosa y ventas web (los combos llegan aquí)
  plaza: '18098337809', // Plaza Artesanal
};

export const leer = (archivo) => fs.readFileSync(path.join(RAIZ, archivo), 'utf8');
export const leerJson = (archivo) => JSON.parse(leer(archivo));
export const escribir = (archivo, texto) => {
  const destino = path.join(RAIZ, archivo);
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.writeFileSync(destino, texto, 'utf8');
};

export const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** "10.050" (formato de combos-data.json) -> 10050 */
export const precioNumero = (texto) => Number(String(texto).replace(/[.,\s]/g, ''));
/** 10050 -> "RD$10,050" (un solo formato en todo el sitio) */
export const rd = (n) => 'RD$' + Number(n).toLocaleString('en-US');

export function enlaceWa(numero, mensaje) {
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
}

// ---- Fotos -------------------------------------------------------------
const cacheTamanos = new Map();

/** Lee ancho y alto de un .webp sin dependencias. */
export function tamanoWebp(rutaRelativa) {
  if (cacheTamanos.has(rutaRelativa)) return cacheTamanos.get(rutaRelativa);
  const b = fs.readFileSync(path.join(RAIZ, rutaRelativa));
  let r = null;
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
    const tipo = b.toString('ascii', 12, 16);
    if (tipo === 'VP8 ') r = { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
    else if (tipo === 'VP8L') {
      const bits = b.readUInt32LE(21);
      r = { w: (bits & 0x3fff) + 1, h: ((bits >> 14) & 0x3fff) + 1 };
    } else if (tipo === 'VP8X') r = { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
  } else if (b.toString('ascii', 1, 4) === 'PNG') {
    r = { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  }
  if (!r) throw new Error('No pude leer el tamaño de ' + rutaRelativa);
  cacheTamanos.set(rutaRelativa, r);
  return r;
}

const existe = (rel) => fs.existsSync(path.join(RAIZ, rel));

/** Variantes ya optimizadas (img/optimized-v33/<nombre>-480|960.webp). */
export function variantes(src) {
  const m = /^img\/([^/]+)\.webp$/.exec(src);
  if (!m) return null;
  const chica = `img/optimized-v33/${m[1]}-480.webp`;
  const grande = `img/optimized-v33/${m[1]}-960.webp`;
  return existe(chica) && existe(grande) ? { chica, grande } : null;
}

/**
 * <img> con width/height, srcset 480/960 y carga diferida.
 * opciones: sizes, eager (fetchpriority alta), clase
 */
export function foto(src, alt, { sizes = '(max-width:700px) 92vw, 480px', eager = false, clase = '' } = {}) {
  const { w, h } = tamanoWebp(src);
  const v = variantes(src);
  const carga = eager ? 'fetchpriority="high" decoding="async"' : 'loading="lazy" decoding="async"';
  const cls = clase ? ` class="${clase}"` : '';
  if (!v) return `<img${cls} src="${esc(src)}" width="${w}" height="${h}" alt="${esc(alt)}" ${carga}>`;
  return `<img${cls} src="${esc(v.chica)}" srcset="${esc(v.chica)} 480w, ${esc(v.grande)} 960w" sizes="${esc(sizes)}" width="${w}" height="${h}" alt="${esc(alt)}" ${carga}>`;
}
