/* Il pacinko: palline d'acciaio con la fisica vera (chiodi, anelli, sponde), e il giocatore che ci sta davanti.
   Tutto nasce dallo stesso gioco: ogni rimbalzo fa il suo suono, ogni lancio e' un colpo di mano, e vincite e palline perse si leggono sulla faccia e sulle spalle.
   Le misure sono quelle della macchina vista da vicino (pacinkoexa, 320x200); in sala la stessa macchina e' disegnata in piccolo. */
(function () {
  'use strict';
  const CHIODI = [[161.6,26.6],[153.5,26.8],[170.5,26.9],[178.7,26.8],[145.2,32.7],[153.4,32.5],[178.1,32.5],[186.4,32.7],[126.9,33.3],[204.4,33.3],[177.1,36.7],[154.7,37.2],[161.2,41.2],[170.5,41.3],[131.4,41.9],[140.2,41.9],[191.7,41.9],[200.0,41.9],[161.1,48.2],[170.6,48.2],[176.2,50.9],[155.5,51.4],[115.8,52.6],[124.4,52.5],[207.1,52.4],[215.4,52.5],[152.8,55.5],[179.0,55.3],[106.2,59.7],[225.7,59.8],[124.0,60.7],[207.6,60.7],[116.0,61.1],[215.5,61.0],[187.7,62.4],[143.8,62.4],[111.0,68.2],[203.6,68.4],[220.9,68.3],[119.9,68.6],[128.0,68.5],[136.1,68.5],[151.3,68.8],[180.1,68.8],[195.5,68.6],[211.8,68.7],[161.5,71.2],[170.4,71.1],[128.5,76.2],[136.6,76.2],[195.2,76.1],[203.1,76.2],[156.2,77.3],[175.1,77.3],[165.7,78.2],[159.4,85.7],[171.8,85.7],[129.5,87.2],[202.0,87.2],[222.6,91.7],[109.9,92.8],[117.4,92.5],[214.7,92.4],[151.9,92.9],[179.3,92.9],[126.4,97.1],[134.2,97.1],[154.2,97.2],[176.9,97.1],[197.3,97.1],[205.2,97.1],[218.6,97.4],[113.5,98.2],[157.5,100.0],[173.7,100.0],[215.3,104.2],[116.5,104.5],[144.5,109.0],[152.4,109.1],[178.7,109.1],[187.1,108.9],[192.1,121.2],[200.3,121.2],[208.4,121.1],[123.9,121.3],[131.7,121.3],[139.7,121.3],[149.1,121.4],[157.7,121.5],[173.7,121.4],[182.3,121.4],[126.7,127.9],[205.6,127.7],[133.8,128.4],[198.4,128.3],[156.5,132.5],[175.9,132.6]];
  const ANELLI = [[135.8, 54.4], [195.8, 54.4], [115.6, 80.4], [216, 80.4], [144.4, 85.6], [186.8, 85.6], [166, 110.2], [144.2, 132.8], [187.6, 132.8]], QUADRI = [[130, 107], [202, 107]];
  const BR = 1.75, G = 215, caso = (a, b) => a + Math.random() * (b - a), morbido = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  /* sponda: due lati dritti, l'arco in alto e la conca in basso; in fondo c'e' il buco dove le palline si perdono */
  const SPONDA = (() => { const L = [[139, 140], [124, 128], [111.5, 112], [104, 100], [100.6, 90], [100.6, 59]], cx = 166.2, cy = 86.3, r = 70.7, a0 = Math.atan2(59 - cy, 100.6 - cx), a1 = Math.atan2(59 - cy, 231.8 - cx); for (let i = 1; i < 24; i++) { const a = a0 + (a1 - a0) * i / 24; L.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } L.push([231.8, 59], [231.8, 90], [228.4, 100], [220.9, 112], [208.4, 128], [193.4, 140]); return L; })();
  const LATI = SPONDA.slice(1).map((b, i) => { const a = SPONDA[i], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y); return [a[0], a[1], x / l, y / l, l]; });
  const FERMI = [...CHIODI.map(([x, y]) => [x, y, 1, .5]), ...ANELLI.map(([x, y]) => [x, y, 4.3, .55])].sort((p, q) => p[1] - q[1]);
  /* un passo di fisica: restituisce la forza del colpo piu' forte (0 = niente) e lascia in b.toc cio' che ha toccato */
  function passo(b, dt) {
    b.vy += G * dt; const v = Math.hypot(b.vx, b.vy); if (v > 330) { b.vx *= 330 / v; b.vy *= 330 / v; } b.x += b.vx * dt; b.y += b.vy * dt; let colpo = 0; b.toc = null;
    for (const f of FERMI) { if (f[1] > b.y + 7) break; if (f[1] < b.y - 7) continue; const dx = b.x - f[0], dy = b.y - f[1], R = f[2] + BR, d2 = dx * dx + dy * dy; if (d2 >= R * R) continue; const d = Math.sqrt(d2) || .001, nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny; b.x = f[0] + nx * R; b.y = f[1] + ny * R; if (vn < 0) { const j = (1 + f[3]) * vn; b.vx = b.vx - j * nx + caso(-5, 5); b.vy -= j * ny; if (-vn > colpo) { colpo = -vn; b.toc = f; } } }
    for (const [x, y] of QUADRI) { const dx = b.x - x, dy = b.y - y, m = 6.6 + BR, ox = m - Math.abs(dx), oy = m - Math.abs(dy); if (ox <= 0 || oy <= 0) continue; if (ox < oy) { b.x += ox * Math.sign(dx); if (b.vx * dx < 0) { colpo = Math.max(colpo, Math.abs(b.vx)); b.vx *= -.45; } } else { b.y += oy * Math.sign(dy); if (b.vy * dy < 0) { colpo = Math.max(colpo, Math.abs(b.vy)); b.vy *= -.4; b.vx += Math.sign(dx || 1) * 9; } } }
    for (const [x, y, ux, uy, l] of LATI) { const px = b.x - x, py = b.y - y, s = px * ux + py * uy; if (s < -1 || s > l + 1) continue; const n = px * -uy + py * ux; if (n < BR && n > -7) { b.x += -uy * (BR - n); b.y += ux * (BR - n); const vn = b.vx * -uy + b.vy * ux; if (vn < 0) { b.vx -= 1.32 * vn * -uy; b.vy -= 1.32 * vn * ux; if (-vn > 40) colpo = Math.max(colpo, -vn * .6); } } }
    return colpo;
  }
  const lancia = () => ({ x: 102.6, y: 88, vx: 0, vy: -caso(212, 285), eta: 0, scia: [] });
  /* 1 = nel buco buono al centro, -1 = persa in fondo, 0 = ancora in gioco */
  const esito = b => b.y > 130.2 && b.y < 136 && Math.abs(b.x - 166.4) < 5.2 ? 1 : b.y > 138.5 ? -1 : 0;
  /* ---------- da vicino: la partita e' gia' decisa dal gioco (come nel 1992), quindi si cerca un lancio vero che finisca proprio cosi' */
  function partita(vince, durata) {
    let meglio = null;
    for (let n = 0; n < 900; n++) { const b = lancia(), P = [], C = []; let t = 0, e = 0; while (t < 9 && !e) { const c = passo(b, 1 / 240); t += 1 / 240; if (c > 14) C.push([t, c, b.x, b.toc]); P.push(b.x, b.y); e = esito(b); } if ((e === 1) !== vince || !e) continue; const s = Math.abs(Math.log(t / durata)); if (!meglio || s < meglio.s) meglio = { P, C, T: t, s, vince }; if (s < .10) break; if (n > 260 && s < .3) break; }
    return meglio;
  }
  let tav = null, V = null, scorsa = -1;
  /* una partita fra quelle gia' pronte, mai la stessa due volte di seguito */
  function scelta(vince) { const L = window.PARTITE && PARTITE[vince ? 'vince' : 'perde']; if (!L || !L.length) return null; let i = Math.random() * L.length | 0; if (i === scorsa) i = (i + 1) % L.length; scorsa = i; const q = L[i]; return { P: q.P.map(v => v / 10), C: q.C, T: q.T, vince, hz: 120 }; }
  function sfera(g, x, y, r) { const q = g.createRadialGradient(x - r * .35, y - r * .42, r * .08, x, y, r); q.addColorStop(0, '#ffffff'); q.addColorStop(.28, '#dfe4ea'); q.addColorStop(.68, '#8b929d'); q.addColorStop(.9, '#3d424c'); q.addColorStop(1, '#1c1e26'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  function bagliore(g, x, y, r, c, a) { if (a <= .004) return; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(' + c + ',' + a.toFixed(3) + ')'); q.addColorStop(.4, 'rgba(' + c + ',' + (a * .42).toFixed(3) + ')'); q.addColorStop(1, 'rgba(' + c + ',0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.globalCompositeOperation = 'source-over'; }
  /* vicino = la pallina che il protagonista sta giocando. t = secondi da quando e' entrata, dt = secondi passati, suona(nome, volume, {ritmo, lato}) */
  function vicino(g, k, a, dt, vince, durata, suona) {
    if (!V || V.a !== a) { V = { a, t: -.12, n: 0, luci: [], fine: 0, G: scelta(vince) || partita(vince, durata - .35) }; suona('ev_lancio', .5, {}); }
    const Q = V.G; if (!Q) return false; V.t += dt; const f = Math.max(.75, Math.min(1.3, Q.T / (durata - .35))), t = Math.max(0, V.t * f);
    while (V.n < Q.C.length && Q.C[V.n][0] <= t) { const [, c, x, toc] = Q.C[V.n++], v = Math.min(1, c / 150); suona('ev_chiodo_' + (Math.random() * 6 | 0), .10 + .55 * v * v, { ritmo: (toc && toc[2] > 2 ? .72 : 1) * caso(.94, 1.07), lato: (x - 166) / 90 }); if (toc) V.luci.push([toc, V.t, .3 + .7 * v]); }
    g.save(); const lamp = V.fine && Q.vince ? .5 + .5 * Math.sin((V.t - V.fine) * 22) : .10 + .06 * Math.sin(V.t * 5);
    for (const x of [110.6, 221.4]) bagliore(g, x * k, 25.6 * k, 19 * k, '255,70,40', .75 * lamp); bagliore(g, 166 * k, 48 * k, 34 * k, '255,120,90', .10 + .06 * Math.sin(V.t * 3) + (V.fine && Q.vince ? .3 * lamp : 0));
    V.luci = V.luci.filter(l => V.t - l[1] < .3); for (const [q, t0, v] of V.luci) { const u = 1 - (V.t - t0) / .3; bagliore(g, q[0] * k, q[1] * k, (q[2] * 1.3 + 4.5) * k, '255,236,190', .8 * v * u * u); }
    if (t >= Q.T && !V.fine) { V.fine = V.t; if (Q.vince) { suona('ev_vinto', .6, {}); setTimeout(() => suona('ev_cascata', .5, {}), 180); } else suona('ev_chiodo_4', .5, { ritmo: .5 }); }
    if (t < Q.T) { const hz = Q.hz || 240, fine = Q.P.length / 2 - 1, at = s => { const v = Math.max(0, Math.min(fine, s * hz)), j = v | 0, u = v - j, n = Math.min(fine, j + 1); return [0, 1].map(q => (Q.P[2 * j + q] * (1 - u) + Q.P[2 * n + q] * u) * k); }, [x, y] = at(t), r = BR * 1.3 * k;
      g.fillStyle = 'rgba(30,4,0,.42)'; g.beginPath(); g.ellipse(x + r * .55, y + r * .75, r * 1.02, r * .95, 0, 0, 7); g.fill();
      for (let n = 3; n > 0; n--) { const [a, b] = at(t - n * .009); g.globalAlpha = .13; g.fillStyle = '#e8ecf2'; g.beginPath(); g.arc(a, b, r * (1 - n * .06), 0, 7); g.fill(); } g.globalAlpha = 1; sfera(g, x, y, r); }
    g.restore(); return true;
  }
  /* ---------- in sala: la macchina del giocatore. Quattro angoli del vetro nel disegno della stanza (in alto a sinistra, a destra, in basso a destra, a sinistra) */
  const VETRO = [[111, 95.2], [126, 96.4], [125.8, 117.6], [111, 117.7]], GLOBI = [[96, 99.6, 7.5], [117.8, 101.5, 5.6], [135.6, 103.8, 4.5], [149, 105, 3.4]];
  const inSala = (x, y) => { const u = (x - 98) / 136, v = (y - 13) / 130, [A, B, C, D] = VETRO; return [0, 1].map(i => (A[i] * (1 - u) + B[i] * u) * (1 - v) + (D[i] * (1 - u) + C[i] * u) * v); };
  function sala(g, k, dove, dt, suona) {
    if (!tav || tav.dove !== dove) tav = { dove, b: [], t: 0, dopo: .5, lancio: -9, vinto: -9, perso: -9, serie: 0, guarda: [150, 60], tic: 0, ansia: 0, luci: [] }; const T = tav; T.t += dt;
    T.dopo -= dt; if (T.dopo <= 0 && T.t - T.vinto > 2.1) { T.b.push(lancia()); T.lancio = T.t; T.dopo = Math.random() < .16 ? caso(2.2, 3.6) : caso(.75, 1.35); suona('ev_lancio', .16, { lato: -.25, ritmo: caso(.95, 1.06) }); }
    T.tic -= dt; const passi = Math.max(1, Math.min(24, Math.round(dt * 240)));
    for (const b of T.b) for (let n = 0; n < passi && !b.e; n++) { const c = passo(b, Math.min(dt, .1) / passi); b.eta += dt / passi; if (c > 26 && T.tic <= 0) { T.tic = .035; suona('ev_chiodo_' + (Math.random() * 6 | 0), .035 + .10 * Math.min(1, c / 160), { ritmo: caso(1, 1.16), lato: -.25 }); } if (c > 60 && b.toc) T.luci.push([b.toc, T.t]); b.e = esito(b) || (b.eta > 12 ? -1 : 0);
      if (b.e === 1) { T.vinto = T.t; T.serie = 0; suona('ev_vinto', .20, { lato: -.25 }); setTimeout(() => { if (tav === T) suona('ev_cascata', .22, { lato: -.25 }); }, 260); } else if (b.e === -1 && ++T.serie % 6 === 0) T.perso = T.t; }
    T.b = T.b.filter(b => !b.e); const bella = T.b.reduce((m, b) => !m || b.y > m.y ? b : m, null); if (bella) { const q = 1 - Math.exp(-dt / .10); T.guarda[0] += (bella.x - T.guarda[0]) * q; T.guarda[1] += (bella.y - T.guarda[1]) * q; } T.ansia += ((bella && bella.y > 95 && Math.abs(bella.x - 166) < 26 ? 1 : 0) - T.ansia) * (1 - Math.exp(-dt / .16));
    g.save(); const fe = T.t - T.vinto < 2.2 ? 1 - (T.t - T.vinto) / 2.2 : 0;
    GLOBI.forEach(([x, y, r], i) => bagliore(g, x * k, y * k, r * 1.5 * k, '255,110,70', (.16 + .13 * Math.sin(T.t * (1.3 + i * .23) + i * 2.1) + (i === 1 ? fe * (.5 + .5 * Math.sin(T.t * 26)) * .8 : 0))));
    if (fe) { bagliore(g, 119 * k, 80 * k, 13 * k, '255,150,90', fe * .5 * (.5 + .5 * Math.sin(T.t * 26 + 1))); for (let i = 0; i < 10; i++) { const u = (T.t * 1.4 + i / 10) % 1, a = u * 2 * Math.PI; bagliore(g, (118.4 + 7.4 * Math.cos(a)) * k, (106.6 + 10.6 * Math.sin(a)) * k, 1.6 * k, '255,240,170', fe * (.4 + .6 * ((i + (T.t * 9 | 0)) % 2))); } }
    T.luci = T.luci.filter(l => T.t - l[1] < .18); for (const [q, t0] of T.luci) { const [x, y] = inSala(q[0], q[1]); bagliore(g, x * k, y * k, 1.5 * k, '255,240,200', .8 * (1 - (T.t - t0) / .18)); }
    for (const b of T.b) { const [x, y] = inSala(b.x, b.y), r = Math.max(1.6, .56 * k), [x1, y1] = inSala(b.x - b.vx * .028, b.y - b.vy * .028); g.lineCap = 'round'; g.lineWidth = r * 1.5; g.strokeStyle = 'rgba(240,244,252,.42)'; g.beginPath(); g.moveTo(x1 * k, y1 * k); g.lineTo(x * k, y * k); g.stroke(); g.fillStyle = 'rgba(20,0,0,.45)'; g.beginPath(); g.arc(x * k + r * .5, y * k + r * .7, r * 1.15, 0, 7); g.fill(); sfera(g, x * k, y * k, r); bagliore(g, (x - .15) * k, (y - .2) * k, r * 1.5, '255,255,255', .5); }
    /* riflesso del vetro sopra le palline */
    const [A, B] = VETRO, l = g.createLinearGradient(A[0] * k, A[1] * k, B[0] * k, (A[1] + 14) * k); l.addColorStop(.30, 'rgba(255,255,255,0)'); l.addColorStop(.44, 'rgba(255,255,255,.10)'); l.addColorStop(.56, 'rgba(255,255,255,0)'); g.fillStyle = l; g.beginPath(); VETRO.forEach(([x, y]) => g.lineTo(x * k, y * k)); g.fill(); g.restore();
  }
  /* il giocatore: pezzi in pixel del disegno (8,49 = 1 unita'). Mano sulla manopola a ogni lancio, testa e spalle che seguono la pallina, pugno alzato se vince */
  function giocatore(e, s0, ox, oy, i, L) {
    const T = tav; if (!T) return false; const z = s0 / 8.491, t = T.t, dl = t - T.lancio, dv = t - T.vinto, dp = t - T.perso;
    const colpo = dl < .55 ? Math.sin(Math.min(1, dl / .09) * Math.PI / 2) * Math.exp(-Math.max(0, dl - .09) / .11) : 0, festa = dv < 2.4 ? morbido(dv / .16) * (1 - morbido((dv - 1.7) / .7)) : 0, giu = dp < 1.9 ? morbido(dp / .3) * (1 - morbido((dp - 1.2) / .7)) : 0, sx = (T.guarda[0] - 166) / 66, sy = (T.guarda[1] - 78) / 62, resp = Math.sin(t * 1.9);
    const piega = .010 * resp + .055 * T.ansia - .035 * festa + .045 * giu + .018 * colpo, capo = .045 * sy - .02 * sx + .05 * T.ansia - .10 * festa * (1 + .35 * Math.sin(t * 17)) + (giu ? .10 * giu + .05 * giu * Math.sin(dp * 15) : 0);
    const parte = n => { const [x, y, w, h, X, Y] = L[n]; e.drawImage(i, x, y, w, h, X, Y, w, h); }, gira = (x, y, a, f, dx, dy) => { e.save(); e.translate(x + (dx || 0), y + (dy || 0)); e.rotate(a); e.translate(-x, -y); f(); e.restore(); };
    e.save(); e.translate(ox * s0, oy * s0); e.scale(z, z); e.imageSmoothingQuality = 'high';
    const pugno = festa * (.34 + .16 * Math.sin(dv * 19)) - giu * .22 + .02 * Math.sin(t * 1.3) + T.ansia * .05 * Math.sin(t * 23);
    const su = f => gira(205, 232, -piega, f);           // tutto cio' che sta sopra i fianchi
    su(() => gira(136, 149, pugno, () => { parte('braccio'); gira(52, 143, festa * .25 * Math.sin(dv * 19 + .6) + T.ansia * .10 - giu * .3, () => parte('pugno')); }));
    /* busto a strisce: sotto i fianchi resta seduto fermo, sopra si piega con la schiena */
    { const [x, y, w, h, X, Y] = L.busto, P = 3; for (let r = 0; r < h; r += P) { const b = Y + r, q = Math.max(0, 232 - b), a = morbido(q / 60), dx = -Math.sin(piega) * q * a, a2 = Math.min(P, h - r); e.drawImage(i, x, y + r, w, a2, X + dx, b - resp * .5 * a, w, a2 + .6); } }
    su(() => gira(163, 186, colpo * -.045 + festa * .02 + .008 * resp, () => { parte('avambraccio'); gira(91, 194, .05 * Math.sin(t * 2.3) - colpo * .42 + festa * .12 * Math.sin(dv * 14), () => parte('mano'), colpo * -1.6, colpo * 1.4); }));
    su(() => gira(172, 98, capo, () => parte('testa'), -1.5 * T.ansia, 1.2 * T.ansia + 1.4 * giu - 1.2 * festa));
    e.restore(); return true;
  }
  window.Palline = { sala, vicino, giocatore, partita, esci() { V = null; }, get tavolo() { return tav; } };
})();
