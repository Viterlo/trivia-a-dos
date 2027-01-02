/* Sonidos (hechos con Web Audio, sin archivos) y animaciones que necesitan JavaScript: contar puntos, orbes y confeti. */
window.FX = (() => {
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ac, seco, eco, mudo = false, turno = 0, ruido;
  const arranca = () => {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      const lim = ac.createDynamicsCompressor(), vol = ac.createGain(); vol.gain.value = .55; vol.connect(lim).connect(ac.destination); seco = vol;
      // Eco de plató: una cola de ruido que se apaga
      const n = ac.sampleRate * 1.5, b = ac.createBuffer(2, n, ac.sampleRate);
      for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; }
      eco = ac.createConvolver(); eco.buffer = b; const g = ac.createGain(); g.gain.value = .22; eco.connect(g).connect(vol);
      ruido = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const r = ruido.getChannelData(0); for (let i = 0; i < r.length; i++) r[i] = Math.random() * 2 - 1;
    }
    if (ac.state !== 'running') ac.resume();
    return ac.currentTime + .01;
  };
  const toca = f => (...a) => { if (mudo || navigator.userActivation?.hasBeenActive === false) return; try { f(arranca(), ...a); } catch {} };
  // Una nota: frecuencia, inicio, duración, y opciones (onda, volumen, frecuencia final, filtro)
  const nota = (f, t, d, { o = 'sine', v = .2, a = f, at = .006, lp = 0 } = {}) => {
    const s = ac.createOscillator(), g = ac.createGain(); s.type = o; s.frequency.setValueAtTime(f, t); if (a !== f) s.frequency.exponentialRampToValueAtTime(a, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    let x = s; if (lp) { const q = ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = lp; x = s.connect(q); }
    x.connect(g); g.connect(seco); g.connect(eco); s.start(t); s.stop(t + d + .05);
  };
  const campana = (f, t, v = .16) => { nota(f, t, .9, { v }); nota(f * 2.01, t, .45, { v: v * .4 }); nota(f * 3.98, t, .18, { v: v * .22 }); };
  const soplo = (t, d, de, a, v = .16) => {
    const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = ruido; s.loop = true; q.type = 'bandpass'; q.Q.value = 1.4;
    q.frequency.setValueAtTime(de, t); q.frequency.exponentialRampToValueAtTime(a, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + d * .7); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    s.connect(q).connect(g); g.connect(seco); g.connect(eco); s.start(t); s.stop(t + d + .05);
  };
  const ESC = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];
  const son = {
    toque: toca(t => { nota(620, t, .09, { v: .16, a: 880 }); soplo(t, .05, 3000, 6000, .05); }),
    fijar: toca(t => { nota(392, t, .12, { o: 'triangle', v: .2 }); nota(587, t + .07, .2, { o: 'triangle', v: .2 }); }),
    entrar: toca(t => { campana(659, t); campana(988, t + .12); }),
    tema: toca((t, i) => { soplo(t, .22, 500, 3200, .1); campana(ESC[i % 8], t + .1); }),
    casillas: toca(t => { for (let i = 0; i < 9; i++) nota(700 + i * 110, t + i * .055, .1, { v: .07 }); }),
    presenta: toca(t => { soplo(t, .55, 300, 4200, .2); nota(65, t, .6, { v: .5, a: 42 }); [261.6, 392, 523.3].forEach(f => nota(f, t + .45, .9, { o: 'sawtooth', v: .07, lp: 1800 })); nota(98, t + .95, .5, { v: .5, a: 49 }); campana(1046.5, t + .95, .14); }),
    pregunta: toca(t => { soplo(t, .3, 900, 2600, .08); for (let i = 0; i < 4; i++) nota(440 + i * 90, t + .25 + i * .08, .12, { o: 'triangle', v: .1 }); }),
    latido: toca(t => { nota(72, t, .16, { v: .32, a: 46 }); nota(62, t + .17, .16, { v: .2, a: 42 }); }),
    tic: toca((t, q) => { nota(q <= 1 ? 1320 : 990, t, .1, { o: 'square', v: .07, lp: 3200 }); nota(80, t, .14, { v: .35, a: 50 }); }),
    suspense: toca((t, d = .9) => { nota(110, t, d, { o: 'sawtooth', v: .09, a: 330, at: d * .8, lp: 1100 }); nota(165, t, d, { o: 'sawtooth', v: .06, a: 495, at: d * .8, lp: 1300 }); for (let i = 0; i < d / .1; i++) nota(1500, t + i * .1, .03, { o: 'square', v: .02 }); }),
    bien: toca(t => { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => campana(f, t + i * .085, .18)); [261.6, 329.6, 392].forEach(f => nota(f, t + .26, .9, { o: 'sawtooth', v: .05, lp: 1700 })); navigator.vibrate?.([30, 40, 60]); }),
    mal: toca(t => { nota(233, t, .28, { o: 'sawtooth', v: .13, lp: 900 }); nota(247, t, .28, { o: 'sawtooth', v: .1, lp: 900 }); nota(165, t + .24, .6, { o: 'sawtooth', v: .15, a: 110, lp: 700 }); navigator.vibrate?.(140); }),
    moneda: toca((t, i) => nota(880 * 2 ** (Math.min(i, 14) / 14), t, .09, { o: 'triangle', v: .1 })),
    ronda: toca(t => { soplo(t, .7, 200, 5000, .18); [261.6, 329.6, 392, 523.3].forEach((f, i) => { nota(f, t + .3 + i * .11, .5, { o: 'sawtooth', v: .09, lp: 2200 }); campana(f * 2, t + .3 + i * .11, .1); }); nota(55, t + .74, .9, { v: .5, a: 36 }); }),
    redoble: toca((t, d = 2.3) => { for (let x = 0; x < d; x += .055) nota(150 + Math.random() * 25, t + x, .06, { o: 'triangle', v: .05 + .16 * x / d }); soplo(t, d, 300, 2500, .07); }),
    victoria: toca(t => { nota(55, t, 1.2, { v: .55, a: 33 }); soplo(t, 1.3, 6000, 1500, .16); [[523.3, 0], [523.3, .16], [523.3, .32], [698.5, .48], [659.3, .8], [698.5, .96], [784, 1.12], [1046.5, 1.44]].forEach(([f, d]) => { campana(f, t + d, .17); nota(f / 2, t + d, .4, { o: 'sawtooth', v: .09, lp: 2400 }); }); [261.6, 329.6, 392, 523.3].forEach(f => nota(f, t + 1.44, 1.8, { o: 'sawtooth', v: .06, lp: 2000 })); })
  };

  /* Las esperas se anulan si cambia la pantalla antes de que acaben */
  const luego = (ms, f) => { const k = turno; setTimeout(() => { if (k === turno) f(); }, quieto ? 0 : ms); };
  const cuenta = (el, de, a, ms, txt, paso) => {
    if (quieto || de === a) { el.textContent = txt(a); return; }
    const k = turno, t0 = performance.now(); let ult = -1;
    const f = t => { if (k !== turno || !el.isConnected) return; const x = Math.min(1, (t - t0) / ms), y = 1 - (1 - x) ** 3; el.textContent = txt(x < 1 ? Math.round(de + (a - de) * y) : a);
      const p = Math.floor(x * 14); if (p !== ult) { ult = p; paso?.(p); } if (x < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  };
  // Lleva los puntos volando desde 'desde' hasta el marcador y los suma
  function reparte(antes, ms, desde) {
    const cajas = [...document.querySelectorAll('.marca>div')], nums = cajas.map(c => c.querySelector('.num')), fin = nums.map(n => +n.dataset.v);
    if (quieto) return;
    nums.forEach((n, i) => n.textContent = antes[i]);
    luego(ms, () => cajas.forEach((c, i) => {
      const mas = fin[i] - antes[i]; if (!mas) return;
      const o = document.querySelector(desde)?.getBoundingClientRect(), d = nums[i].getBoundingClientRect();
      if (o) for (let j = 0; j < 7; j++) {
        const e = document.createElement('i'); e.className = 'orbe'; e.style.setProperty('--c', `var(--p${i})`); document.body.append(e);
        const x0 = o.left + o.width * (.25 + Math.random() * .5), y0 = o.top + o.height / 2, x1 = d.left + d.width / 2 - 9, y1 = d.top + d.height / 2 - 9, mx = (x0 + x1) / 2 + (Math.random() - .5) * 160, my = Math.min(y0, y1) + Math.abs(y0 - y1) * .55;
        e.animate([{ transform: `translate(${x0}px,${y0}px) scale(.3)`, opacity: 0 }, { transform: `translate(${mx}px,${my}px) scale(1.25)`, opacity: 1, offset: .5 }, { transform: `translate(${x1}px,${y1}px) scale(.5)`, opacity: .9 }], { duration: 620, delay: j * 55, easing: 'cubic-bezier(.5,0,.4,1)', fill: 'both' }).onfinish = () => e.remove();
      }
      luego(560, () => {
        const s = document.createElement('span'); s.className = 'suma'; s.textContent = '+' + mas; c.append(s); nums[i].classList.add('golpe');
        cuenta(nums[i], antes[i], fin[i], 800, String, p => son.moneda(p)); luego(1700, () => s.remove());
      });
    }));
  }
  function confeti() {
    if (quieto) return;
    const c = document.createElement('canvas'), k = turno; c.id = 'confeti'; document.body.append(c);
    const w = c.width = innerWidth, h = c.height = innerHeight, x = c.getContext('2d'), col = ['#ff8cc9', '#b7a3ff', '#ffffff', '#ff4fa8', '#8b4dff'];
    const ps = Array.from({ length: 130 }, (_, i) => ({ x: i % 2 ? 0 : w, y: h * .55, vx: (i % 2 ? 1 : -1) * (2 + Math.random() * 9), vy: -7 - Math.random() * 12, r: Math.random() * 6, g: 5 + Math.random() * 7, c: col[i % 5] }));
    const t0 = performance.now(); let a = t0;
    const f = t => { const d = Math.min(3, (t - a) / 16.7); a = t; x.clearRect(0, 0, w, h);
      for (const p of ps) { p.vy += .28 * d; p.vx *= .99 ** d; p.x += p.vx * d; p.y += p.vy * d; p.r += .12 * d; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.g / 2, -p.g / 4, p.g, p.g / 2 * (1 + Math.cos(p.r * 2))); x.restore(); }
      if (t - t0 < 4500 && k === turno) requestAnimationFrame(f); else c.remove(); };
    requestAnimationFrame(f);
  }
  const palabras = () => { const h = document.querySelector('.q h2'); if (!h || quieto) return; const t = h.textContent.split(' '); h.textContent = '';
    t.forEach((p, i) => { const s = document.createElement('span'); s.className = 'pal'; s.style.setProperty('--i', i); s.textContent = p; h.append(s, ' '); }); };

  /* Qué pasa al entrar en cada pantalla */
  const pantallas = {
    estreno: () => { for (let i = 0; i < 6; i++) if (document.querySelectorAll('.fila')[i]) luego(300 + i * 420, () => son.tema(i)); luego(2900, () => son.casillas()); },
    intro: () => son.presenta(),
    preg: () => { palabras(); son.pregunta(); },
    final: () => { palabras(); son.toque(); },
    res: d => { son.suspense(); luego(900, () => d.bien ? son.bien() : son.mal()); reparte(d.antes, 1500, '.op.bien'); },
    num: d => { const g = document.querySelector('.gordo'); son.suspense(1.3); cuenta(g, d.real > 1000 && d.real < 2100 ? 1000 : 0, d.real, 1300, d.txt); luego(1400, () => d.bien ? son.bien() : son.mal()); reparte(d.antes, 2000, '.cifras .gana'); },
    paso: () => son.ronda(),
    gana: d => { son.redoble(); reparte(d.antes, 500, '.cifras'); luego(2500, () => { son.victoria(); confeti(); }); }
  };
  return {
    ...son, quieto,
    mudo: m => { mudo = m; },
    entra: (p, d = {}) => { turno++; document.querySelectorAll('.orbe,#confeti').forEach(e => e.remove()); pantallas[p]?.(d); }
  };
})();
