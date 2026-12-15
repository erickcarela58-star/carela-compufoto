// Álbum digital online: mismo texto que la página anterior, con el sistema nuevo.
import { CATEGORIAS } from './categorias.mjs';
import { WA, enlaceWa, foto } from './lib.mjs';
import { cierre, encabezado, head, pie } from './layout.mjs';
import { fotosDeCategoria } from './pagina-categoria.mjs';

const PASOS = [
  ['Tomamos tu sesión', 'Vienes al estudio (o vamos a tu locación) y disfrutas tu sesión. Nosotros montamos todo.'],
  ['Editamos cada foto', 'Color, piel y luz cuidados a mano. Tus mejores tomas quedan listas en calidad premium.'],
  ['Recibes tu link privado', 'Te enviamos por WhatsApp el enlace de tu álbum. Lo abres desde el celular, la tablet o la compu.'],
];
const VENTAJAS = [
  ['Todas tus fotos en un solo lugar', 'Tu galería completa, ordenada y siempre a mano.'],
  ['Descarga en alta calidad', 'Bájalas al celular o la compu cuando quieras, sin perder calidad.'],
  ['Compártelo con quien quieras', 'Un solo link para enviar a familia y amistades.'],
  ['Privado y solo tuyo', 'Solo quien tenga tu enlace puede verlo.'],
];
const MENSAJE_ALBUM = "Hola D' Carela, quiero un combo con álbum digital online 📸";
const MENSAJE_RESERVA = "Hola D' Carela, quiero reservar un combo que incluya álbum digital online 📸";
const FOTOS_EJEMPLO = 12;

export function paginaAlbum() {
  const xv = CATEGORIAS.find((c) => c.clave === 'xv');
  const fotos = fotosDeCategoria(xv).slice(0, FOTOS_EJEMPLO);
  const cuerpo = `<section class="portada"><div class="envoltorio portada-grid">
  <div class="portada-texto">
    <h1>Tu álbum digital online</h1>
    <p class="entrada">Además de tus fotos, recibes una galería privada en internet: todas tus imágenes editadas, en un solo enlace que abres desde cualquier dispositivo y compartes con quien quieras.</p>
    <div class="acciones">
      <a class="boton boton-wa" href="${enlaceWa(WA.negocio, MENSAJE_ALBUM)}" target="_blank" rel="noopener">Quiero mi álbum digital</a>
      <a class="boton boton-borde" href="#ejemplo">Ver ejemplo</a>
    </div>
    <p class="dato-portada">Incluido en tus combos</p>
  </div>
  <figure class="portada-foto">${foto(xv.hero, 'Sesión real de XV años · D\' Carela', { eager: true, sizes: '(max-width:900px) 92vw, 520px' })}</figure>
</div></section>
<section class="seccion"><div class="envoltorio">
  <h2 class="titulo">De tu sesión a tu álbum online en 3 pasos</h2>
  <ol class="pasos">
${PASOS.map(([t, d]) => `    <li><h3>${t}</h3><p>${d}</p></li>`).join('\n')}
  </ol></div></section>
<section class="seccion seccion-tinte" id="ejemplo"><div class="envoltorio"><span id="album-grid"></span>
  <h2 class="titulo">Así se ve tu galería privada</h2>
  <p class="bajada">Este es un ejemplo con fotos reales de nuestro estudio. Tu álbum tendrá tus fotos.</p>
  <ul class="galeria">${fotos.map((s) => `<li>${foto(s, 'Foto de ejemplo de un álbum digital', { sizes: '(max-width:700px) 46vw, (max-width:1100px) 31vw, 280px' })}</li>`).join('')}</ul>
</div></section>
<section class="seccion"><div class="envoltorio">
  <h2 class="titulo">Lo que incluye tu álbum</h2>
  <ul class="incluye-sesion">
${VENTAJAS.map(([t, d]) => `    <li><b>${t}</b>. ${d}</li>`).join('\n')}
  </ul></div></section>
${cierre({ titulo: 'Reserva un combo con álbum digital', mensaje: MENSAJE_RESERVA, texto: 'Reservar un combo con álbum digital' })}`;
  return (
    head({
      titulo: "Álbum digital online · D' Carela Compufoto",
      descripcion: "Tu álbum digital online de D' Carela Compufoto: una galería privada con todas tus fotos editadas, en un solo enlace.",
      canonical: '/album.html', imagenOg: 'img/logo.webp', pixel: false,
    }) + '\n' + encabezado() + '\n' + cuerpo + '\n' + pie() + '\n'
  );
}
