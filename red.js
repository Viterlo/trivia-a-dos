/* Conexión entre los dos móviles sin cuentas ni servidor propio.
   Los datos pasan por servidores MQTT públicos y gratuitos. Se usan varios a la vez por si uno falla.
   Ofrece la misma interfaz que usa juego.js: window.claude.use('db') con doc() y collection(). */
{
const SERVIDORES = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = u => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
const deb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const lee = k => { try { return localStorage.getItem(k); } catch { return null; } };
const guarda = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

// Una sola sala para todo el mundo que abra la web: así el enlace es siempre el mismo y no hay salas que confundir.
// Como la clave está a la vista en este archivo, el cifrado solo evita que los servidores lean los datos a simple vista.
const clave = 'Hq3vT8mZr1KxW6yBd0LsNA';
if (location.hash) history.replaceState(null, '', location.pathname);

const yo = b64(crypto.getRandomValues(new Uint8Array(6)));
let docs = {}; try { docs = JSON.parse(lee('trivia-datos-' + clave)) || {}; } catch {}
const oyentes = [], clientes = []; let listo = false, base, llave;

const foto = p => { const d = docs[p]?.d; return { id: p.split('/').pop(), exists: d !== undefined, data: () => d, metadata: { fromCache: false, hasPendingWrites: false } }; };
const avisa = o => o.f(o.doc ? foto(o.p) : { docs: Object.keys(docs).filter(k => k.startsWith(o.p + '/')).map(foto), metadata: { fromCache: false } });
const cambia = p => { guarda('trivia-datos-' + clave, JSON.stringify(docs)); if (listo) oyentes.filter(o => o.doc ? o.p === p : p.startsWith(o.p + '/')).forEach(avisa); };
const nuevo = (a, b) => !b || a.rev > b.rev || (a.rev === b.rev && a.por > b.por);

async function cifra(p) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(p) }, llave, enc.encode(JSON.stringify(docs[p]))));
  const t = new Uint8Array(12 + c.length); t.set(iv); t.set(c, 12); return b64(t);
}
async function descifra(p, m) {
  const t = deb64(dec.decode(m));
  return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: t.slice(0, 12), additionalData: enc.encode(p) }, llave, t.slice(12))));
}
const envia = async (c, p) => c.publish(base + p, await cifra(p), { qos: 1, retain: true });
const arranca = () => { if (listo) return; listo = true; oyentes.forEach(avisa); };

function conecta(url) {
  const c = mqtt.connect(url, { clientId: 'tr' + b64(crypto.getRandomValues(new Uint8Array(9))), keepalive: 20, reconnectPeriod: 1500, connectTimeout: 8000, clean: true });
  clientes.push(c);
  c.on('error', () => {});
  c.on('connect', () => {
    const visto = {}; c.visto = visto;
    c.subscribe(base + '#', { qos: 1 }, e => { if (e) return;
      // Los mensajes guardados llegan justo después; luego se envía lo que a este servidor le falte
      setTimeout(() => { arranca(); for (const p in docs) if (nuevo(docs[p], visto[p])) envia(c, p); }, 900); });
  });
  c.on('message', async (t, m) => {
    const p = t.slice(base.length); if (!/^(seats|answers)\/[01]$|^game\/state$/.test(p)) return;
    try { const r = await descifra(p, m); if (typeof r?.rev !== 'number' || !r.d || typeof r.d !== 'object') return;
      if (c.visto && nuevo(r, c.visto[p])) c.visto[p] = r; if (nuevo(r, docs[p])) { docs[p] = r; cambia(p); } } catch {}
  });
}
const db = {
  doc: p => ({
    onSnapshot(f) { const o = { p, doc: true, f }; oyentes.push(o); if (listo) avisa(o); },
    async set(d) {
      const vivos = clientes.filter(c => c.connected); if (!vivos.length) throw { code: 'unavailable' };
      docs[p] = { rev: (docs[p]?.rev || 0) + 1, por: yo, d: JSON.parse(JSON.stringify(d)) }; cambia(p);
      await Promise.all(vivos.map(c => envia(c, p)));
    } }),
  collection: p => ({ onSnapshot(f) { const o = { p, f }; oyentes.push(o); if (listo) avisa(o); } })
};
document.addEventListener('visibilitychange', () => { if (!document.hidden) clientes.forEach(c => { if (!c.connected) c.reconnect(); }); });

setInterval(() => { const e = document.querySelector('#red'); if (e) { const n = clientes.filter(c => c.connected).length, t = n ? 'Conectado (' + n + ' de ' + SERVIDORES.length + ' servidores)' : 'Sin conexión, reintentando…'; if (e.textContent !== t) e.textContent = t; } }, 500);

const hecho = (async () => {
  base = 'trivia-a-dos/' + b64(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode('sala' + clave)))).slice(0, 24) + '/';
  llave = await crypto.subtle.importKey('raw', deb64(clave), 'AES-GCM', false, ['encrypt', 'decrypt']);
  SERVIDORES.forEach(conecta); return db;
})();
window.claude = { use: async n => n === 'db' ? hecho : null };

window.invitar = async boton => {
  const url = location.origin + location.pathname;
  if (navigator.share) try { await navigator.share({ title: 'Trivia a dos', text: '¿Jugamos? Entra aquí y siéntate en tu atril:', url }); return; } catch (e) { if (e?.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); boton.textContent = 'Enlace copiado'; } catch { boton.textContent = 'Copia la dirección de arriba del navegador'; }
};
}
