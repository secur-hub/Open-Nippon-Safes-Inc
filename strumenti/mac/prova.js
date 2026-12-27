/* gira dentro il programma (vedi prova.sh): corpo di una funzione asincrona, restituisce il risultato */
const R = { motore: navigator.userAgent, errori: [] }, dormi = n => new Promise(f => setTimeout(f, n)), aspetta = async (f, n) => { for (let i = 0; i < n * 5; i++) { if (f()) return true; await dormi(200); } return false; };
addEventListener('error', e => R.errori.push(String(e.message || (e.target && (e.target.src || e.target.href)))), true); addEventListener('unhandledrejection', e => R.errori.push('promessa: ' + e.reason));
const tocca = e => { for (const t of ['pointerdown', 'pointerup', 'click']) e.dispatchEvent(new (t === 'click' ? MouseEvent : PointerEvent)(t, { bubbles: true, cancelable: true })); };
const entro = (p, n) => Promise.race([p, dormi(n * 1000).then(() => 'tempo scaduto')]), C = {};
C.menu = await aspetta(() => document.querySelector('#menu.aperto .riga button'), 25);
C.programma = !!window.NIPPON_APP; R.tasti = [...document.querySelectorAll('#menu .riga button')].map(b => b.textContent);
C.ritrovato = localStorage.getItem('prova_mac') === '1'; localStorage.setItem('prova_mac', '1'); R.memoria = Object.keys(localStorage);
/* suoni: Vorbis (musiche) e Opus (voci) convertiti, letti nei due modi che usa il gioco */
const cx = new AudioContext(); R.mescolatore = await entro(cx.resume().then(() => cx.state), 5) + '';
const apri = async f => { const r = await fetch(f); if (!r.ok) return r.status + ' ' + f; const b = await r.arrayBuffer(); return new Promise(si => cx.decodeAudioData(b, x => si(x), e => si('illeggibile ' + f + ' ' + e))); };
R.durate = {};
for (const f of ['audio/amb_arena.ogg', 'audio/amb_furgone.ogg', 'voci/it/doug_ce7619.ogg', 'audio/nuovo_tocco.wav']) { const b = await entro(apri(f), 10); R.durate[f] = b.duration || String(b); }
C.suoni = Object.values(R.durate).every(x => x > 0) && Math.abs(R.durate['voci/it/doug_ce7619.ogg'] - 3.41) < .1;
{ const a = new Audio('audio/amb_furgone.ogg'); a.volume = .2; await entro(a.play().catch(e => { R.lettore = String(e); }), 8); await dormi(1500); R.lettore = R.lettore || { a: a.currentTime, durata: a.duration, errore: a.error && a.error.message }; C.lettore = a.currentTime > .3; a.pause(); }
{ const r = await fetch('audio/amb_arena.ogg', { headers: { Range: 'bytes=0-99' } }); R.pezzi = [r.status, (await r.arrayBuffer()).byteLength, r.headers.get('Content-Range')]; C.pezzi = r.status === 206 && R.pezzi[1] === 100; }
C.mancante = (await fetch('audio/non_esiste.ogg')).status === 404;
C.webgl = !!document.createElement('canvas').getContext('webgl');
/* si gioca: il prologo comincia, disegna, parla e salva */
const b = document.querySelector('#menu .grosso'); if (b) tocca(b); C.partita = await aspetta(() => !document.querySelector('#menu.aperto'), 10);
/* ogni due secondi: quanto e' chiara ogni tela, che cosa c'e' sopra. Una scena nera non passa */
const chiara = c => { try { const q = document.createElement('canvas'); q.width = q.height = 16; const g = q.getContext('2d'); g.drawImage(c, 0, 0, 16, 16); const d = g.getImageData(0, 0, 16, 16).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += (d[i] + d[i + 1] + d[i + 2]) * d[i + 3] / 765; return Math.round(s / 256); } catch (e) { return String(e); } };
const guarda = () => { const P = document.getElementById('palco'), v = P.querySelector('.slide canvas'), o = { s: Math.round((performance.now() - inizio) / 1000), palco: P.className, tela: chiara(document.getElementById('tela')), fondo: chiara(document.getElementById('fondo')), vivo: chiara(document.getElementById('vivo')) }; if (v) o.diapositiva = chiara(v); const x = P.querySelector('.scheda, .nuvola, .slide p'); if (x) o.testo = x.textContent.slice(0, 40); return o; };
const inizio = performance.now(), visibile = o => (o.diapositiva === undefined ? Math.max(o.tela, o.fondo) : o.diapositiva) > 8; R.scena = [];
for (let i = 0; i < 14; i++) { await dormi(2000); R.scena.push(guarda()); }
let n = 0; const t0 = performance.now(); await new Promise(f => requestAnimationFrame(function g() { n++; performance.now() - t0 < 2000 ? requestAnimationFrame(g) : f(); })); R.fotogrammi = Math.round(n / 2); C.disegna = n > 20 && R.scena.slice(-4).every(visibile);
/* schermo intero e ritorno alla finestra */
const h = innerHeight; NIPPON_APP('schermo'); R.intero = [h, 0, screen.height]; await aspetta(() => innerHeight > h + 20, 8); R.intero[1] = innerHeight; C.intero = innerHeight > h;
/* subito dopo la scena deve esserci, e i fotogrammi devono riprendere */
R.dopo = []; for (let i = 0; i < 8; i++) { let q = 0, via = true; requestAnimationFrame(function g() { q++; if (via) requestAnimationFrame(g); }); await dormi(1500); via = false; const o = guarda(); R.dopo.push([o.s, o.tela, o.fondo, q, document.visibilityState]); }
C.ancora = R.dopo.every(x => x[2] > 8); C.riprende = R.dopo[7][3] > 15;
R.controlli = C; const { ritrovato, ...altri } = C; R.ritrovato = ritrovato; R.bene = Object.values(altri).every(Boolean) && !R.errori.length; R.memoriaDopo = Object.keys(localStorage);
return JSON.stringify(R);
