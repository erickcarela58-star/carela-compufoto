'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(require('node:path').join(__dirname, 'assets/pixel-dcarela.js'), 'utf8');

test('sitio público inicia el Pixel una vez y solo registra Lead al abrir WhatsApp', () => {
  const scripts = [];
  const listeners = new Map();
  const document = {
    createElement: () => ({}),
    getElementsByTagName: () => [{ parentNode: { insertBefore: (node) => scripts.push(node) } }],
    addEventListener: (name, fn) => listeners.set(name, fn),
  };
  const window = {};
  vm.runInNewContext(source, { window, document });
  vm.runInNewContext(source, { window, document });
  assert.equal(scripts.length, 1);
  assert.equal(scripts[0].src, 'https://connect.facebook.net/en_US/fbevents.js');
  assert.deepEqual([...window.fbq.queue].map((item) => [...item]), [
    ['init', '1377359270081777'], ['track', 'PageView'],
  ]);
  const click = listeners.get('click');
  click({ target: { closest: () => ({ href: 'https://dcarelacompufoto.com/xv.html' }) } });
  assert.equal(window.fbq.queue.length, 2);
  click({ target: { closest: () => ({ href: 'https://wa.me/18097575644' }) } });
  assert.equal(window.fbq.queue.length, 3);
  assert.equal(window.fbq.queue[2][1], 'Lead');
});

test('las ocho páginas públicas cargan el mismo Pixel', () => {
  for (const file of ['index.html', 'xv.html', 'cumple.html', 'infantil.html', 'graduacion.html', 'embarazadas.html', 'boda.html']) {
    assert.match(fs.readFileSync(require('node:path').join(__dirname, file), 'utf8'), /<script defer src="assets\/pixel-dcarela\.js\?v=1"><\/script>/, file);
  }
  assert.match(fs.readFileSync(require('node:path').join(__dirname, 'navidad/index.html'), 'utf8'), /<script defer src="\.\.\/assets\/pixel-dcarela\.js\?v=1"><\/script>/);
});
