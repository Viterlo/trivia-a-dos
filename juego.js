/* Trivia a dos (versión web: red.js conecta los dos móviles). Datos compartidos (db):
   seats/0 y seats/1    {name, dev}               quién juega en cada puesto
   answers/0 y answers/1 {game, n, choice, ms}    la última respuesta de cada uno
        choice: opción (0 es la correcta, -1 sin responder); en la ronda 2, el número o null; en la final, lista de 5 opciones
   game/state           {game, set, fase, n, cell, turn, hist, extra}
        fase: 'tab' (tablero), 'num' (quién se acerca más) o 'fin' (final). n cuenta todas las preguntas.
   El resultado de cada pregunta no se guarda al momento: cada móvil lo calcula con las dos respuestas, y se suma
   al estado al pasar a la siguiente. En el tablero avanza quien tiene el turno; en el resto, cualquiera de los dos
   (los dos escribirían exactamente lo mismo). */
{
const SEGS = { tab: 25, num: 30, fin: 60 }, INTRO = { tab: 2600, num: 2600, fin: 4000 };
const PTS_CERCA = 30, PTS_CLAVADO = 20, PTS_FINAL = 50, PTS_PLENO = 50, CUANTOS = 8;
const $ = s => document.querySelector(s), app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const mem = {};
const guarda = (k, v) => { mem[k] = v; try { localStorage.setItem('trivia-' + k, v); } catch {} };
const lee = k => { if (k in mem) return mem[k]; try { return localStorage.getItem('trivia-' + k); } catch { return null; } };
const rid = () => Math.random().toString(36).slice(2, 10);
let DEV = lee('dev'); if (!DEV) guarda('dev', DEV = rid());

let db, S = null, seats = [null, null], ans = [null, null], listo = { s: 0, p: 0, a: 0 };
let numero = '', temaFin = 0, visto = '', borrador = lee('nombre') || '', confirma = false, ultSeg = '', ocupado = false, ultimo = '';

/* En solitario la partida vive solo en este móvil: no se lee ni se escribe nada compartido.
   'real' guarda lo último recibido de la partida a dos, para volver a ella al salir. */
let solo = false, botId = '', botEn = 0; const real = { S: null, seats: [null, null], ans: [null, null] };
const vuelca = () => {
  // Si empieza la partida a dos mientras alguien sentado estaba practicando, entra en ella
  if (solo && real.S?.game && real.S.game !== solo && real.seats.some(s => s?.dev === DEV)) solo = false;
  if (!solo) ({ S, seats, ans } = real);
};

/* ---------- sonido ---------- */
let mudo = lee('mudo') === '1'; FX.mudo(mudo);
const botonSon = () => $('#son').textContent = mudo ? 'Poner sonido' : 'Quitar sonido';
$('#son').onclick = () => { mudo = !mudo; guarda('mudo', mudo ? '1' : '0'); FX.mudo(mudo); FX.toque(); botonSon(); }; botonSon();

/* ---------- datos ---------- */
const aviso = t => { $('#err').textContent = t; $('#err').hidden = !t; };
async function escribe(ruta, datos) {
  if (solo) { const [c, i] = ruta.split('/'); if (c === 'game') S = datos; else (c === 'seats' ? seats : ans)[i] = datos; return true; }
  for (let i = 0; i < 2; i++) try { await db.doc(ruta).set(datos); aviso(''); return true; } catch (e) {
    if (e?.code === 'unavailable' && !i) { await new Promise(r => setTimeout(r, 600 + Math.random() * 600)); continue; }
    aviso(e?.code === 'invalid_argument' ? 'Tu cuenta puede ver el juego pero no jugar. Quien lo ha compartido tiene que invitarte como Editor.' : 'No se ha podido guardar. Comprueba la conexión y vuelve a intentarlo.');
    return false;
  }
}

/* ---------- reglas ---------- */
const mio = () => solo ? 0 : seats.findIndex(s => s && s.dev === DEV);
/* Banco de preguntas y sorteo. Quien empieza la partida sortea las preguntas y las deja en S.sel, para que sean
   las mismas en los dos móviles; S.usadas guarda las que ya han salido y pasa de una partida a la siguiente. */
const bloques = t => t.trim().split(/^== /m).filter(Boolean).map(b => { const [tema, ...l] = b.trim().split('\n'); return { tema, l }; });
const TEMAS = bloques(BANCO).map(({ tema, l }) => { const niv = []; l.forEach(x => x[0] === '#' ? niv.push([]) : niv.at(-1).push(x.split('|'))); return { tema, niv }; });
const NUMS = BANCO_NUM.trim().split('\n').map(x => { const [q, v, u] = x.split('|'); return [q, +v, u]; });
const FINALES = bloques(BANCO_FIN).map(({ tema, l }) => ({ tema, qs: l.map(x => x.split('|')) }));
// Las de la primera versión del juego ya las habían visto
const VISTAS = [...[0, 1, 2, 3, 4, 5].flatMap(t => [0, 1, 2, 3, 4].map(f => `t${t}.${f}.0`)), ...Array.from({ length: 20 }, (_, i) => 'n' + i), ...FINALES.flatMap((_, t) => [0, 1, 2].map(i => `f${t}.${i}`))];
const alAzar = l => l.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
function sorteo(antes) {
  const us = new Set(antes);
  // Saca k de un grupo sin repetir; cuando ya no quedan, olvida las usadas de ese grupo y vuelve a empezar
  const saca = (pre, total, k) => {
    const ids = alAzar(Array.from({ length: total }, (_, i) => i)), libres = ids.filter(i => !us.has(pre + i)), sale = libres.slice(0, k);
    if (sale.length < k) { ids.forEach(i => us.delete(pre + i)); sale.push(...ids.filter(i => !sale.includes(i)).slice(0, k - sale.length)); }
    sale.forEach(i => us.add(pre + i)); return sale;
  };
  // Van antes los temas con más preguntas sin usar, con algo de azar para que se mezclen
  const temas = (n, libres, k) => Array.from({ length: n }, (_, i) => [libres(i) + Math.random() * 1.6, i]).sort((a, b) => b[0] - a[0]).slice(0, k).map(x => x[1]);
  const libreT = t => TEMAS[t].niv.reduce((s, l, f) => s + l.filter((_, i) => !us.has(`t${t}.${f}.${i}`)).length / l.length, 0);
  const libreF = t => FINALES[t].qs.filter((_, i) => !us.has(`f${t}.${i}`)).length;
  const tab = temas(TEMAS.length, libreT, 6).map(t => [t, TEMAS[t].niv.map((l, f) => saca(`t${t}.${f}.`, l.length, 1)[0])]);
  const num = saca('n', NUMS.length, CUANTOS);
  const fin = temas(FINALES.length, libreF, 5).map(t => [t, saca(`f${t}.`, FINALES[t].qs.length, 1)[0]]);
  return { sel: { tab, num, fin }, usadas: [...us] };
}
const usadas = () => S?.usadas || real.S?.usadas || VISTAS;
const cats = () => S.sel ? S.sel.tab.map(([t, qs]) => [TEMAS[t].tema, qs.map((i, f) => TEMAS[t].niv[f][i])]) : PRUEBA.cats;
const seg = () => SEGS[S.fase];
function azar(semilla) {
  let h = 2166136261; for (const c of semilla) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return n => { h = Math.imul(h ^ (h >>> 13), 1540483477) >>> 0; h = (h ^ (h >>> 15)) >>> 0; return h % n; };
}
const baraja = (l, az) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = az(i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l; };
// Si los dos móviles tuvieran versiones distintas del banco, una pregunta podría no existir
const valida = s => { try { return s.tab.every(([t, q]) => q.every((i, f) => TEMAS[t].niv[f][i])) && s.num.every(i => NUMS[i]) && s.fin.every(([t, i]) => FINALES[t].qs[i]); } catch { return false; } };
const numeros = () => S.sel ? S.sel.num.map(i => NUMS[i]) : PRUEBA.num;
const finales = () => S.sel ? S.sel.fin.map(([t, i]) => ({ tema: FINALES[t].tema, q: FINALES[t].qs[i] })) : PRUEBA.fin;
const preg = cell => { const [c, f] = cell.split('-').map(Number), cat = cats()[c]; return { cat: cat[0], pts: (f + 1) * 10, q: cat[1][f] }; };
// Mismo orden de opciones en los dos móviles
const orden = clave => baraja([0, 1, 2, 3], azar(S.game + clave));
const resp = i => { const a = ans[i]; return S?.cell && a && a.game === S.game && a.n === S.n ? a : null; };
function resultado() {
  const a = [resp(0), resp(1)]; if (!a[0] || !a[1]) return null;
  if (S.fase === 'num') {
    const real = numeros()[+S.cell.slice(1)][1], d = a.map(x => x.choice === null ? Infinity : Math.abs(x.choice - real)), m = Math.min(...d);
    return { real, v: a.map(x => x.choice), p: d.map(x => x === m && m < Infinity ? PTS_CERCA + (x ? 0 : PTS_CLAVADO) : 0) };
  }
  if (S.fase === 'fin') { const ok = a.map(x => x.choice.filter(c => c === 0).length);
    return { ok, v: a.map(x => x.choice), p: ok.map(k => k * PTS_FINAL + (k === 5 ? PTS_PLENO : 0)) }; }
  const ok = a.map(x => x.choice === 0);
  const sig = ok[0] && ok[1] ? (a[0].ms === a[1].ms ? S.turn : a[0].ms < a[1].ms ? 0 : 1) : ok[0] ? 0 : ok[1] ? 1 : S.turn;
  return { cell: S.cell, c0: a[0].choice, c1: a[1].choice, sig };
}
const puntos = h => [0, 1].map(i => h.reduce((t, r) => t + (r['c' + i] === 0 ? preg(r.cell).pts : 0), 0));
const suma = r => { const h = puntos(S.fase === 'tab' && r ? [...S.hist, r] : S.hist); return h.map((x, i) => x + S.extra[i] + (S.fase !== 'tab' && r ? r.p[i] : 0)); };
const total = () => cats().reduce((t, c) => t + c[1].length, 0);

/* ---------- acciones ---------- */
const una = f => async (...a) => { if (ocupado) return; ocupado = true; try { await f(...a); } finally { ocupado = false; pinta(true); } };
const sienta = una(async i => {
  const nombre = (seats[i]?.name || borrador).trim().slice(0, 16);
  if (!nombre) { $('#nombre' + i)?.focus(); return; }
  const otro = mio();
  if (otro >= 0 && otro !== i) return;
  await escribe('seats/' + i, { name: nombre, dev: DEV });
});
const levanta = una(async () => { const i = mio(); if (i >= 0) await escribe('seats/' + i, { name: '', dev: '' }); });
const empieza = una(async set => { FX.entrar(); const u = usadas(), s = set === 'uno' ? sorteo(u) : { usadas: u }; await escribe('game/state', { ...s, game: rid(), set, fase: 'tab', n: 0, cell: '', turn: Math.random() < .5 ? 0 : 1, hist: [], extra: [0, 0] }); });
const termina = una(async () => { if (!confirma) { confirma = true; return; } confirma = false; if (solo) { solo = false; vuelca(); return; } await escribe('game/state', { usadas: usadas(), game: '', set: '', fase: 'tab', n: 0, cell: '', turn: 0, hist: [], extra: [0, 0] }); });
const elige = una(async cell => {
  const r = resultado(), hist = r ? [...S.hist, r] : S.hist, turno = r ? r.sig : S.turn;
  if (S.fase !== 'tab' || (S.cell && !r) || turno !== mio() || hist.some(x => x.cell === cell)) return;
  await escribe('game/state', { ...S, n: S.n + 1, cell, turn: turno, hist });
});
const sigue = una(async n => {
  const r = resultado(); if (!r || S.fase === 'fin' || +n !== S.n) return;
  if (S.fase === 'tab') return void await escribe('game/state', { ...S, fase: 'num', n: S.n + 1, cell: 'n0', hist: [...S.hist, r] });
  const k = +S.cell.slice(1) + 1, extra = S.extra.map((x, i) => x + r.p[i]), quedan = k < numeros().length;
  await escribe('game/state', { ...S, fase: quedan ? 'num' : 'fin', n: S.n + 1, cell: quedan ? 'n' + k : 'f', extra });
});
const inicio = () => { const k = 't', v = (lee(k) || '').split('|'), id = S.game + S.n; if (v[0] === id) return +v[1]; const t = Date.now() + INTRO[S.fase]; numero = ''; temaFin = 0; guarda(k, id + '|' + t); return t; };
const responde = una(async choice => {
  const i = mio(); if (i < 0 || !S.cell || resp(i)) return;
  if (choice !== -1 && choice !== null) FX.fijar();
  await escribe('answers/' + i, { game: S.game, n: S.n, choice, ms: Math.min(seg() * 1000, Math.max(0, Date.now() - inicio())) });
});
const pasa = una(async () => { const o = 1 - mio(); if (!resp(o)) await escribe('answers/' + o, { game: S.game, n: S.n, choice: vacia(), ms: seg() * 1000 }); });
const vacia = () => S.fase === 'num' ? null : S.fase === 'fin' ? [-1, -1, -1, -1, -1] : -1;
const leeNum = () => { const t = numero.replace(/[^0-9]/g, ''); return t ? Math.min(+t, 1e12) : null; };
const manda = () => { const v = leeNum(); if (v === null) $('#numero')?.focus(); else responde(v); };
// Respuestas de la final guardadas en este móvil hasta que se envían
const misFin = () => { const v = (lee('f') || '').split('|'); return v[0] === S.game + S.n ? JSON.parse(v[1]) : [-1, -1, -1, -1, -1]; };
const libre = (v, desde) => { for (let k = 1; k <= 5; k++) if (v[(desde + k) % 5] < 0) return (desde + k) % 5; return desde; };
function marcaFin(o) {
  const v = misFin(); if (resp(mio()) || v[temaFin] >= 0) return;
  v[temaFin] = o; guarda('f', S.game + S.n + '|' + JSON.stringify(v));
  if (v.every(x => x >= 0)) return responde(v);
  temaFin = libre(v, temaFin); pinta();
}

/* ---------- en solitario ---------- */
const practica = set => {
  if (ocupado) return;
  solo = real.S?.game || '-'; ans = [null, null]; seats = [{ name: (real.seats.find(s => s?.dev === DEV)?.name || borrador).trim().slice(0, 16) || 'Tú' }, { name: 'Máquina' }];
  return empieza(set);
};
const saltaRonda = una(async () => {
  if (!solo || S.fase === 'fin') return;
  const r = resultado(), tab = S.fase === 'tab';
  await escribe('game/state', tab ? { ...S, fase: 'num', n: S.n + 1, cell: 'n0', hist: r ? [...S.hist, r] : S.hist }
    : { ...S, fase: 'fin', n: S.n + 1, cell: 'f', extra: S.extra.map((x, i) => x + (r ? r.p[i] : 0)) });
});
function maquina() {
  if (!solo || !S?.game || ocupado) return;
  const r = resultado(), id = S.game + S.n, elegir = S.fase === 'tab' && (!S.cell || (r && visto === id)) && (r ? r.sig : S.turn) === 1;
  const contestar = S.cell && !resp(1); if (!elegir && !contestar) return;
  const clave = id + (contestar ? 'c' : 'e');
  if (botId !== clave) { botId = clave; botEn = contestar ? inicio() + (S.fase === 'fin' ? 15000 + Math.random() * 25000 : 2500 + Math.random() * 7000) : Date.now() + 1800; return; }
  if (Date.now() < botEn) return;
  if (contestar) {
    const op = () => Math.random() < .55 ? 0 : 1 + Math.floor(Math.random() * 3); let choice;
    if (S.fase === 'tab') choice = op(); else if (S.fase === 'fin') choice = [op(), op(), op(), op(), op()];
    else { const [, v, u] = numeros()[+S.cell.slice(1)]; choice = Math.round(u === 'año' ? v + (Math.random() - .5) * 30 : v * (.7 + Math.random() * .6)); }
    ans[1] = { game: S.game, n: S.n, choice, ms: Math.max(0, botEn - inicio()) };
  } else {
    const hist = r ? [...S.hist, r] : S.hist, libres = cats().flatMap((c, i) => c[1].map((_, f) => i + '-' + f)).filter(k => !hist.some(h => h.cell === k));
    if (!libres.length) return;
    S = { ...S, n: S.n + 1, cell: libres[Math.floor(Math.random() * libres.length)], turn: 1, hist };
  }
  pinta();
}

/* ---------- pantallas ---------- */
const TRAZOS = {
  globo: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 4 6 4 9s-1 6-4 9c-3-3-4-6-4-9s1-6 4-9z"/>',
  diario: '<path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 12h7M7 15h4"/>',
  movil: '<rect x="6" y="3" width="12" height="18" rx="3"/><path d="M12 14.5 9.6 12a1.5 1.5 0 0 1 2.4-1.8 1.5 1.5 0 0 1 2.4 1.800z"/>',
  idea: '<path d="M9 18h6M10 21h4M8.500 15a6 6 0 1 1 7 0c-.6.5-.8 1-.8 2h-5.400c0-1-.2-1.500-.8-2z"/>',
  nota: '<path d="M9 18V5l11-2v13"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="17.500" cy="16" r="2.500"/>',
  cine: '<rect x="3" y="9" width="18" height="11" rx="2"/><path d="m3 9 1-4 16-1 .6 3.500L3 9M8 5l1.500 3.500M14 4.500 15.500 8"/>',
  balon: '<circle cx="12" cy="12" r="9"/><path d="m12 8 3.800 2.800-1.500 4.400H9.700l-1.500-4.400zM12 3v5M20.500 9.500l-4.700 1.300M17.500 19l-3.200-3.800M6.500 19l3.200-3.800M3.500 9.500l4.700 1.300"/>',
  comida: '<path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21v-7M17 14c-2 0-3-2-3-5s1-6 3-6 3 3 3 6-1 5-3 5z"/>',
  mando: '<path d="M7 7h10a5 5 0 0 1 5 5.500c0 5-3 6-5 3.500l-1-1H8l-1 1c-2 2.500-5 1.500-5-3.500A5 5 0 0 1 7 7zM7 10v3M5.500 11.500h3"/><circle cx="16" cy="10.500" r=".6"/><circle cx="18" cy="12.500" r=".6"/>',
  casete: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8" cy="11" r="2"/><circle cx="16" cy="11" r="2"/><path d="M10 11h4M7 19l1-3h8l1 3"/>',
  atomo: '<circle cx="12" cy="12" r="1.300"/><ellipse cx="12" cy="12" rx="9" ry="3.800"/><ellipse cx="12" cy="12" rx="9" ry="3.800" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.800" transform="rotate(120 12 12)"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  reloj: '<path d="M6 3h12M6 21h12M7 3c0 5 3 6 5 9-2 3-5 4-5 9M17 3c0 5-3 6-5 9 2 3 5 4 5 9"/>',
  libro: '<path d="M12 6c-2-1.500-5-2-8-2v14c3 0 6 .5 8 2 2-1.500 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14"/>',
  huella: '<path d="M12 12c-3 0-5.500 3-5.500 5.500S8.500 20 12 20s5.500 0 5.500-2.500S15 12 12 12z"/><circle cx="5.500" cy="11" r="1.600"/><circle cx="9.500" cy="6.500" r="1.800"/><circle cx="14.500" cy="6.500" r="1.800"/><circle cx="18.500" cy="11" r="1.600"/>',
  diana: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  copa: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 5H3c0 4 2 5 4 5M17 5h4c0 4-2 5-4 5M12 14v4M8 21h8M9 21c0-2 1-3 3-3s3 1 3 3"/>',
  estrella: '<path d="m12 3 2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z"/>'
};
const ICONO = { 'Geografía actual': 'globo', 'Geografía': 'globo', Mapas: 'globo', Actualidad: 'diario', 'Famoseo y redes': 'movil', 'Cultura general': 'idea', 'Música actual': 'nota', 'Música': 'nota', 'Cine y series': 'cine', Cine: 'cine', Deporte: 'balon',
  'Comida y bebida': 'comida', Cocina: 'comida', 'Tecnología y videojuegos': 'mando', 'Años 2000': 'casete', 'Ciencia y naturaleza': 'atomo', Ciencia: 'atomo', 'España': 'sol', Historia: 'reloj', Calendario: 'reloj', 'Arte y libros': 'libro', Animales: 'huella' };
const svg = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${TRAZOS[n]}</svg>`;
const ico = tema => svg(ICONO[tema] || 'estrella');
const ava = i => `<span class="ava" aria-hidden="true">${seats[i]?.name ? esc([...seats[i].name][0].toUpperCase()) : '?'}</span>`;
const col = i => `style="--c:var(--p${i})"`;
const nom = i => esc(seats[i]?.name || 'Jugador ' + (i + 1));
const marcador = (p, t) => `<div class="marca">${[0, 1].map(i => `<div ${col(i)} class="${t === i ? 'turno' : ''}">${ava(i)}<span class="n">${nom(i)}</span><b class="num" data-v="${p[i]}">${p[i]}</b></div>`).join('')}</div>`;
const salir = () => `${solo && S.fase !== 'fin' ? `<button class="sec" data-a="saltaRonda">Saltar a ${S.fase === 'tab' ? 'la ronda 2' : 'la final'}</button>` : ''}<button class="link" data-a="termina">${confirma ? '¿Seguro? Toca otra vez para terminarla' : 'Terminar esta partida'}</button>`;

function sala(yo) {
  const llenos = seats.every(s => s?.name);
  const atril = i => { const s = seats[i], hay = s?.name;
    return `<div class="atril ${hay ? '' : 'vacio'}" ${col(i)}>${ava(i)}<div class="mesa">${hay ? `<strong>${nom(i)}</strong>` : ''}${
      yo === i ? '<span>Eres tú</span>' : yo >= 0 ? (hay ? '<span>En su sitio</span>' : '<span>Falta por llegar</span>')
      : hay ? `<button data-a="sienta" data-v="${i}">Soy ${nom(i)}</button>`
      : `<input id="nombre${i}" class="nombre" maxlength="16" placeholder="Tu nombre" aria-label="Tu nombre" autocomplete="off" value="${esc(borrador)}"><button data-a="sienta" data-v="${i}">Sentarme</button>`}</div></div>`; };
  const abajo = yo < 0 ? '<p class="c">Escribe tu nombre y siéntate en un atril libre. No hace falta ninguna cuenta.</p>'
    : !llenos ? '<button class="main" data-a="invita">Enviar enlace a la otra persona</button><p class="c">Esperando a que la otra persona abra el enlace y se siente en el otro atril. Entonces os saldrá a los dos el botón de empezar.</p><button class="link" data-a="levanta">Levantarme del atril</button>'
    : S?.game ? '' : `<button class="main" data-a="empieza" data-v="uno">Empezar la partida a dos</button><button class="sec" data-a="empieza" data-v="prueba">Prueba rápida a dos, 3 minutos</button><p class="c">Con que pulse uno de los dos, empieza en los dos móviles con las mismas preguntas. Tres rondas: el tablero, «¿Quién se acerca más?» y la final. Contestáis los dos a la vez. Si en el tablero acertáis los dos, puntuáis los dos y elige quien haya sido más rápido.</p><button class="link" data-a="levanta">Levantarme del atril</button>`;
  return `<section class="set"><h1>Trivia a dos</h1><div class="atriles">${atril(0)}${atril(1)}</div></section>${abajo}<p class="c" id="red"></p>${yo >= 0 ? '' : `<details class="solo"><summary>Practicar yo solo, sin la otra persona</summary><p>Contra la máquina. No es la partida a dos.</p><button class="sec" data-a="practica" data-v="prueba">Práctica corta</button><button class="sec" data-a="practica" data-v="uno">Partida completa</button><p>La completa usa el mismo banco de preguntas que la partida a dos.</p></details>`}`;
}
function tablero(hist, turno, yo) {
  const idas = new Set(hist.map(r => r.cell)), mia = turno === yo, estreno = !hist.length;
  return marcador(puntos(hist).map((x, i) => x + S.extra[i]), turno) + `${estreno ? '<p class="temario">Estos son los temas de hoy</p>' : ''}<h2 class="aviso">${mia ? 'Te toca elegir' : 'Elige ' + nom(turno)}</h2><div class="tabla ${mia ? '' : 'quieto'} ${estreno ? 'estreno' : ''}">${cats().map((c, i) =>
    `<div class="fila" style="--n:${c[1].length};--i:${i}"><span>${ico(c[0])}${esc(c[0])}</span>${c[1].map((_, f) => { const k = i + '-' + f, ida = idas.has(k), p = (f + 1) * 10;
      return `<button class="cas ${ida ? 'ida' : ''}" ${ida || !mia ? 'disabled' : ''} style="--j:${f}" data-a="elige" data-v="${k}" aria-label="${esc(c[0])}, ${p} puntos${ida ? ', ya jugada' : ''}"><span class="pts">${ida ? '' : p}</span></button>`; }).join('')}</div>`).join('')}</div>${salir()}`;
}
const barra = '<div class="barra"><i id="tiempo"></i></div>';
const intro = (i, a, b, c) => marcador(suma(null), S.fase === 'tab' ? S.turn : -1) + `<div class="intro"><div class="panel">${svg(i)}<h2>${a}</h2><div class="pts">${b}</div><p>${c}</p></div></div>`;
const espera = (yo, t0) => `<p class="c">Esperando a ${nom(1 - yo)}…</p>${Date.now() - t0 > (seg() + 15) * 1000 ? '<button class="sec" data-a="pasa">Seguir sin su respuesta</button>' : ''}`;
function pregunta(yo, r) {
  const p = preg(S.cell), mi = resp(yo), otro = resp(1 - yo), t0 = inicio();
  if (!mi && Date.now() < t0) return intro(ICONO[p.cat] || 'estrella', esc(p.cat), p.pts, 'puntos');
  const ops = orden(S.cell).map((o, n) => { const quien = r ? [0, 1].filter(i => r['c' + i] === o) : [];
    return `<button class="op ${mi?.choice === o ? 'mia' : ''} ${r ? (o ? 'tenue' : 'bien') : ''}" ${mi ? 'disabled' : ''} style="--i:${n}" data-a="responde" data-v="${o}"><span>${esc(p.q[o + 1])}</span>${quien.length ? `<span class="quien">${quien.map(i => `<i ${col(i)}>${nom(i)}</i>`).join('')}</span>` : ''}</button>`; }).join('');
  let pie;
  if (r) { const a = r.c0 === 0, b = r.c1 === 0, ult = S.hist.length + 1 === total(), m = [a, b][yo], s = [a, b][1 - yo];
    pie = `<div class="res tras"><h2>${a && b ? '¡Habéis acertado los dos!' : m ? `¡Bien! +${p.pts} para ti` : s ? `+${p.pts} para ${nom(1 - yo)}` : 'No la ha acertado nadie'}</h2><p>${ult ? 'Era la última del tablero.' : r.sig === yo ? 'La siguiente la eliges tú.' : `La siguiente la elige ${nom(r.sig)}.`}</p></div><button class="main" data-a="vista">${ult ? 'Seguir' : 'Volver al tablero'}</button>`;
  } else if (mi) pie = `<p class="c">${mi.choice < 0 ? 'Se te ha acabado el tiempo.' : 'Respuesta enviada.'}</p>` + espera(yo, t0);
  else pie = `<p class="c">${otro ? nom(1 - yo) + ' ya ha contestado.' : 'Estáis contestando a la vez.'}</p>`;
  return marcador(suma(r), S.turn) + (mi ? '' : barra) + `<section class="q"><small>${ico(p.cat)}${esc(p.cat)}, ${p.pts} puntos</small><h2>${esc(p.q[0])}</h2></section><div class="ops ${r ? 'fallo' : ''}">${ops}</div>${pie}`;
}
const cifra = (v, u) => v === null ? 'Sin respuesta' : u === 'año' ? String(v) : v.toLocaleString('es-ES', { useGrouping: 'always' });
function cerca(yo, r) {
  const k = +S.cell.slice(1), qs = numeros(), [q, , u] = qs[k], mi = resp(yo), t0 = inicio();
  if (!mi && Date.now() < t0) return intro('diana', '¿Quién se acerca más?', k + 1, `Pregunta ${k + 1} de ${qs.length}`);
  const caja = `<section class="q"><small>${svg('diana')}¿Quién se acerca más? ${k + 1} de ${qs.length}</small><h2>${esc(q)}</h2></section>`;
  if (r) { const [a, b] = r.p, ult = k + 1 === qs.length;
    return marcador(suma(r), -1) + caja + `<div class="res"><p>Respuesta correcta</p><h2 class="gordo">${cifra(r.real, u)}</h2></div><div class="cifras tras">${[0, 1].map(i => `<div ${col(i)} class="${r.p[i] ? 'gana' : ''}"><span>${nom(i)}</span><b>${cifra(r.v[i], u)}</b><span>${r.p[i] ? `+${r.p[i]} puntos` + (r.v[i] === r.real ? ', ¡clavado!' : '') : r.v[i] === null ? '0 puntos' : 'A ' + cifra(Math.abs(r.v[i] - r.real)) + ' de distancia'}</span></div>`).join('')}</div>${a && b ? '<p class="c">Igual de cerca: puntuáis los dos.</p>' : ''}<button class="main" data-a="${ult ? 'vista' : 'sigue'}" data-v="${S.n}">${ult ? 'Seguir' : 'Siguiente pregunta'}</button>${solo ? salir() : ''}`; }
  if (mi) return marcador(suma(null), -1) + caja + `<div class="res"><p>Has dicho</p><h2 class="gordo">${cifra(mi.choice, u)}</h2></div>` + espera(yo, t0);
  return marcador(suma(null), -1) + barra + caja + `<div class="numero"><input id="numero" inputmode="numeric" autocomplete="off" maxlength="15" aria-label="Tu respuesta" placeholder="Tu número" value="${esc(numero)}"><span>${u === 'año' ? 'Escribe el año' : esc(u)}</span></div><button class="main" data-a="manda">Enviar respuesta</button><p class="c">${resp(1 - yo) ? nom(1 - yo) + ' ya ha contestado.' : `${PTS_CERCA} puntos para quien más se acerque y ${PTS_CLAVADO} más si lo clava.`}</p>`;
}
function rondaFinal(yo) {
  const qs = finales(), mi = resp(yo), t0 = inicio();
  if (!mi && Date.now() < t0) return intro('copa', 'Final', '60', 'segundos para las cinco. ¡Preparados!');
  if (mi) return marcador(suma(null), -1) + `<div class="intro"><div class="panel">${svg('copa')}<h2>Has terminado la final</h2><p>Las respuestas correctas salen cuando acabéis los dos.</p></div></div>` + espera(yo, t0);
  const v = misFin(); if (v[temaFin] >= 0) temaFin = libre(v, temaFin);
  const { tema, q } = qs[temaFin];
  return `<div class="crono"><b class="num" id="seg"></b>${barra}</div><div class="temas">${qs.map((x, i) => `<button data-a="tema" data-v="${i}" class="${i === temaFin ? 'aqui' : ''}" ${v[i] >= 0 ? 'disabled' : ''}>${ico(x.tema)}${esc(x.tema)}</button>`).join('')}</div><section class="q"><small>${ico(tema)}${esc(tema)}</small><h2>${esc(q[0])}</h2></section><div class="ops">${orden('f' + temaFin).map((o, n) => `<button class="op" style="--i:${n}" data-a="marcaFin" data-v="${o}"><span>${esc(q[o + 1])}</span></button>`).join('')}</div>${v.filter(x => x < 0).length > 1 ? '<button class="sec" data-a="salta">Dejarla para luego</button>' : ''}`;
}
function paso(r, yo) {
  const a = S.fase === 'tab', p = suma(r), g = p[0] === p[1] ? -1 : p[0] > p[1] ? 0 : 1, nq = numeros().length;
  return `<section class="fin">${svg(a ? 'diana' : 'copa')}<p>${g < 0 ? 'Vais empatados' : 'Va ganando ' + nom(g)}</p><h1>${a ? '¿Quién se acerca más?' : 'La final'}</h1></section>${marcador(p, g)}<p class="c">${a
    ? `${nq} preguntas que se contestan con un número. ${PTS_CERCA} puntos para quien más se acerque y ${PTS_CLAVADO} más si lo clava.`
    : `Cinco preguntas de cinco temas al azar y un minuto para todas. Las dos personas jugáis las mismas a la vez. Podéis dejar una para luego. Cada acierto vale ${PTS_FINAL} puntos, y acertar las cinco da ${PTS_PLENO} más.`}</p><button class="main" data-a="sigue" data-v="${S.n}">${a ? 'Empezar la ronda' : 'Empezar la final'}</button><p class="c">Empieza para los dos a la vez.</p>${salir()}`;
}
function final(r, yo) {
  const p = suma(r), g = p[0] === p[1] ? -1 : p[0] > p[1] ? 0 : 1;
  return `<section class="fin gana">${svg('copa')}<p>Resultado final</p><h1>${g < 0 ? '¡Empate!' : '¡Gana ' + nom(g) + '!'}</h1></section>${marcador(p, g)}<div class="cifras">${[0, 1].map(i => `<div ${col(i)}><span>${nom(i)} en la final</span><b>${r.ok[i]} de 5</b><span>+${r.p[i]} puntos</span></div>`).join('')}</div><button class="main" data-a="empieza" data-v="${S.set}">Jugar otra vez</button><button class="sec" data-a="termina">${confirma ? 'Toca otra vez para salir' : 'Volver a los atriles'}</button><h2 class="aviso">Respuestas de la final</h2>${finales().map((x, k) => `<section class="q"><small>${ico(x.tema)}${esc(x.tema)}</small><p>${esc(x.q[0])}</p><strong>${esc(x.q[1])}</strong><div class="quien">${[0, 1].map(i => `<i ${col(i)}>${nom(i)}: ${r.v[i][k] === 0 ? 'bien' : r.v[i][k] > 0 ? 'mal' : 'sin contestar'}</i>`).join('')}</div></section>`).join('')}`;
}

function pinta() {
  if (!listo.s || !listo.p || !listo.a) return;
  const yo = mio(); let html, pant, tipo = '', datos;
  if (S?.game && (!S.extra || (S.set !== 'prueba' && !valida(S.sel)))) S = null;
  if (yo < 0 || !S?.game) { html = sala(yo); pant = 'sala'; }
  else {
    const r = resultado(), id = S.game + S.n, tab = S.fase === 'tab';
    const espera = S.cell && !r && !resp(yo) && Date.now() < inicio();
    if (S.fase === 'fin') { html = r ? final(r, yo) : rondaFinal(yo); tipo = r ? 'gana' : espera ? 'intro' : resp(yo) ? 'hecho' : 'final'; pant = tipo + id + (tipo === 'final' ? '-' + temaFin : ''); }
    else if (S.cell && !(r && visto === id)) { html = tab ? pregunta(yo, r) : cerca(yo, r); tipo = r ? (tab ? 'res' : 'num') : espera ? 'intro' : 'preg'; pant = tipo + id; }
    else if (!tab || S.hist.length + (r ? 1 : 0) === total()) { html = paso(r, yo); tipo = 'paso'; pant = 'paso' + id; }
    else { html = tablero(r ? [...S.hist, r] : S.hist, r ? r.sig : S.turn, yo); tipo = r || S.hist.length ? 'tab' : 'estreno'; pant = 'tab' + id; }
    if (r) datos = { antes: suma(null), bien: tab ? r['c' + yo] === 0 : r.p[yo] > 0, real: r.real, txt: v => cifra(v, tab || S.fase === 'fin' ? '' : numeros()[+S.cell.slice(1)][2]) };
  }
  if (html === ultimo) return;
  const foco = document.activeElement?.id, pos = document.activeElement?.selectionStart, nueva = app.dataset.p !== pant;
  app.innerHTML = ultimo = html; app.dataset.p = pant; app.classList.toggle('entra', nueva);
  if (foco?.startsWith('n')) { const e = $('#' + foco); if (e) { e.focus(); e.setSelectionRange(pos, pos); } }
  if (nueva) { scrollTo(0, 0); FX.entra(tipo, datos); }
  reloj();
}
function reloj() {
  const yo = mio(); if (yo < 0 || !S?.cell || resultado()) return app.classList.remove('prisa');
  const queda = seg() * 1000 - (Date.now() - inicio());
  const b = $('#tiempo'); if (b) b.style.width = Math.max(0, Math.min(100, queda / seg() / 10)) + '%';
  const c = $('#seg'); if (c) c.textContent = Math.max(0, Math.ceil(queda / 1000));
  const s = Math.ceil(queda / 1000), jugando = !resp(yo) && queda > 0 && queda <= seg() * 1000;
  app.classList.toggle('prisa', jugando && s <= 5);
  if (jugando && ultSeg !== S.n + '-' + s) { ultSeg = S.n + '-' + s; if (s <= 5) FX.tic(s); else if (s % 2 === 0) FX.latido(); }
  if (queda <= 0 && !resp(yo) && !ocupado) responde(S.fase === 'num' ? leeNum() : S.fase === 'fin' ? misFin() : -1);
}
const acc = { sienta: v => sienta(+v), levanta, empieza, termina, elige, responde: v => responde(+v), pasa, practica, saltaRonda, sigue, manda, marcaFin: o => marcaFin(+o), tema: v => { temaFin = +v; pinta(); }, salta: () => { temaFin = libre(misFin(), temaFin); pinta(); }, invita: (v, b) => window.invitar(b), vista: () => { visto = S.game + S.n; pinta(); } };
app.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; if (b.dataset.a !== 'termina') confirma = false; if (!['responde', 'empieza'].includes(b.dataset.a)) FX.toque(); acc[b.dataset.a](b.dataset.v, b); });
app.addEventListener('input', e => { if (e.target.id === 'numero') { numero = e.target.value; ultimo = ''; } if (e.target.matches('.nombre')) { borrador = e.target.value; guarda('nombre', borrador); ultimo = ''; } });
app.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'numero') manda(); if (e.key === 'Enter' && e.target.matches('.nombre')) sienta(+e.target.id.slice(6)); });

(async () => {
  const lento = setTimeout(() => aviso('Está tardando en conectar. Comprueba la conexión; sigo intentándolo.'), 12000);
  db = await window.claude?.use?.('db');
  if (!db) { clearTimeout(lento); app.innerHTML = '<p class="c">No se puede conectar con la partida. Abre este enlace con tu sesión de Claude iniciada.</p>'; return; }
  const mal = () => aviso('Se ha perdido la conexión con la partida. Recarga la página para volver a entrar.');
  const oye = (ref, k, f) => ref.onSnapshot(s => { if (s.metadata.fromCache && !listo[k]) return; if (!listo[k]) { listo[k] = 1; if (listo.s && listo.p && listo.a) { clearTimeout(lento); aviso(''); } } f(s); pinta(); }, mal);
  const dos = s => [0, 1].map(i => s.docs.find(d => d.id === String(i))?.data() || null);
  oye(db.doc('game/state'), 's', s => { real.S = s.exists ? s.data() : null; vuelca(); });
  oye(db.collection('seats'), 'p', s => { real.seats = dos(s); vuelca(); });
  oye(db.collection('answers'), 'a', s => { real.ans = dos(s); vuelca(); });
  setInterval(() => { maquina(); if (S?.cell && mio() >= 0 && !resultado()) { pinta(); reloj(); } }, 200);
})();
}
