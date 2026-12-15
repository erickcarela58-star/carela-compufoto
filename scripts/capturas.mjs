// Capturas de página completa a 1440, 768 y 390 px + revisión automática (consola, desbordes, letra pequeña).
// Uso: node scripts/capturas.mjs <carpeta-salida> [http://localhost:8765] [pagina.html ...]
// Necesita Chrome o Edge instalado (modo headless por CDP, sin dependencias).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [salida, base = 'http://localhost:8765', ...paginasArg] = process.argv.slice(2);
if (!salida) { console.error('Uso: node scripts/capturas.mjs <salida> [base] [paginas...]'); process.exit(2); }
const PAGINAS = paginasArg.length ? paginasArg : ['index.html', 'xv.html', 'cumple.html', 'infantil.html', 'graduacion.html', 'embarazadas.html', 'boda.html', 'contacto.html', 'navidad/index.html', 'album.html'];
const ANCHOS = [1440, 768, 390];
const NAVEGADORES = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium',
];
const exe = NAVEGADORES.find((p) => fs.existsSync(p));
if (!exe) { console.error('No encontré Chrome ni Edge.'); process.exit(2); }

const puerto = 9300 + Math.floor(Math.random() * 500);
const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'dc-cap-'));
const proc = spawn(exe, [`--remote-debugging-port=${puerto}`, `--user-data-dir=${perfil}`, '--headless=new', '--hide-scrollbars', '--no-first-run', '--disable-gpu', 'about:blank'], { stdio: 'ignore' });
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

async function conectar() {
  for (let i = 0; i < 50; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${puerto}/json/new?about:blank`, { method: 'PUT' });
      return await r.json();
    } catch { await dormir(200); }
  }
  throw new Error('Chrome no respondió');
}

function cliente(ws) {
  let n = 0; const esperando = new Map(); const eventos = [];
  ws.addEventListener('message', (m) => {
    const d = JSON.parse(m.data);
    if (d.id && esperando.has(d.id)) { esperando.get(d.id)(d); esperando.delete(d.id); } else if (d.method) eventos.push(d);
  });
  const enviar = (method, params = {}) => new Promise((ok, mal) => {
    const id = ++n; esperando.set(id, (d) => (d.error ? mal(new Error(method + ': ' + d.error.message)) : ok(d.result)));
    ws.send(JSON.stringify({ id, method, params }));
  });
  return { enviar, eventos };
}

const REVISION = `(() => {
  const r = { desborde: document.documentElement.scrollWidth - innerWidth, chicas: [], sinAlt: 0, rotas: [] };
  const vistos = new Set();
  document.querySelectorAll('body *').forEach((el) => {
    if (['SCRIPT','STYLE','NOSCRIPT'].includes(el.tagName)) return;
    const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return;
    const directo = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (directo && parseFloat(cs.fontSize) < 14 && !el.closest('.solo-lector')) { const k = el.tagName + '.' + el.className + ':' + cs.fontSize; if (!vistos.has(k)) { vistos.add(k); r.chicas.push(k + ' «' + el.textContent.trim().slice(0, 30) + '»'); } }
  });
  document.querySelectorAll('img').forEach((i) => { if (!i.hasAttribute('alt')) r.sinAlt++; if (i.complete && i.naturalWidth === 0 && i.currentSrc) r.rotas.push(i.currentSrc); });
  r.recortes = [...document.querySelectorAll('h1,h2,h3,p,li,a,td,th,b,span')].filter((el) => el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow !== 'visible' && getComputedStyle(el).overflowX !== 'auto').slice(0, 5).map((el) => el.tagName + '.' + el.className);
  return r;
})()`;

const informe = [];
try {
  const destino = await conectar();
  const ws = new WebSocket(destino.webSocketDebuggerUrl);
  await new Promise((ok) => ws.addEventListener('open', ok));
  const { enviar, eventos } = cliente(ws);
  await enviar('Page.enable'); await enviar('Runtime.enable'); await enviar('Log.enable'); await enviar('Network.enable');
  fs.mkdirSync(salida, { recursive: true });
  for (const pagina of PAGINAS) {
    for (const ancho of ANCHOS) {
      eventos.length = 0;
      await enviar('Emulation.setDeviceMetricsOverride', { width: ancho, height: 900, deviceScaleFactor: 1, mobile: ancho < 700 });
      await enviar('Page.navigate', { url: `${base}/${pagina}` });
      await dormir(1800);
      // recorre la página para que carguen las imágenes diferidas
      const alto = (await enviar('Page.getLayoutMetrics')).cssContentSize.height;
      for (let y = 0; y < alto; y += 700) { await enviar('Runtime.evaluate', { expression: `scrollTo(0,${y})` }); await dormir(60); }
      // solo para la captura: fuerza las imágenes diferidas y espera a que decodifiquen
      await enviar('Runtime.evaluate', { expression: `Promise.all([...document.images].map((i) => { i.loading = 'eager'; return i.decode ? i.decode().catch(() => {}) : Promise.resolve(); }))`, awaitPromise: true });
      await enviar('Runtime.evaluate', { expression: "document.querySelectorAll('.cabecera').forEach((e) => { e.style.position = 'relative'; }); scrollTo(0,0)" }); await dormir(600);
      const rev = (await enviar('Runtime.evaluate', { expression: REVISION, returnByValue: true })).result.value;
      const errores = eventos.filter((e) => (e.method === 'Runtime.exceptionThrown') || (e.method === 'Log.entryAdded' && e.params.entry.level === 'error') || (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error'))
        .map((e) => (e.params.entry?.text || e.params.exceptionDetails?.text || e.params.args?.[0]?.value || 'error') + ' ' + (e.params.entry?.url || '')).filter((t) => !/workers\.dev/.test(t));
      const fallos = eventos.filter((e) => e.method === 'Network.responseReceived' && e.params.response.status >= 400 && !/fonts\.g|facebook|workers\.dev|favicon/.test(e.params.response.url)).map((e) => e.params.response.status + ' ' + e.params.response.url);
      const h = Math.ceil((await enviar('Page.getLayoutMetrics')).cssContentSize.height);
      const shot = await enviar('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: ancho, height: Math.min(h, 16000), scale: 1 } });
      const nombre = `${pagina.replace(/[\\/]/g, '_').replace(/\.html$/, '')}-${ancho}.png`;
      fs.writeFileSync(path.join(salida, nombre), Buffer.from(shot.data, 'base64'));
      informe.push({ pagina, ancho, alto: h, ...rev, errores, fallos });
      console.log(`${nombre} alto=${h} desborde=${rev.desborde} chicas=${rev.chicas.length} rotas=${rev.rotas.length} errores=${errores.length} http>=400=${fallos.length}`);
    }
  }
  ws.close();
} finally {
  proc.kill();
  try { fs.rmSync(perfil, { recursive: true, force: true }); } catch { /* perfil en uso: se ignora */ }
}
fs.writeFileSync(path.join(salida, 'informe.json'), JSON.stringify(informe, null, 1));
const malas = informe.filter((i) => i.desborde > 0 || i.chicas.length || i.rotas.length || i.errores.length || i.fallos.length || i.sinAlt);
if (malas.length) { console.log('\nREVISAR:'); for (const m of malas) console.log(`- ${m.pagina} @${m.ancho}: desborde=${m.desborde} sinAlt=${m.sinAlt} chicas=${JSON.stringify(m.chicas)} rotas=${JSON.stringify(m.rotas)} errores=${JSON.stringify(m.errores)} http=${JSON.stringify(m.fallos)}`); process.exitCode = 1; } else console.log('\nSin hallazgos automáticos.');
process.exit(process.exitCode || 0);
