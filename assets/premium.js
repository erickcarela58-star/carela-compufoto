/* D' Carela · premium.js
   Único comportamiento propio: suma a la galería de cada categoría las fotos que el equipo sube
   desde el CRM (Configuración → Portafolio de la web). Si el servicio no contesta, la página
   queda tal cual con sus fotos de siempre. No toca precios, combos ni enlaces. */
(function () {
  'use strict';
  var galeria = document.querySelector('ul.galeria[data-categoria]');
  if (!galeria) return;
  var categoria = galeria.getAttribute('data-categoria');
  var API = 'https://dcarela-api.dcarela-compufoto.workers.dev/functions/crmPortafolio';
  var CLAVE = 'dc_pf_extra_v2';
  var VALIDA = /^https:\/\/dcarela-api\.dcarela-compufoto\.workers\.dev\/functions\/crmPortafolio\?img=pf-[a-f0-9]{24}$/;

  function agregar(items) {
    if (!Array.isArray(items)) return;
    var vistas = {};
    Array.prototype.forEach.call(document.querySelectorAll('ul.galeria img'), function (im) { vistas[im.currentSrc || im.src] = 1; });
    var nuevas = items.filter(function (it) {
      return it && it.categoria === categoria && typeof it.url === 'string' && VALIDA.test(it.url) && !vistas[it.url];
    }).slice(0, 12);
    // las del CRM llegan con las más nuevas primero y van al principio de la galería
    nuevas.reverse().forEach(function (it) {
      var li = document.createElement('li');
      var img = document.createElement('img');
      img.src = it.url;
      img.alt = 'Sesión real · D’ Carela';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.width = 800; img.height = 1000;
      li.appendChild(img);
      galeria.insertBefore(li, galeria.firstChild);
    });
  }

  var copia = null;
  try { copia = JSON.parse(localStorage.getItem(CLAVE) || 'null'); } catch (e) { copia = null; }
  if (copia && Array.isArray(copia.items)) agregar(copia.items);

  fetch(API, { cache: 'no-cache' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      if (!d || !Array.isArray(d.items)) return;
      try { localStorage.setItem(CLAVE, JSON.stringify({ t: Date.now(), items: d.items.slice(0, 400) })); } catch (e) { /* sin espacio: se ignora */ }
      if (!copia) agregar(d.items);
    })
    .catch(function () { /* sin red: la galería se queda como está */ });
})();
