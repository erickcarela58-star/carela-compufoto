/* Public-site Meta Pixel. No CRM or financial data is sent from this script. */
(function (w, d) {
  'use strict';
  if (w.__dcarelaPublicPixelReady) return;
  w.__dcarelaPublicPixelReady = true;
  !function (f, b, e, v, n, t, s) {
    if (f.fbq) return;
    n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
    if (!f._fbq) f._fbq = n;
    n.push = n;
    n.loaded = true;
    n.version = '2.0';
    n.queue = [];
    t = b.createElement(e);
    t.async = true;
    t.src = v;
    s = b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t, s);
  }(w, d, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  w.fbq('init', '1377359270081777');
  w.fbq('track', 'PageView');
  d.addEventListener('click', function (event) {
    var link = event.target && event.target.closest ? event.target.closest('a[href]') : null;
    if (!link || !/^https:\/\/(?:wa\.me|api\.whatsapp\.com)\//i.test(link.href)) return;
    w.fbq('track', 'Lead', { content_name: 'sitio_publico_whatsapp' });
  }, true);
})(window, document);
