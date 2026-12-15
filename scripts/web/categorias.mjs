// Categorías de sesión: textos que ya estaban publicados + la foto principal de cada una.
// La foto principal sale SIEMPRE de un archivo cuyo prefijo coincide con la categoría
// (pf_xv_ en XV, pf_cumple_ en cumpleaños...), para no mezclar categorías.
import { leerJson } from './lib.mjs';

const contenido = leerJson('scripts/web/contenido.json').paginas;

const base = [
  {
    clave: 'xv', archivo: 'xv.html', nav: 'XV Años', etiqueta: 'XV años', de: 'de XV años',
    prefijo: 'pf_xv_', datosCombos: 'xv', subtitulo: 'Vestido, corona y glamour',
    hero: 'img/pf_xv_9.webp', heroAlt: 'Quinceañera sonriendo con vestido rojo bordado y corona',
    videos: 'xv',
  },
  {
    clave: 'cumpleanos', archivo: 'cumple.html', nav: 'Cumpleaños', etiqueta: 'cumpleaños', de: 'de cumpleaños',
    prefijo: 'pf_cumple_', datosCombos: 'cumpleanos', subtitulo: 'Cualquier edad',
    hero: 'img/pf_cumple_17.webp', heroAlt: 'Mujer con vestido blanco sostiene un bizcocho junto a globos azules',
    videos: 'cumple', agrupar: true,
  },
  {
    clave: 'infantil', archivo: 'infantil.html', nav: 'Infantiles', etiqueta: 'infantiles', de: 'infantiles',
    prefijo: 'pf_inf_', datosCombos: 'infantil', subtitulo: 'Primer añito y temáticas',
    hero: 'img/pf_inf_35.webp', heroAlt: 'Niña con falda amarilla sentada en un barril entre globos de abejas',
    videos: null,
  },
  {
    clave: 'graduacion', archivo: 'graduacion.html', nav: 'Graduaciones', etiqueta: 'graduaciones', de: 'de graduaciones',
    prefijo: 'pf_grad_', datosCombos: 'graduacion', subtitulo: 'Toga, birrete y orgullo',
    hero: 'img/pf_grad_6.webp', heroAlt: 'Graduada con birrete y estola morada mostrando su anillo',
    videos: 'grad',
  },
  {
    clave: 'embarazadas', archivo: 'embarazadas.html', nav: 'Embarazadas', etiqueta: 'embarazadas', de: 'de embarazadas',
    prefijo: 'pf_emb_', datosCombos: 'embarazadas', subtitulo: 'Sesión de maternidad',
    hero: 'img/pf_emb_7.webp', heroAlt: 'Embarazada con vestido blanco de tul junto a una ventana',
    videos: 'emb', agrupar: true,
  },
  {
    clave: 'boda', archivo: 'boda.html', nav: 'Bodas', etiqueta: 'bodas', de: 'de boda',
    prefijo: 'pf_boda_', datosCombos: null, subtitulo: 'Civil, playa y ceremonia',
    hero: 'img/pf_boda_14.webp', heroAlt: 'Pareja de novios abrazados sobre fondo verde en el estudio',
    videos: 'boda',
  },
];

export const CATEGORIAS = base.map((c) => ({ ...c, ...contenido[c.clave] }));
export const INICIO = contenido.inicio;
export const porClave = (clave) => CATEGORIAS.find((c) => c.clave === clave);
