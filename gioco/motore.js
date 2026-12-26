/* Nippon Safes, versione Windows modificata - logica di gioco.
   Scritto da zero osservando il programma Amiga originale: nessuna dipendenza dallo schermo, cosi' si prova anche da solo.
   Regole dell'originale rispettate qui:
   - gli elenchi di comandi si eseguono dall'ultima riga alla prima;
   - fra le zone sovrapposte vince l'ultima definita;
   - una zona che richiede un oggetto reagisce solo se il giocatore ha scelto quell'oggetto. */
(function (radice, crea) {
  if (typeof module === 'object' && module.exports) module.exports = crea();
  else radice.Motore = crea();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const CARTELLE = { dino: 'dinoit', donna: 'donnait', dough: 'doughit', drki: 'drkiit' };
  /* il prologo si gioca con Doug, Dino e Dr. Ki, ma non e' la loro storia: un salvataggio nato li' ha come prima stanza le fogne, dove nessuna storia comincia */
  const TITOLO = /^(it\/)?(title|intro)/, delPrologo = s => TITOLO.test(s.stanza) || Object.keys(s.locali || {})[0] === 'doughit/fogne';
  /* cose che si possono riprendere all'infinito: una basta. Con la borsa piena di doppioni non si poteva piu' prendere quello che serviva */
  const UNO_BASTA = /^(DISK\d|NIPPON|MAX|XXX|CPL|PESCI|COLLA)$/, TRE_BASTANO = /^(PALLINA|PALLINE)$/;
  const INIZI = { dough: 'estcarcere.dough', donna: 'estcarcere.donna', dino: 'ufficio.dino', drki: 'estgrotta.drki', prologo: 'fogne.dough' };
  const POSTI = 26;                       // 30 caselle, 4 erano dei verbi
  const NIENTE = () => {};
  /* titoli di coda dell'introduzione originale (due righe per volta) e scritte di fine storia, dal programma Amiga */
  const TITOLI = [['Music and Sound Effects', 'MARCO CAPRELLI'], ['PC Version', 'RICCARDO BALLARINO'], ['Project Manager', 'LOVRANO CANEPA'], ['Production', 'BRUNO BOZ'], ['Special Thanks to', 'LUIGI BENEDICENTI - GILDA and DANILO'], ['Copyright 1992 EUCLIDEA s.r.l Genova - ITALY', 'All rights reserved'], ['CLICCA PER COMINCIARE', '']];
  const FATTA = [['COMPLIMENTI!', 'HAI FINITO QUESTA PARTE', 'ORA COMPLETA IL RESTO', "DELL'AVVENTURA"]], FATTE = [['COMPLIMENTI!', 'HAI FINITO LE TRE PARTI', "DELL'AVVENTURA", 'ED ORA IL GRAN FINALE']];
  /* disegno a matita dei titoli (cb_Sketch): 342 punti x,y uno dopo l'altro, due cifre in base 36 ciascuno */
  const TRATTO = ('2s1y301y381y3g1y3o1y3w1y441y4c1y4k1y4s1y501y581y5g1y5o1y5w1y641y6c1y6k1y6s1y701y781y731u7322732a732i732q732y7336733e733m733u7342734a734i784770476s476k476c4764475w475o475g47584750474s474k474c4744473w473o473g47384730472s472u1u2u222u2a2u2i2u2q2u2y2u362u3e2u3m2u3u2u422u4a2u4i3w41491u4922492a492i492q492y4936493e493m493u4942494a494i4g255o1u5o225o2a5o2i5o2q5o2y5o365o3e5o3m5o3u5o425o4a5o4i5m284x283l2a3i2a3g2d3g2k3i2m3k2m3m2k3m2c3k2a3c2a3g2m3b2p3832383c3a3e3d3c3d343c343c2z3f2u3e333o333p2u3q343p343p3d3s3d3u3c3u303r2p3p2n3m2n3k2p3i2p3f2n3g333g353d383d3t3a3w3a3y3e3y3j3t3j3n3i3n3i3b3k3b3k3n3k3v3o403s403s3y3p3v3p383m354y2a4w2c4w2e4u2g4v2h4v2m4y2p512p542m542i552h552g532e532c512a4y2a4u2i4r2j4r314u3654365831582j552i582k5a2k5d2n5g2v5g315d3a5c3b593b5739593757365a345a2y4p2y4p344s364q374s394q3b4n3b4j314j2v4m2n4p2k4r2k4s3b4s3g4r3g4r3o4s3o4s3v4p3y4p404u404u3x4y3w4y3r4x3q4x3f4y3d503d503h513h513r503r503w523w55415041593z563w563n573m57395o325w30632x612w612s642s642o672e6d2a6f2a6k2e6n2l6p2t6r2s6r2x6o2x6k2t6k2m6h2n6h2i6f2g6c2g6b2c6b2g692k6c2p6f2p6h2n6j2l6c2q682s682x6a2z6836683b6k3b6k356i2z6k2y6k2r6f2r6f2t692x6b2w6e2x6k2m6i2z6f2z6f2y6d2y6d2z6a2z673064336435623760376033642z642x652w6n2w6o2x6o2z6s336s366r376q376o356o336k2z6k3e6j3f6j3j6k3k6k3o6j3p6j3v6k3w6k3z6l416h416h3z6f3x6f406f3t6g3s6g3q6f3p6f3h6e3g6e3c6d3h6d3p6c3q6c3s6d3t6d406d3v6b4167416840683w6a3v693p683o683k693j693g683f683b').match(/.{4}/g).map(q => [parseInt(q.slice(0, 2), 36), parseInt(q.slice(2), 36)]);
  const PERCORSI = new Map(), ISOLE = new WeakMap(), SCENETTE = new WeakMap();       // pavimenti gia' calcolati

  /* dove fermarsi per non coprire chi si ha davanti (sfondo/zona, ai piedi) */
  const LUOGHI = /^(residenza|portares|museo|top|radio)$/;       // posti segnati come oggetti fissi: il clic ci va davanti
  /* davanti alla residenza la strada per la piazza era un angolino di 20 punti sotto l'uscita del parco: si clicca tutta la strada disegnata */
  const USCITE_LARGHE = { 'resest/via2': [252, 173, 320, 200], 'plaza3/piazza': [134, 185, 180, 201] };
  /* davanti al museo l'uscita per la piazza e' una fascia larga e invisibile in mezzo alla strada: chi voleva andare a destra, verso il cestino, ci finiva dentro.
     Per uscire si tocca il fondo della strada a sinistra (USCITE_LARGHE); il resto della fascia si attraversa */
  const stretta = (m, z) => !!m.stanza && m.stanza.bg === 'plaza3' && z.n === 'piazza' && !!z.loc;
  const ACCANTO = { 'hotsushi/chan': [56, 150], 'hotsushi/bottega': [56, 150], 'caveau/cubo': [262, 150] };
  /* scale come si vedono nel disegno (sfondo/zona): solo per il clic, lo scatto resta quello originale */
  const SCALE = { 'museum/salita': [2, 116, 36, 200], 'museum/discesa': [0, 12, 36, 92], 'market/salita': [84, 152, 132, 178], 'market/discesa': [186, 108, 230, 142] };
  /* bersagli minuscoli: per posarci un oggetto basta arrivare vicino (l'originale chiedeva 6x4 pixel esatti) */
  const LARGHE = { 'caveau/anti': [70, 43, 95, 62], 'caveau/anti2': [141, 43, 166, 62], 'caveau/anti3': [213, 43, 238, 62], 'labo1/nocolpo': [-2, -2, 100, 200] };      // nocolpo: il robot fermo al suo posto non si colpisce, nemmeno dal bordo sinistro
  /* chi passa per strada: nel 1992 correva (90 unita' al secondo, un uomo ne fa 45). Stesso percorso, stessa partenza e stesso arrivo, ma al passo giusto:
     il ciclo dura di piu' e ogni fotogramma sposta di meno. numero = velocita' rispetto all'originale */
  const PASSO = { 'disk3/punkpassa': .56, 'disk3/punkpassa3': .54, 'disk3/monacopassa3': .47, 'disk3/polipassa': .5, 'disk3/geipassa': .46, 'disk3/passa': .72, 'disk3/passa2': .46, 'disk3/passa4': .7, 'disk3/ripassa': .52, 'disk3/ripassa3': .52, 'disk3/riripassa3': .52, 'disk3/passapl3': .52, 'disk3/losco': .8, 'disk3/losco2': .8,
    'disk3/dinop': .45, 'disk3/dinopa': .45, 'disk3/donnap': .45, 'disk3/donnapa': .45, 'disk3/donnap2': .45, 'disk3/donnap2a': .45, 'disk3/doughp2': .45, 'disk3/doughp2a': .45, 'disk3/vdonnapa': .45, 'disk3/vdoughp': .45, 'disk3/vdoughpa': .45, 'disk2/uscita': .5, 'disk2/entrata': .5, 'disk2/improg': .5, 'disk2/improga': .5 };
  const pronti = {};
  /* la pallina del pacinko vista da vicino: nel 1992 scendeva in due secondi lungo una riga fissa. Qui la muove palline.js con i rimbalzi veri; allo script resta solo il tempo, chi vince e chi perde non cambia */
  const PARTITA = { 'disk2/pallina': 30, 'disk2/vince': 150, 'disk2/perde': 132 };
  function andatura(chiave, P) {
    if (PARTITA[chiave] && P) return pronti[chiave] || (pronti[chiave] = [...(chiave === 'disk2/pallina' ? [['=', 'x', '158'], ['=', 'y', '10']] : []), ['LOOP', String(PARTITA[chiave])], ['SHOW'], ['ENDLOOP'], ['ENDSCRIPT']]);
    const r = PASSO[chiave]; if (!r || !P) return P; if (pronti[chiave]) return pronti[chiave]; const O = P.map(o => o.slice());
    for (let i = 0; i < O.length; i++) {
      if (O[i][0] !== 'LOOP' || !(+O[i][1] > 0)) continue; let j = i; while (O[j][0] !== 'ENDLOOP') j++; const c = O.slice(i + 1, j), sposta = o => /^(INC|DEC)$/.test(o[0]) && /^[xy](\.|$)/.test(o[1]) && /^\d+$/.test(o[2]), mosse = c.filter(sposta); if (!mosse.length) { i = j; continue; }
      const mostra = c.filter(o => o[0] === 'SHOW').length, mio = mosse.some(o => /yourself/.test(o[1])), n = +O[i][1];
      if (mostra > 1) {                                   // passi a scatti (fermo, fermo, salto): lo stesso spazio, ma continuo
        const pose = c.filter(o => o[0] === '=').map(o => o[2]), N = Math.round(n * mostra / r), T = {}; for (const o of mosse) T[o[1]] = (T[o[1]] || 0) + (o[0] === 'INC' ? 1 : -1) * +o[2] * n; const f = c.find(o => o[0] === '='), nuovo = [['LOOP', String(N)], ...Object.keys(T).map(k => [T[k] < 0 ? 'DEC' : 'INC', k, (Math.abs(T[k]) / N).toFixed(6)]), ...(f ? [['=', f[1], pose[0]]] : []), ['SHOW'], ['ENDLOOP', Object.keys(T)]];
        O.splice(i, j - i + 1, ...nuovo); i += nuovo.length - 1; continue;
      }
      if (mio && mosse.some(o => o[3] || +o[2] % 2)) { i = j; continue; }      // il protagonista resta su posizioni intere
      const N = mio ? n * 2 : Math.round(n / r), q = n / N; O[i][1] = String(N); O[j] = ['ENDLOOP', [...new Set(mosse.map(o => o[1]))]];
      for (let h = i + 1; h < j; h++) { const o = O[h]; if (sposta(o)) { const v = (o[3] ? 1 / +o[2] : +o[2]) * q; O[h] = [o[0], o[1], mio ? String(v) : v.toFixed(6)]; } else if (/^(INC|DEC)$/.test(o[0]) && o[3]) o[2] = String(Math.max(1, Math.round(+o[2] / q))); }
      i = j;
    }
    return pronti[chiave] = O;
  }
  /* Chan apre bottega: si gira a prendere la cassetta, la posa sul banco e comincia. Nell'originale erano tre giri su se stesso in meno di un secondo */
  const CALMI = new Map();
  function calma(n, p) {
    if (!p) return p; if (CALMI.has(p)) return CALMI.get(p); let q = p;
    if (n === 'disk3/cartello') {
      const i = p.o.findIndex((o, k) => o[0] === 'LOOP' && p.o[k + 1] && p.o[k + 1][0] === 'INC' && p.o[k + 1][1] === 'f.mette'), posa = (f, n) => [['=', 'f.mette', String(f)], ['LOOP', String(n)], ['SHOW'], ['ENDLOOP']];
      if (i >= 0) q = Object.assign({}, p, { o: [...p.o.slice(0, i), ...posa(1, 16), ...posa(2, 14), ...posa(3, 14), ...p.o.slice(i + 4)] });
    } else if (n === 'disk1/lhand') {                      // dopo il prologo: diciassette secondi di scrivania vuota e buia (porta, passi, luce) sembravano un blocco. Si parte dal foglio che arriva
      const i = p.o.findIndex(o => o[0] === 'LOOP'), j = p.o.findIndex((o, k) => o[0] === 'LOOP' && p.o[k + 1][0] === 'INC'); if (i > 0 && j > i) q = Object.assign({}, p, { o: [...p.o.slice(0, i), ...p.o.slice(j)] });
    } else if (/^disk3\/d?metro(arr|va)?$/.test(n)) q = Object.assign({}, p, { o: treno(p.o) });
    CALMI.set(p, q); return q;
  }
  /* il treno frena quando arriva e prende velocita' quando riparte, le porte partono e si fermano dolcemente: stessi tempi e stessi punti di arrivo dell'originale, dove tutto andava a velocita' fissa */
  function treno(l) {
    const r = [];
    for (let i = 0; i < l.length; i++) {
      const fine = l[i][0] === 'LOOP' ? l.findIndex((o, k) => k > i && o[0] === 'ENDLOOP') : -1, dentro = fine > 0 ? l.slice(i + 1, fine) : [], mosse = dentro.slice(0, -1);
      if (fine < 0 || !mosse.length || dentro[dentro.length - 1][0] !== 'SHOW' || !mosse.every(o => /^(INC|DEC)$/.test(o[0]) && /^x(\.|$)/.test(o[1]) && o.length === 3)) { r.push(l[i]); continue; }
      const n = +l[i][1], corsa = n === 59 ? u => 1 - Math.pow(1 - u, 1.9) : n === 50 ? u => u * u * (.6 + .4 * u) : u => u * u * (3 - 2 * u);
      for (let j = 0; j < n; j++) { for (const o of mosse) { const tot = n * o[2], d = Math.round(tot * corsa((j + 1) / n)) - Math.round(tot * corsa(j / n)); if (d) r.push([o[0], o[1], String(d)]); } r.push(['SHOW']); }
      i = fine;
    } return r;
  }
  class Motore {
    constructor(dati, avvisi) {
      this.d = dati;
      this.ui = Object.assign({ suono: NIENTE, piena: NIENTE, fermaSuoni: NIENTE, ambiente: NIENTE, musica: NIENTE, fermaMusica: NIENTE,
        cambioStanza: NIENTE, oggetto: NIENTE, punti: NIENTE, speciale: NIENTE, fine: NIENTE, finita: NIENTE }, avvisi || {});
      this.finiti = new Set();
      this.azzera();
    }

    azzera() {
      this.car = null; this.mini = false; this.travestita = false;
      this.globali = new Set(); this.locali = {}; this.inv = []; this.punti = 0; this.foglie = 0;
      this.stanza = null; this.nome = null; this.zone = []; this.comuni = [];
      this.pg = { n: 'yourself', k: 'A', yourself: true, f: { ACTIVE: 1, NONAME: 1, CHARACTER: 1 }, x: 0, y: 0, z: 0, fr: 0, w: 48, h: 64, t: 'YOU' };
      this.tick = 0; this.cicli = new Map(); this.cammino = null; this.passo = 0; this.evento = null; this.attesa = null; this.cambio = null;
      this.modale = null; this.bloccato = false; this.trappola = null; this.portaFatta = null; this.finita = false; this.musicaScelta = null; this.musicaOra = null;
      this.finto = null; this.pausa = null; this.buio = false; this.faro = null; this.foglio = null; this.segni = []; this.tratto = 0; this.esito = null; this.mascheraTagliata = false;
    }

    // ---------- partenza, salvataggio
    nuova(car) { this.azzera(); this.cambiaStanza(INIZI[car]); }

    salva() {
      if (!this.nome || !this.pronto() || this.finto || TITOLO.test(this.nome)) return null;
      const l = {}; for (const k in this.locali) l[k] = [...this.locali[k]];
      return { v: 1, car: this.car, mini: this.mini, travestita: this.travestita, stanza: this.nome.split('/')[1], x: this.pg.x, y: this.pg.y, fr: this.pg.fr,
        punti: this.punti, globali: [...this.globali], locali: l, inv: this.inv.slice(), foglie: this.foglie, musica: this.musicaScelta, suona: this.musicaOra, scena: this.fotoScena(),
        ...(this.cicli.size && { cicli: [...this.cicli] }), ...(this.sarc && { sarc: { libero: this.sarc.libero, posti: [1, 2, 3, 4, 5].map(n => this.cerca('sarc' + n).r.slice()) } }) };
    }

    carica(s) { this.riprendi(s); this.ripara(); this.riprendiMusica(s); }
    /* salvataggi rimasti bloccati prima delle correzioni: Dino uscito dal museo senza aver risolto i sarcofagi, fermo fuori dallo schermo */
    ripara() {
      const h = this.cerca('entrata'); if (h && this.respinge(h)) h.f.CLOSED = 1;
      const q = this.locali['dinoit/museo'], fuori = this.pg.x >= 320 || this.pg.y >= 200; if (this.car !== 'dino' || !q || q.has('FINITO')) return;
      if (this.nome === 'dinoit/estmuseo' && fuori) { this.inizio = [180, 120]; this.cambiaStanza('museo.dino'); } if (this.nome === 'dinoit/museo') this.cerca('esterno').f.CLOSED = 1;
    }
    /* quasi tutte le stanze tengono la musica di quella prima (parchi, spettacolo): dal salvataggio va rimessa quella che si sentiva */
    riprendiMusica(s) {
      let n = s.suona; if (n === undefined) n = this.stanza.bg === 'night' && this.buio ? 'action' : /^parco/.test(this.stanza.bg) && s.musica === 'bosco' ? 'bosco' : this.musicaOra;      // salvataggi di prima: non lo dicevano
      if (n === this.musicaOra) return; this.musicaOra = n; if (n) this.ui.musica(n); else this.ui.fermaMusica();
    }
    riprendi(s) {
      this.azzera();
      this.punti = s.punti; this.globali = new Set(s.globali); this.inv = s.inv.slice(); this.foglie = s.foglie || 0; this.travestita = !!s.travestita; this.musicaScelta = s.musica || null;
      for (const k in s.locali) this.locali[k] = new Set(s.locali[k]);
      this.inizio = [s.x, s.y, s.fr];
      const Z = this.rimandati = []; this.cambiaStanza(s.stanza + '.' + (s.mini ? 'mini' : '') + s.car); this.rimandati = null;      // i suoni d'ingresso servono solo se la scena non si rimette com'era
      if (this.rimettiScena(s.scena, s)) { this.cicli = new Map(s.cicli || []); for (const [c, [n, fr]] of this.cicli) this.ui.suono(n, c, true, fr); if (s.sarc) this.sarc = { libero: s.sarc.libero, mossa: null }; return; }
      for (const z of Z) this.suona(z);
      if (s.sarc && this.stanza.bg === 'museum' && !this.flagLocali().has('FINITO')) { this.sarc = { libero: s.sarc.libero, mossa: null }; s.sarc.posti.forEach((r, i) => { const a = this.cerca('sarc' + (i + 1)); this.trasla(a.n, r[0] - a.r[0], a.r[1] - r[1]); }); }
    }

    /* stato esatto della stanza (cose prese, rotte, spostate, animazioni): nell'originale si perdeva uscendo, qui serve per salvare ovunque */
    fotoScena() {
      const S = this.stanza.z, di = z => { const o = {}; for (const k of ['f', 'r', 'x', 'y', 'z', 'fr', 'var', 'ip', 'giri', 'giro']) if (z[k] !== undefined) o[k] = z[k]; return o; }, qui = this.zone.filter(z => z.stanza === this.nome), resto = [];
      for (const z of this.zone) if (z.stanza !== this.nome) { const D = this.d.stanze[z.stanza], i = D ? D.z.findIndex(q => q.n === z.n && q.t === z.t && q.o === z.o) : -1; if (i >= 0) resto.push([z.stanza, i, di(z)]); }
      return qui.length === S.length ? JSON.parse(JSON.stringify({ n: S.length, zone: qui.map(di), resto, comuni: this.comuni.map(di), timbri: this.timbri || [], buio: !!this.buio, faro: this.faro || null, tagliata: !!this.mascheraTagliata, porta: this.zone.indexOf(this.portaFatta) < 0 ? null : [this.portaFatta.stanza, this.portaFatta.n], trappola: this.zone.indexOf(this.trappola) < 0 ? null : [this.trappola.stanza, this.trappola.n] })) : null;
    }
    rimettiScena(c, s) {
      const qui = this.zone.filter(z => z.stanza === this.nome); if (!c || c.n !== this.stanza.z.length || qui.length !== c.n || this.comuni.length !== c.comuni.length) return false;
      const metti = (z, o) => { for (const k in o) z[k] = JSON.parse(JSON.stringify(o[k])); };
      const resto = c.resto.map(([k, i, o]) => { const z = this.viva(this.d.stanze[k].z[i], k); this.misura(z); metti(z, o); return z; }); this.zone = resto.concat(qui); qui.forEach((z, i) => metti(z, c.zone[i])); this.comuni.forEach((z, i) => metti(z, c.comuni[i]));
      this.timbri = c.timbri; this.buio = c.buio; this.faro = c.faro; this.mascheraTagliata = c.tagliata; this.modale = null; this.evento = null; this.attesa = null; this.cambio = null; this.cammino = null; this.bloccato = false; this.pausa = null;
      const chi = q => q && this.zone.find(z => z.stanza === q[0] && z.n === q[1]) || null; this.portaFatta = chi(c.porta); this.trappola = chi(c.trappola);      // soglia o pedana su cui si trova gia': non deve scattare di nuovo
      // i comandi d'ingresso della stanza sono appena girati una seconda volta: segni e borsa tornano quelli salvati
      this.globali = new Set(s.globali); this.inv = s.inv.slice(); this.punti = s.punti; this.foglie = s.foglie || 0; for (const k in s.locali) this.locali[k] = new Set(s.locali[k]); return true;
    }

    // ---------- immagini (misure)
    trova(nome, disco) {
      if (!nome) return null;
      const I = this.d.immagini, D = disco || (this.stanza && this.stanza.disk);
      if (D && I[D + '/' + nome]) return D + '/' + nome;
      for (const k of ['disk0', 'disk1', 'disk2', 'disk3', 'disk4']) if (I[k + '/' + nome]) return k + '/' + nome;
      return null;
    }
    nomePg() { return this.finto || (this.mini ? 'mini' : '') + this.car + (this.car === 'donna' && this.travestita ? 'tras' : ''); }

    // ---------- personaggio e stanze
    impostaPg(nome) {
      nome = nome.toLowerCase(); const mini = nome.startsWith('mini'); let base = mini ? nome.slice(4) : nome;
      if (base.endsWith('tras')) { base = base.slice(0, -4); this.travestita = true; }
      if (!CARTELLE[base]) { this.finto = this.trova(nome) ? nome : null; this.misuraPg(); return; }      // figure delle schermate (doughr, dinor...): si vedono, ma la storia resta quella
      this.finto = null; this.mini = mini;
      if (base !== this.car) {
        this.car = base; this.comuni = [];
        const c = this.d.stanze[CARTELLE[base] + '/common'];
        if (c) this.comuni = c.z.map(z => this.viva(z, CARTELLE[base] + '/common', c.lf));
      }
      this.misuraPg();
    }
    misuraPg() { const k = this.trova(this.nomePg(), 'disk0'), i = k && this.d.immagini[k]; if (i) { this.pg.w = i[1]; this.pg.h = i[2]; this.pg.quanti = i[3]; } this.pg.img = this.nomePg(); this.pg.chiave = k; }

    viva(z, stanza) {
      const f = {}; for (const n of z.f) f[n] = 1;
      const o = Object.assign({}, z, { f, stanza }); if (z.r) o.r = z.r.slice();
      if (z.k === 'A') {
        const p = z.p || [0, 0, 0]; o.x = p[0]; o.y = p[1]; o.z = p[2] || 0; o.fr = 0;
      }
      return o;
    }
    misura(z) {
      const k = z.img && this.trova(z.img), i = k && this.d.immagini[k];
      z.chiave = k; z.w = i ? i[1] : 0; z.h = i ? i[2] : 0; z.quanti = i ? i[3] : 0;
      if (z.k === 'A') {
        const p = z.s && calma(this.stanza.disk + '/' + z.s, this.d.programmi[this.stanza.disk + '/' + z.s]);
        if (p) { z.prog = andatura(this.stanza.disk + '/' + z.s, p.o); z.var = {}; for (const v in p.v) z.var[v] = p.v[v].slice(); z.ip = 0; z.giri = 0; z.giro = 0; }
      }
    }

    chiaveStanza(n) {
      const a = this.car && CARTELLE[this.car] + '/' + n;
      if (a && this.d.stanze[a]) return a;
      return this.d.stanze['it/' + n] ? 'it/' + n : null;
    }

    cambiaStanza(dest) {
      const p = dest.toLowerCase().split('.');
      if (p[1] === 'slide') {
        this.cambio = null; const resto = p.slice(2).join('.');
        if (p[0] === 'endlesstgz') this.globali.add('ASFALTO');      // vista una volta basta: da qui in poi quella parte della strada e' chiusa, vedi cieca
        this.modale = { tipo: 'slide', img: this.trova(p[0], 'disk0') || this.trova(p[0]), testo: this.testoSlide || null, fatto: () => this.cambiaStanza(resto) };
        return;
      }
      if (p[1]) this.impostaPg(p[1]);
      const k = this.chiaveStanza(p[0]);
      if (!k) { this.errore = 'stanza inesistente: ' + dest; this.cambio = null; return; }
      // le zone "da inventario" delle stanze lasciate restano valide, come nell'originale
      const restano = this.zone.filter(z => z.k === 'Z' && z.r && (z.r[1] === -1 || z.r[0] === -2) && z.stanza !== k);
      const S = this.d.stanze[k];
      this.nome = k; this.stanza = S; this.cammino = null; this.evento = null; this.attesa = null; this.cambio = null; this.trappola = null; this.portaFatta = null;
      this.sarc = null; this.timbri = []; this.buio = false; this.faro = null; this.foglio = null; this.segni = []; this.tratto = 0; this.esito = null; this.mascheraTagliata = false; this.pausa = null;                // l'originale ricarica sfondo e posizioni a ogni ingresso
      this.zone = restano.concat(S.z.map(z => this.viva(z, k)));
      for (const z of this.zone) this.misura(z);
      for (const z of this.comuni) this.misura(z);
      this.testoSlide = null; for (const z of S.z) if (z.st) this.testoSlide = z.st;
      const gia = !!this.locali[k]; if (!gia) this.locali[k] = new Set(S.f0 || []); else this.locali[k].add('VISITED');      // come nell'originale: VISITED vale solo da quando si rientra, per tutta la prima visita e' spento
      this.camminabile = this.percorso(S);
      const i = this.inizio || S.start; this.inizio = null;
      if (i) { this.pg.x = i[0]; this.pg.y = i[1]; this.pg.fr = i[2] || 0; }
      if (S.musica) this.musicaScelta = S.musica;
      this.misuraPg(); this.pg.z = this.pg.y + this.pg.h;
      /* dove l'originale non dice da che parte guarda, guardava sempre a destra: anche chi arrivava da destra, e non si capiva piu' da dove si era venuti */
      if (i && i[2] === undefined) { const v = this.pg.quanti === 24 ? [0, 9, 18, 21] : [0, 7, 14, 17], x = i[0] + (this.pg.w >> 1); this.pg.fr = x >= 215 ? v[1] : x > 105 && /^parco/.test(S.bg) && this.andava !== undefined ? v[this.andava] : 0; }
      this.andava = undefined; this.cicli = new Map(); this.ui.fermaSuoni(true);
      this.ui.cambioStanza(k);
      if (k === 'doughit/pacinko' && !['PALLINA', 'PALLINE', 'VASOPALLE'].some(o => this.ha(o)) && !(this.flagLocali().has('GOTSIGARI') && this.globali.has('CONTAPALLE'))) this.flagLocali().delete('GOTPALLINA');      // finite le palline: lo sportello ne da' un'altra
      if (k === 'doughit/endtgz' && this.ha('BIGLIETTOSUMO')) this.globali.add('MONASTERO');      // chi parlava al taxista senza dargli il biglietto non trovava piu' il taxi
      if (k === 'donnait/casadough' && this.globali.has('FINITO')) this.globali.delete('MANDATO');      // lettera gia' consegnata: la scena non si ripete
      this.esegui(S.c, null);
      if (k === 'donnait/resint' && this.flagLocali().has('FINE')) this.cerca('katana').f.REMOVE = 1;      // gia' presa
      if (k === 'donnait/resest' && this.flagLocali().has('ASSUNTA') && !this.locali['donnait/resint']) this.cerca('residenza').f.CLOSED = 0;      // assunta ma mai entrata: nel 1992, uscendo dalla piazza, la porta restava chiusa per sempre
      if (S.bg === 'titledesk') this.buio = false;      // la luce la accendeva chi entrava: vedi calma
      const dopo = () => this.esegui(S.ac, null);
      if (S.suono) this.ui.ambiente(S.suono.toLowerCase());
      if (S.com && !gia) this.modale = { tipo: 'commento', testo: S.com, fatto: dopo };
      else dopo();
    }

    percorso(S) {
      const b = this.d.percorsi[S.disk + '/' + (S.mask || S.bg)] || this.d.percorsi[S.disk + '/' + S.bg];
      if (!b) return null; if (PERCORSI.has(b)) return PERCORSI.get(b);
      const t = typeof atob === 'function' ? atob(b) : Buffer.from(b, 'base64').toString('latin1'), a = new Uint8Array(8000);
      for (let n = 0; n < 8000; n++) a[n] = t.charCodeAt(n);
      PERCORSI.set(b, a); return a;
    }
    libero(x, y) { const n = y * 320 + x; return !!this.camminabile && n >= 0 && n < 64000 && (this.camminabile[n >> 3] >> (7 - (n & 7)) & 1) === 1; }

    // ---------- condizioni e comandi
    flagLocali() { return this.locali[this.nome] || (this.locali[this.nome] = new Set()); }
    vale(i) { if (!i) return true; const s = i.g ? this.globali : this.flagLocali(); return i.f.every(([n, si]) => s.has(n) === !!si); }

    cerca(nome) {
      if (nome === 'yourself') return this.pg;
      // come nell'originale: prima le zone, poi le animazioni; con due zone dello stesso nome vale la prima (il "cd" del market: l'oggetto, non lo scaffale)
      const qui = q => q.n === nome && q.stanza === this.nome; let z = this.zone.find(q => q.k === 'Z' && qui(q)); if (z) return z;
      for (let n = this.zone.length - 1; n >= 0; n--) if (this.zone[n].n === nome) return this.zone[n];
      for (let n = this.comuni.length - 1; n >= 0; n--) if (this.comuni[n].n === nome) return this.comuni[n];
      return null;
    }

    esegui(lista, zona) {
      if (!lista) return;
      for (let n = lista.length - 1; n >= 0; n--) {
        const c = lista[n]; if (!this.vale(c.i)) continue; this.fatti = (this.fatti || 0) + 1;
        const a = c.a, z = typeof a[0] === 'string' ? this.cerca(a[0]) : null;
        switch (c.c) {
          case 'SET': for (const [g, f] of a) (g ? this.globali : this.flagLocali()).add(f); break;
          case 'CLEAR': for (const [g, f] of a) (g ? this.globali : this.flagLocali()).delete(f); break;
          case 'TOGGLE': for (const [g, f] of a) { const s = g ? this.globali : this.flagLocali(); s.has(f) ? s.delete(f) : s.add(f); } break;
          case 'START': if (z) z.f.ACTING = 1; break;
          case 'STOP': if (z) { if (z.n === 'sposta' && z.f.ACTING && /labo1$/.test(this.nome)) this.ronzio(); z.f.ACTING = 0; } break;      // il robot colpito mentre torna indietro continuava a ronzare
          case 'SPEAK': if (z && z.t === 'HEAR') this.suona(z); else if (z && a[0] !== 'pwd') this.attesa = z; break;   // "pwd" = domanda dal manuale: tolta
          case 'GET': if (z && z.t === 'HEAR') { if (!/pacinkoexa$/.test(this.nome) && z.n !== 'fran') this.suona(z); } else if (z) { z.f.FIXED = 0; if (this.prendi(z)) this.esegui(z.c, z); } break;
          case 'LOCATION': this.cambio = a[0]; break;
          case 'OPEN': if (z) z.f.CLOSED = 0; break;
          case 'CLOSE': if (z) z.f.CLOSED = 1; break;
          case 'ON': if (z) { z.f.REMOVE = 0; z.f.ACTIVE = 1; } break;
          case 'OFF': if (z) z.f.REMOVE = 1; break;
          case 'CALL': this.chiama(a[0], zona); break;
          case 'DROP': if (a[0] === 'VASO' && zona && zona.n === 'vasobara2') { this.togli('VASOPALLE'); this.prendi(this.cerca('palline')); } else this.togli(a[0]); break;      // Chan si tiene il vaso e rende le palline: nel 1992 cercava il vaso vuoto e ne regalava uno a ogni scambio
          case 'MOVE': this.camminaVerso(a[0], a[1]); break;
          case 'QUIT': this.finita = true; this.ui.fine(); break;
        }
      }
    }

    chiama(n, zona) {
      switch (n) {
        case 'score': this.punti += 5; this.ui.punti(this.punti); break;
        case 'offmouse': this.bloccato = true; break;
        case 'onmouse': { const f = this.cerca('finito'); this.bloccato = this.stanza.bg === 'museum' && !!(f && f.f.ACTING); break; }   // durante il crollo dei sarcofagi i clic restano fermi
        case 'movesarc': this.spostaSarcofago(zona); break;
        case 'startmusic': this.musicaOra = this.musicaScelta; this.ui.musica(this.musicaScelta); break;
        case 'closemusic': this.musicaOra = null; this.ui.fermaMusica(); break;
        case 'offsound': this.cicli.clear(); this.ui.fermaSuoni(false); break;
        case 'trasformata': this.travestita = !this.travestita; this.misuraPg(); break;
        case 'contafoglie': if (++this.foglie >= 6) this.globali.add('SFOGLIATO'); break;
        case 'zerofoglie': this.foglie = 0; break;
        case 'ridux': this.mini = true; this.misuraPg(); break;
        case 'finito': {
          this.finiti.add(this.car); this.ui.finita(this.car); const tutte = ['dino', 'donna', 'dough'].every(c => this.finiti.has(c)), chi = this.car;
          this.inv = []; this.globali = new Set(); this.locali = { [this.nome]: this.flagLocali() }; this.foglie = 0; this.travestita = false;      // l'originale azzera borsa, segni e stanze visitate
          this.modale = { tipo: 'titoli', pagine: tutte ? FATTE : FATTA, fatto: () => { if (tutte) this.cambio = 'estgrotta.drki'; else { this.finita = true; this.ui.fine(chi); } } };
          break;
        }
        // ---- effetti di scena, letti nel programma Amiga (cb_...). Lo schermo li disegna guardando questi campi
        case 'projector':                                   // riflettore: la prima volta spazza il palco, poi resta fermo su chi balla
          this.buio = true; if (this.faro) this.faro = [110, 25]; else { this.faro = [20, 50]; this.pausa = { tipo: 'faro', n: 0, durata: 210 }; } break;
        case 'hbon': this.buio = true; break;
        case 'hboff': this.buio = false; break;
        case 'fade': this.pausa = { tipo: 'dissolve', n: 0, durata: 19 }; break;
        case 'frankenstain': this.pausa = { tipo: 'scossa', n: 0, durata: 36 }; break;
        case 'startintro': this.bloccato = true; break;
        case 'endintro': this.ui.fermaMusica(); this.bloccato = false; this.modale = { tipo: 'titoli', pagine: TITOLI, tempo: 4000, fatto: () => { this.finita = true; this.ui.fine('intro'); } }; break;
        case 'endcomment': if (this.stanza.fine) this.modale = { tipo: 'commento', testo: this.stanza.fine, fatto: null }; break;
        case 'movesheet': if (this.foglio === null) this.foglio = 319; if (this.foglio > 66) this.foglio -= 16; break;      // il foglio scivola sul tavolo da destra
        case 'sketch': {                                    // un tratto di matita: scopre il disegno sotto la punta e porta li' la mano
          const q = TRATTO[this.tratto], h = this.cerca('righthand'); if (!q) break;
          this.segni.push([0, ...(this.punta || [100, 50]), ...q]); this.punta = q; this.tratto++; if (h) { h.x = q[0]; h.y = q[1] - 20; } break;
        }
        case 'shade': { const h = this.cerca('righthand'); if (h) this.segni.push([1, h.x - 36, h.y - 36, h.x, h.y - 13]); break; }
        case 'setmask': this.mascheraTagliata = true; break; // da qui la cassa copre anche chi le sta davanti
        case 'testresult': { const s = this.testoSlide; this.esito = s ? [].concat(s).join('\\n').split(/\\n|\n/) : null; break; }
        default: this.ui.speciale(n, zona);
      }
    }

    // ---------- enigma dei sarcofagi (museo): sei posti, uno libero; il sarcofago toccato va nel posto libero. In ordine 1-2-3-4-5 da sinistra crolla tutto
    /* chiamata due volte per ogni spostamento: prima della spinta (misure per l'animazione) e alla fine (il sarcofago sta nel posto nuovo) */
    spostaSarcofago(zona) {
      const s = this.sarc || (this.sarc = { libero: 200, mossa: null }), P = this.cerca('sposta');
      if (!s.mossa) {
        const z = zona, x = z.r[0], d = s.libero - x, su = Math.trunc(d / 20), a = this.cerca(z.n + 'ani');
        s.mossa = { n: z.n, d, su }; P.z = s.libero; P.fr = z.r[1] - su; P.x = Math.abs(d) >> 1; P.y = d > 0 ? 2 : -2; s.libero = x;
        if (a) { a.x = x; a.y = z.r[1]; if (a.var.deltay) a.var.deltay[0] = 0; } return;
      }
      const { n, d, su } = s.mossa; s.mossa = null; this.trasla(n, d, su);
      if ([35, 68, 101, 134, 167].every((x, i) => this.cerca('sarc' + (i + 1)).r[0] === x)) { const f = this.cerca('finito').f; f.ACTIVE = f.ACTING = 1; this.flagLocali().add('FINITO'); }
    }
    trasla(n, d, su) { for (const q of [n, n + 'exa']) { const r = this.cerca(q).r; r[0] += d; r[2] += d; r[1] -= su; r[3] -= su; } }

    // ---------- inventario
    ha(o) { return this.inv.includes(o); }
    metti(o) { this.inv.push(o); this.ui.oggetto(o, true); }
    togli(o) { const n = this.inv.indexOf(o); if (n >= 0) { this.inv.splice(n, 1); this.ui.oggetto(o, false); } }
    /* vero = i comandi della zona vanno eseguiti (anche se l'oggetto e' "fisso"), falso = inventario pieno */
    prendi(z) {
      if (z.t !== 'GET') { if (z.t === 'DOOR') this.porta(z); return true; }
      if (z.f.FIXED) return true;
      const tante = o => o === 'PALLINA' ? 4 : 3, quanti = o => this.inv.filter(q => q === o).length, basta = o => quanti(o) >= (UNO_BASTA.test(o) ? 1 : TRE_BASTANO.test(o) ? tante(o) : 99);
      if (z.ic && basta(z.ic)) { z.f.REMOVE = 1; return true; }
      if (this.inv.length >= POSTI) { const doppio = this.inv.find(o => UNO_BASTA.test(o) && quanti(o) > 1 || TRE_BASTANO.test(o) && quanti(o) > tante(o)); if (!doppio) { this.ui.piena(); return false; } this.togli(doppio); }
      if (z.ic) this.metti(z.ic);
      z.f.REMOVE = 1; return true;
    }
    /* tende, cassetti, armadi: una volta aperti restano aperti, e si toccano le cose che ci sono dentro (nel 1992 un secondo clic li richiudeva) */
    contenitore(z) { return z.t === 'DOOR' && z.k === 'Z' && !z.loc && !z.f.LOCKED && /^(dispensa2?|cassetto\d|cont\d|arma\d|armadietto|cassapanca|cassetta|posta)$/.test(z.n); }
    /* uscendo con l'anta aperta alcune stanze (armadi dell'imperatore, fogne) se ne ricordavano e la riapertura contava come una chiusura: niente oggetti. Prima di aprire si rimette il segno su "chiuso" (i comandi vanno dall'ultimo al primo: scatta il segno, poi appaiono le cose) */
    allinea(z) { const T = (z.c || []).find(c => c.c === 'TOGGLE'), L = this.flagLocali(); if (!T) return; for (const [g, f] of T.a) { const o = !g && z.c.find(c => c.c === 'ON' && c.i && !c.i.g && c.i.f.some(q => q[0] === f)); if (o) { if (o.i.f.find(q => q[0] === f)[1]) L.delete(f); else L.add(f); } } }
    /* Hot Sushi nel prologo: senza cravatta si viene buttati fuori, ma nel 1992 la porta restava segnata come aperta e al secondo tentativo si entrava */
    /* i due capi della tangenziale non portano da nessuna parte: nel 1992 la vignetta "asfalto a perdita d'occhio" tornava ogni volta (deciso dal proprietario: una volta sola in tutta la partita) */
    cieca(z) { return !!z && /^endlesstgz\./i.test(z.loc || '') && this.globali.has('ASFALTO'); }
    respinge(z) { return z.n === 'entrata' && this.nome === 'drkiit/hotsushi' && !this.flagLocali().has('CRAVATTA'); }
    porta(z) { if (this.respinge(z)) { z.f.CLOSED = 1; return; } if (!z.f.LOCKED) z.f.CLOSED = z.f.CLOSED ? 0 : 1; }
    unisci(a, b) {
      if (!this.pronto() || a === b && this.inv.filter(o => o === a).length < 2) return null;
      const z = this.elenco().find(q => !q.f.REMOVE && q.t === 'MERGE' && (q.o1 === a && q.o2 === b || q.o1 === b && q.o2 === a));
      if (!z) return null;
      this.togli(z.o1); this.togli(z.o2); this.metti(z.o3); this.esegui(z.c, z); return z.o3;
    }

    // ---------- che cosa c'e' in un punto
    elenco() { if (this._e && this._ez === this.zone && this._ec === this.comuni) return this._e; this._ez = this.zone; this._ec = this.comuni; return (this._e = this.comuni.concat(this.zone).filter(z => z.k === 'Z').reverse()); }
    animazioni() { return this.zone.filter(z => z.k === 'A'); }
    visibile(a) { return !!a.f.ACTIVE && !a.f.REMOVE; }
    /* cosa: null = niente in mano, 'EXAMINE'... = quel verbo, {o:'KINZA'} = quell'oggetto */
    adatta(z, cosa) {
      if (!cosa) return !z.o;
      if (typeof cosa === 'string') return z.t === cosa && !z.o;
      return z.o === cosa.o;
    }
    colpisci(cosa, x, y) {
      const p = this.pg;
      for (const z of this.elenco()) {
        if (z.f.REMOVE || !z.r || z.t === 'MERGE') continue;
        const r = cosa && cosa.o && LARGHE[this.stanza.bg + '/' + z.n] || z.r, dentro = x > r[0] && x < r[2] && y > r[1] && y < r[3];
        const su = r[0] === -1 && x > p.x && x < p.x + p.w && y > p.y && y < p.y + p.h;
        if ((dentro || su) && this.adatta(z, cosa)) return z;
      }
      let v = null; for (const a of this.zone) if (a.k === 'A' && x > a.x && x < a.x + a.w && y > a.y && y < a.y + a.h && (!v || a.z < v.z) && this.visibile(a) && this.adatta(a, cosa)) v = a;
      return v;
    }

    // ---------- comandi del giocatore (semplificati: stesse zone e stesse condizioni dell'originale)
    pronto() { return !this.modale && !this.pausa && !this.bloccato && !this.cammino && !this.evento && !this.attesa && !this.cambio && !this.finita && !!this.stanza && !this.inScena(); }
    /* una scenetta che nasconde o fa ricomparire il personaggio (pugno del taxista, sarcofagi, tuffi): finche' non finisce i clic aspettano. Nell'originale si poteva uscire a meta' e restare invisibili */
    inScena() { const va = (...n) => this.zone.some(z => z.k === 'A' && z.f.ACTING && n.includes(z.n));
      if (this.nome === 'dinoit/labo1' && va('delay') || this.nome === 'doughit/basemon' && va('piatta') || this.nome === 'donnait/resest' && va('tuffo', 'segretario', 'sgocciola')) return true;      // scienziati che stanno per parlare, salto dalla piattaforma, tuffo dalla finestra
      if (this.stanza.bg === 'metro' && this.zone.some(z => z.k === 'A' && /^metro[rl2]?$/.test(z.n) && z.f.ACTING)) return true;      // treno in moto: un secondo biglietto adesso bloccava il viaggio dopo
      for (const z of this.zone) if (z.k === 'A' && z.f.ACTING && !z.f.LOOPING && z.prog) { let s = SCENETTE.get(z.prog); if (s === undefined) SCENETTE.set(z.prog, s = z.prog.some(o => (o[0] === 'ON' || o[0] === 'OFF') && o[1] === 'yourself')); if (s) return true; } return false; }
    /* azioni possibili a mani vuote in un punto; non dice mai che serve un oggetto */
    azioni(x, y) {
      const r = [], sopra = this.colpisci(null, x, y);
      for (const t of ['SPEAK', 'GET', 'DOOR']) { const z = this.colpisci(t, x, y); if (z && !this.inerte(z) && !stretta(this, z)) r.push({ t, z }); }
      if (sopra && sopra.t === 'COMMAND' && !this.inerte(sopra)) r.push({ t: 'COMMAND', z: sopra });
      const e = this.colpisci('EXAMINE', x, y); if (e) r.push({ t: 'EXAMINE', z: e });
      return r;
    }
    /* azione del clic semplice: quella della zona indicata dall'etichetta. "altre" = azioni che senza menu non si potrebbero mai scegliere,
       perche' la loro zona e' tutta coperta da quella che vince */
    /* zone che non fanno niente: porte bloccate senza effetti (solo disegno) e coperture senza nome che impediscono di prendere cio' che sta sotto */
    inerte(z) { if (z.n === 'esterno' && this.nome === 'dinoit/museo' && !this.flagLocali().has('FINITO')) return true;      // l'uscita dopo i sarcofagi: prima portava fuori dallo schermo, senza ritorno
      if (!z.f.CLOSED && this.contenitore(z)) return true;
      return !z.c && (z.t === 'DOOR' && !!z.f.LOCKED && !z.loc || z.t === 'GET' && !!z.f.FIXED && (!!z.f.NONAME || !z.l) || z.t === 'COMMAND'); }
    /* scale: nell'originale scattano solo se i piedi finiscono in una zona spesso minuscola. Qui si puo' cliccare tutta la scala disegnata */
    scale(x, y) {
      const p = this.pg; if (!this.visibile(p)) return null;
      for (const z of this.elenco()) {
        if (z.t !== 'TRAP' || z.f.REMOVE || !z.l || z.f.NONAME) continue; const r = this.area(z); if (!(x > r[0] - 3 && x < r[2] + 3 && y > r[1] - 3 && y < r[3] + 3)) continue;
        const a = this.isole(), fx = p.x + (p.w >> 1), fy = p.y + p.h, qui = fx >= 0 && fx < 320 && fy >= 0 && fy < 200 ? a[fy * 320 + fx] : 0; let d = 1e9, m = null;
        for (let j = Math.max(1, z.r[1] + 1); j < Math.min(200, z.r[3]); j++) for (let i = Math.max(1, z.r[0] + 1); i < Math.min(320, z.r[2]); i++) { const k = a[j * 320 + i]; if (!k || qui && k !== qui) continue; const e = (i - fx) ** 2 + (j - fy) ** 2; if (e < d) { d = e; m = [i, j]; } }
        if (m) return { t: 'SCALE', z, meta: m };
      }
      return null;
    }
    area(z) { return z.t === 'TRAP' && SCALE[this.stanza.bg + '/' + z.n] || z.r; }
    isole() {                                            // pezzi di pavimento separati fra loro (per esempio i piani del museo)
      if (!this.camminabile) return new Uint16Array(64000); if (ISOLE.has(this.camminabile)) return ISOLE.get(this.camminabile); const a = new Uint16Array(64000); let n = 0;
      for (let k = 0; k < 64000; k++) { if (a[k] || !this.libero(k % 320, k / 320 | 0)) continue; n++; const s = [k]; a[k] = n; while (s.length) { const q = s.pop(), x = q % 320, y = q / 320 | 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const u = x + i, v = y + j, w = v * 320 + u; if (u >= 0 && u < 320 && v >= 0 && v < 200 && !a[w] && this.libero(u, v)) { a[w] = n; s.push(w); } } } }
      ISOLE.set(this.camminabile, a); return a;
    }
    naturale(x, y) {
      const A = this.azioni(x, y), vedi = A.some(a => a.t === 'EXAMINE'), F = A.filter(a => a.t !== 'EXAMINE' && !(vedi && a.t === 'GET' && a.z.f.FIXED && !a.z.ic && !a.z.c && !LUOGHI.test(a.z.n))), sopra = this.colpisci(null, x, y), prima = F.find(a => a.z.n === 'radio' && a.t === 'GET') || F.find(a => a.z === sopra) || F[0] || this.scale(x, y) || A[0] || null;
      const coperta = z => { const s = prima.z; if (z === s) return false; if (s.k === 'A' || !s.r) return false; const r = z.k === 'A' ? [z.x, z.y, z.x + z.w, z.y + z.h] : z.r;      // anche una figura: il pacco nella cassetta della posta di Doug
        return r[0] >= s.r[0] && r[1] >= s.r[1] && r[2] <= s.r[2] && r[3] <= s.r[3]; };
      if (!F.length) for (const n in USCITE_LARGHE) { const [q, w] = n.split('/'), r = USCITE_LARGHE[n]; if (q === this.stanza.bg && x > r[0] && x < r[2] && y > r[1] && y < r[3]) { const z = this.cerca(w); if (z && !z.f.REMOVE) return { prima: { t: z.t, z }, altre: [] }; } }
      return { prima, altre: prima ? F.filter(a => a !== prima && coperta(a.z)) : [] };
    }
    etichetta(cosa, x, y) { const z = this.colpisci(cosa, x, y); return z && !z.f.NONAME && z.l ? z.l : null; }

    fai(z, x, y) {
      if (!this.pronto()) return false;
      if (z.n === 'top' && /parco17$/.test(this.nome)) { const d = this.cerca('risto') || this.cerca('mangiata'); if (d && (d.c || !d.f.CLOSED)) { z = d; x = 162; y = 138; } }      // tutto l'edificio porta alla porta del ristorante, se e' aperto
      if (this.cieca(z)) { if (this.ui.cieca) this.ui.cieca(); return false; }
      if (this.inutile(z)) { if (this.ui.muto) this.ui.muto(z); return false; }
      if (z.n === 'roboint' && this.nome === 'dinoit/labo1' && this.cerca('sposta').f.ACTING) return false;      // il robot si sta gia' muovendo: un secondo tocco toglieva i comandi
      if (z.n === 'buykinza' && this.nome === 'donnait/via1' && this.flagLocali().has('DATO50')) z = this.cerca('buykinza2');      // i primi 50 yen li ha gia' avuti
      if (z.t === 'DOOR' && !z.o && z.k === 'Z' && z.r && (!z.f.CLOSED || z.f.LOCKED) && (!z.f.NOWALK || !z.f.CLOSED && z.loc)) {
        const q = this.puntoDentro(z, x, y);
        if (q && this.visibile(this.pg)) {          // porta aperta o passaggio: basta camminarci dentro
          this.portaFatta = null; this.tornello(q[0], q[1]); this.camminaVerso(q[0], q[1]);
          if (z.f.LOCKED) this.evento = z;          // se all'arrivo la porta non e' scattata, ci prova come con il verbo
          return true;
        }
      }
      if (!z.f.NOWALK && this.visibile(this.pg)) { const q = ACCANTO[this.stanza.bg + '/' + z.n]; if (z.m && z.m[1]) { x = z.m[0]; y = z.m[1]; } else if (q) [x, y] = q; this.camminaVerso(x, y); }
      this.portaFatta = null; this.evento = z; return true;
    }
    /* gesti che nel 1992 si potevano ripetere all'infinito (oggetti e punti in piu', comandi persi) o che saltavano un enigma */
    inutile(z) {
      const L = this.flagLocali(), acceso = n => { const a = this.cerca(n); return !!a && !!a.f.ACTING; };
      switch (this.nome + '/' + z.n) {
        case 'dinoit/labo1/roboint': return L.has('COLPITO') && !acceso('sposta');                              // il robot e' a terra
        case 'donnait/resint/katana': return L.has('FINE') || !!this.cerca('cassaopen').f.REMOVE;               // sta dentro la cassaforte
        case 'doughit/fognecelle/putexplo': return !L.has('BUCATO');                                            // prima il buco
        case 'doughit/fognecelle/usa2': return L.has('ESPLOSO') || acceso('explo');
        case 'doughit/pacinkoexa/vinci': return L.has('VINCI');
        case 'donnait/museo/caveau': return this.pg.y + this.pg.h > 105;                                        // dal pian terreno si finiva fuori dal museo
      } return false;
    }
    usa(oggetto, x, y) { if (!this.pronto() || !this.ha(oggetto)) return false; const z = this.colpisci({ o: oggetto }, x, y); if (!z && this.autostop(oggetto, x, y)) return true; return z ? this.fai(z, x, y) : false; }
    /* il cartello in tangenziale: nel 1992 andava messo su un'auto in corsa, sullo schermo poco piu' di un secondo ogni nove. Basta la strada (o chi lo tiene): la prima auto giusta che arriva si ferma, vedi passoGioco */
    autostop(oggetto, x, y) {
      const p = this.pg; if (oggetto !== 'TIOKO' || this.nome !== 'donnait/tgz4' || !(y > 118 || x > p.x && x < p.x + p.w && y > p.y && y < p.y + p.h)) return false;
      this.aspettaAuto = true; if (this.ui.autostop) this.ui.autostop(); return true;
    }
    usaSuDiSe(oggetto) { const p = this.pg; return this.usa(oggetto, p.x + (p.w >> 1), p.y + (p.h >> 1)); }
    esaminaOggetto(oggetto) {
      const p = this.pg, z = this.pronto() && this.elenco().find(q => !q.f.REMOVE && q.r && q.r[0] === -1 && q.o === oggetto);
      return z ? this.fai(z, p.x + (p.w >> 1), p.y + (p.h >> 1)) : false;
    }
    /* scritta da mostrare sotto il puntatore a mani vuote */
    indica(x, y) { const a = this.naturale(x, y).prima; if (a && !a.z.f.NONAME && a.z.l) return { l: a.z.l, a }; if (this.stanza.bg === 'plaza3' && this.colpisci(null, x, y) === this.cerca('piazza')) return null;
      const z = this.elenco().find(z => !z.f.REMOVE && !z.f.NONAME && z.l && z.r && !z.o && z.t !== 'MERGE' && z.t !== 'TRAP' && x > z.r[0] && x < z.r[2] && y > z.r[1] && y < z.r[3]), l = z ? z.l : this.etichetta(null, x, y); return l ? { l } : null; }
    vai(x, y) { if (this.pronto()) { const u = this.cerca('piazza'); if (u && stretta(this, u) && !u.f.REMOVE) { const [a, b] = this.calpestabile(x | 0, y | 0); if (a > u.r[0] && a < u.r[2] && b > u.r[1]) { y = Math.max(b, 193); x = x < 170 ? u.r[0] - 6 : u.r[2] + 12; } } this.tornello(x, y); this.camminaVerso(x, y); } }
    /* nella metro la banchina e l'uscita sono due pavimenti staccati: chi clicca dall'altra parte sbatte contro il tornello, e lo si dice */
    tornello(x, y) {
      if (this.stanza.bg !== 'metro' || !this.ui.tornello || !this.visibile(this.pg)) return; const p = this.pg, a = this.suolo(p.x + (p.w >> 1), p.y + p.h), b = this.suolo(Math.round(x), Math.min(199, Math.max(128, Math.round(y)))); if (a && b && a[2] !== b[2]) this.ui.tornello();
    }

    /* il punto della porta piu' vicino al clic, prima fra quelli raggiungibili a piedi (alcuni pavimenti hanno strisce staccate) */
    /* il pavimento sotto i piedi, o il pixel di pavimento piu' vicino (certe stanze fanno comparire il personaggio un pixel fuori): [x, y, pezzo] */
    suolo(fx, fy, isola) {                                // con isola: solo su quel pezzo di pavimento
      const I = this.isole(); if (!I) return null;
      for (let g = 0; g < 24; g++) for (let j = -g; j <= g; j++) for (let i = -g; i <= g; i += Math.abs(j) === g ? 1 : 2 * g || 1) { const u = fx + i, v = fy + j; if (u >= 0 && u < 320 && v >= 0 && v < 200 && (isola ? I[v * 320 + u] === isola : I[v * 320 + u])) return [u, v, I[v * 320 + u]]; }
      return null;
    }
    puntoDentro(z, x, y) {
      const r = z.r, I = this.isole(), p = this.pg, fx = p.x + (p.w >> 1), fy = p.y + p.h, qui = (this.suolo(fx, fy) || [0, 0, 0])[2]; let m = null, d = 1e9;      // qui = il pavimento sotto i piedi, o quello piu' vicino
      for (let b = Math.max(0, r[1] + 1); b < Math.min(200, r[3]); b++) for (let a = Math.max(0, r[0] + 1); a < Math.min(320, r[2]); a++)
        if (this.libero(a, b)) { const q = (a - x) * (a - x) + (b - y) * (b - y) + (qui && I[b * 320 + a] !== qui ? 1e6 : 0); if (q < d) { d = q; m = [a, b]; } }
      return m;
    }

    /* i suoni partono subito: aspettando il turno delle altre zone, di due insieme se ne perdeva uno */
    suona(z) { if (this.rimandati) { this.rimandati.push(z); return; } const n = z.so[0].toLowerCase().replace('.snd', ''), c = +(z.so[1] || 1), fr = Array.isArray(z.fr) ? z.fr[0] : 0; if (z.f.LOOPING) this.cicli.set(c, [n, fr]); else this.cicli.delete(c); this.ui.suono(n, c, !!z.f.LOOPING, fr); }
    /* laboratorio: finito un rumore continuo (scossa, robot) resta il ronzio delle macchine */
    ronzio() { this.cicli.clear(); this.ui.fermaSuoni(false); const z = this.cerca('labo1snd'); if (z) this.suona(z); }

    // ---------- esecuzione di una zona
    avviaZona(z) {
      this.fatti = 0; let fermo = false; const poi = () => this.esegui(z.c, z);
      if (z.t === 'GET' && z.n === 'radio' && z.f.FIXED && this.ui.radio) this.ui.radio(this.flagLocali().has('GOTMAGNETE'));      // in piu' rispetto all'originale: si accende e si spegne
      if (/parco17$/.test(this.nome) && (z.n === 'top' || z.n === 'risto' && z.f.CLOSED) && this.ui.chiuso) this.ui.chiuso();
      switch (z.t) {
        case 'EXAMINE': this.modale = { tipo: 'esame', zona: z, img: z.img && z.img !== 'yourself' ? this.trova(z.img) : null, testo: z.d || [], fatto: poi }; return;
        case 'SPEAK': this.dialogo(z, poi); return;
        case 'DOOR': if (z.f.LOCKED && this.portaFatta === z) { this.portaFatta = null; return; } if (z.f.CLOSED && this.contenitore(z)) this.allinea(z); this.porta(z); break;
        case 'GET': fermo = !!z.f.FIXED && z.n !== 'radio'; if (!this.prendi(z)) return; break;
        case 'HEAR': this.suona(z); break;
      }
      poi(); if (!this.fatti && !z.o && (z.t === 'DOOR' ? z.f.LOCKED && z.f.CLOSED : z.t === 'GET' ? fermo : z.t === 'COMMAND') && !(/parco17$/.test(this.nome) && /^(top|risto)$/.test(z.n)) && this.ui.muto) this.ui.muto(z);      // un clic non resta mai senza risposta
    }

    // ---------- dialoghi
    dialogo(z, poi) {
      const m = this.modale = { tipo: 'dialogo', zona: z, fase: null, domanda: null, risposte: null, comandi: null, poi };
      if (!z.dg || !z.dg.length) return this.chiudiDialogo(); m.q = z.dg[0]; this.mostraDomanda();
    }
    mostraDomanda() { const m = this.modale; if (!m.q) return this.chiudiDialogo(); m.domanda = m.q; if (m.q.t !== 'NULL') { m.fase = 'domanda'; m.risposte = null; } else this.mostraRisposte(); }
    seguente(nome) { return nome ? this.modale.zona.dg.find(q => q.n === nome) || null : null; }
    mostraRisposte() {
      const m = this.modale, r = m.q.r.slice(0, 5);
      if (!r.length) return this.chiudiDialogo();
      if (r[0].t === 'NULL') { m.q = this.seguente(r[0].nx); return this.mostraDomanda(); }
      m.risposte = r.filter(a => this.vale(a.i)); if (!m.risposte.length) return this.chiudiDialogo();
      m.fase = 'risposte';
    }
    scegli(n) { const m = this.modale; if (!m || m.fase !== 'risposte' || !m.risposte[n]) return; const a = m.risposte[n]; m.comandi = a.c || null; m.q = this.seguente(a.nx); m.scelta = a; this.mostraDomanda(); }
    chiudiDialogo() { const m = this.modale; this.modale = null; this.esegui(m.comandi, m.zona); m.poi(); }
    /* clic per andare avanti in qualunque riquadro */
    avanti() {
      const m = this.modale; if (!m) return;
      if (m.tipo === 'dialogo') { if (m.fase === 'domanda') this.mostraRisposte(); return; }
      this.modale = null; if (m.fatto) m.fatto();
    }

    // ---------- cammino
    /* cammina "a pixel" in linea retta scivolando sugli ostacoli; 1 = arriva, 0 = in mezzo c'e' altro terreno, altrimenti [distanza2,x,y] */
    provaDiretto(tx, ty) {
      let x = this.pg.x + (this.pg.w >> 1), y = this.pg.y + this.pg.h, L = (a, b) => this.libero(a, b);
      for (;;) {
        if (x === tx && y === ty) return 1; const a = x, b = y;
        if (x < tx && L(x + 1, y)) x++; if (x > tx && L(x - 1, y)) x--; if (y < ty && L(x, y + 1)) y++; if (y > ty && L(x, y - 1)) y--;
        if (x === a && y === b) break;
      }
      const fx = x, fy = y;
      while (x !== tx || y !== ty) {
        const a = x, b = y;
        if (x < tx && !L(x + 1, y)) x++; if (x > tx && !L(x - 1, y)) x--; if (y < ty && !L(x, y + 1)) y++; if (y > ty && !L(x, y - 1)) y--;
        if (x === a && y === b) return 0;
      }
      return [(tx - fx) * (tx - fx) + (ty - fy) * (ty - fy), fx, fy];
    }
    /* giro attorno agli ostacoli (l'originale si fermava contro il primo): strada piu' corta sul pavimento, poi raddrizzata. Coordinate ai piedi */
    giro(fx, fy, tx, ty) {
      const da = new Int32Array(64000).fill(-1), A = fy * 320 + fx, B = ty * 320 + tx, q = [A]; da[A] = A;
      for (let i = 0; i < q.length && da[B] < 0; i++) { const k = q[i], x = k % 320, y = k / 320 | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const u = x + a, v = y + b, w = v * 320 + u; if (u < 0 || u > 319 || v < 0 || v > 199 || da[w] >= 0 || !this.libero(u, v)) continue; da[w] = k; q.push(w); } }
      if (da[B] < 0) return null; const s = [B]; while (s[s.length - 1] !== A) s.push(da[s[s.length - 1]]); s.reverse();
      const P = s.map(k => [k % 320, k / 320 | 0]), va = (a, b) => { let [x, y] = a; while (x !== b[0] || y !== b[1]) { const u = x + Math.max(-2, Math.min(2, b[0] - x)), v = y + Math.max(-2, Math.min(2, b[1] - y)); if (!this.libero(u, y) || !this.libero(u, v)) return false; x = u; y = v; } return true; };
      const r = []; let i = 0; while (i < P.length - 1) { let j = P.length - 1; while (j > i + 1 && !va(P[i], P[j])) j -= Math.max(1, (j - i) >> 4); r.push(P[j]); i = j; } return r;
    }
    /* dove si finisce toccando un punto: li', o sul pavimento piu' vicino in orizzontale o verticale */
    calpestabile(tx, ty) {
      if (!this.libero(tx, ty)) {
        let d = 1e9, m = null; const F = (n, x, y) => { if (n < d) { d = n; m = [x, y]; } };
        for (let x = tx + 1; x < 320; x++) if (this.libero(x, ty)) { F(x - tx, x, ty); break; }
        for (let x = tx - 1; x > 0; x--) if (this.libero(x, ty)) { F(tx - x, x, ty); break; }
        for (let y = ty - 1; y > 0; y--) if (this.libero(tx, y)) { F(ty - y, tx, y); break; }
        for (let y = ty + 1; y < 200; y++) if (this.libero(tx, y)) { F(y - ty, tx, y); break; }
        if (m) { tx = m[0]; ty = m[1]; }
      }
      return [tx, ty];
    }
    camminaVerso(tx, ty) {
      const p = this.pg; if (!this.visibile(p)) return; const mw = p.w >> 1; tx |= 0; ty |= 0;
      [tx, ty] = this.calpestabile(tx, ty);
      const T = [tx - mw, ty - p.h], q = this.provaDiretto(tx, ty), D = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
      let strada;
      if (q === 1) strada = [T];
      else {
        const nodi = this.stanza.nodi.map(n => [n[0] - mw, n[1] - p.h]), salita = meta => {
          let c = [p.x, p.y], resto = D(meta, c), s = [];
          for (;;) {
            let b = null, vic = resto;
            for (const n of nodi) { const a = D(n, meta), v = D(n, c); if (a < resto && v < vic) { vic = v; b = n; } }
            if (!b) return [s, resto]; s.push(b); c = b; resto = D(meta, b);
          }
        };
        const [s, resto] = salita(T);
        if (q !== 0 && resto > q[0]) strada = [[q[1] - mw, q[2] - p.h]];
        else { strada = s.concat([T]); if (s.length) strada = salita(s[0])[0].concat(strada); }
      }
      const fx = p.x + mw, fy = p.y + p.h, a = q !== 1 && tx >= 0 && tx < 320 && ty >= 0 && ty < 200 && this.isole(); this.rientro = false;
      if (a) {
        const s = this.suolo(fx, fy, !this.libero(fx, fy) && a[ty * 320 + tx]);      // chi e' fuori dal pavimento rientra dalla parte dove vuole andare
        if (s && s[2] === a[ty * 320 + tx]) {
          const g = this.giro(s[0], s[1], tx, ty), via = (g || []).map(n => [n[0] - mw, n[1] - p.h]); this.rientro = s[0] !== fx || s[1] !== fy;
          if (this.rientro) strada = [[s[0] - mw, s[1] - p.h]].concat(via.length ? via : [T]); else if (via.length) strada = via;
        }
      }
      this.cammino = strada; this.passo = 0;
    }
    direzione(dx, dy) { const v = this.pg.quanti === 24 ? [0, 9, 18, 21] : [0, 7, 14, 17]; return Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? v[0] : v[1]) : (dy > 0 ? v[2] : v[3]); }

    muovi() {
      const p = this.pg, c = this.cammino; if (!c) return;
      const px = p.x, py = p.y;
      while (c.length > 1 && c[0][0] === px && c[0][1] === py) c.shift();
      const [tx, ty] = c[0];
      if (px === tx && py === ty) { p.fr = this.base === undefined ? p.fr : this.base; return this.arrivo(); }
      const dx = tx - px, dy = ty - py, mw = p.w >> 1; this.base = this.direzione(dx, dy);
      if (this.ui.strada && this.ui.strada([px + mw, py + p.h], [px + mw + Math.sign(dx) * Math.min(3, Math.abs(dx)), py + p.h + Math.sign(dy) * Math.min(3, Math.abs(dy))])) { p.fr = this.base; return; }      // sul marciapiede di Subo: con il rosso si aspetta, poi si riparte da soli
      this.passo++;
      const lato = Math.abs(dx) > Math.abs(dy), n = p.quanti === 24 ? (lato ? (this.passo % 16) >> 1 : (this.passo % 8) >> 2) : (lato ? (this.passo % 12) >> 1 : (this.passo % 8) >> 2);
      const fuori = this.rientro && !this.libero(px + mw, py + p.h), va = (a, b) => fuori || this.libero(a, b);      // finche' e' fuori dal pavimento puo' rientrarci
      if (p.x < tx && p.x < 320 && va(Math.min(tx, p.x + 2) + mw, p.y + p.h)) p.x = Math.min(tx, p.x + 2);
      else if (p.x > tx && p.x > -20 && va(Math.max(tx, p.x - 2) + mw, p.y + p.h)) p.x = Math.max(tx, p.x - 2);
      if (p.y < ty && p.y < 200 - p.h && va(p.x + mw, Math.min(ty, p.y + 2) + p.h)) p.y = Math.min(ty, p.y + 2);
      else if (p.y > ty && p.y > -20 && va(p.x + mw, Math.max(ty, p.y - 2) + p.h)) p.y = Math.max(ty, p.y - 2);
      if (p.x === px && p.y === py) { p.fr = this.base; return this.arrivo(); }
      p.fr = this.base + n + 1; p.z = p.y + p.h;
    }
    arrivo() {
      this.cammino = null; const p = this.pg, x = p.x + (p.w >> 1), y = p.y + p.h; p.z = y; this.base = undefined;
      const d = this.colpisci('DOOR', x, y);
      if (d && !this.cieca(d)) {
        this.portaFatta = d;
        if (!d.f.CLOSED) { if (d.loc) { if (d.sp) this.inizio = d.sp; this.andava = { rightexit: 0, leftexit: 1, centerexit: 2, topexit: 3 }[d.n]; this.cambio = d.loc; this.trappola = null; } } else this.esegui(d.c, d);
      }
      const t = this.colpisci('TRAP', x, y), L = this.flagLocali();
      if (t) { L.add('@ENTER'); this.esegui(t.c, t); L.delete('@ENTER'); this.trappola = t; }
      else if (this.trappola) { L.add('@EXIT'); this.esegui(this.trappola.c, this.trappola); L.delete('@EXIT'); this.trappola = null; }
    }

    // ---------- programmi delle animazioni
    campo(rif, a) {
      const [c, n] = rif.split('.'); const o = n ? this.cerca(n) : a, k = { x: 'x', y: 'y', z: 'z', f: 'fr' }[c];
      return o && k ? [o, k] : null;
    }
    leggi(v, a) { if (/^-?\d+(\.\d+)?$/.test(v)) return +v; if (a.var[v]) return a.var[v][0]; const c = this.campo(v, a); return c ? c[0][c[1]] : 0; }

    programmi() {
      for (const a of this.zone.filter(z => z.k === 'A').reverse()) {
        if (!a.prog || !a.f.ACTING) continue;
        for (let guardia = 0; guardia < 5000; guardia++) {
          const o = a.prog[a.ip];
          if (!o) { a.ip = 0; break; }
          if (o[0] === 'SHOW' || !a.f.ACTING) { a.ip++; break; }
          if (o[0] === 'WAIT') { if (this.cammino) break; a.ip++; continue; }
          if (o[0] === 'ENDSCRIPT') { a.ip = 0; if (!a.f.LOOPING) { a.f.ACTING = 0; this.esegui(a.c, a); } break; }
          const z = o[1] && ['ON', 'OFF', 'START', 'SOUND', 'PUT'].includes(o[0]) ? this.cerca(o[1]) : null;
          switch (o[0]) {
            case 'ON': if (z) { z.f.ACTIVE = 1; z.f.REMOVE = 0; } break;
            case 'OFF': if (z) z.f.REMOVE = 1; break;
            case 'START': if (z) { z.f.ACTING = 1; z.f.ACTIVE = 1; z.f.REMOVE = 0; } break;      // l'originale spegne REMOVE due fotogrammi dopo la scomparsa: chi viene avviato si vede
            case 'SOUND': if (z && z.t === 'HEAR') this.suona(z); else if (z) this.attesa = z; break;
            case 'LOOP': a.giri = this.leggi(o[1], a); a.giro = a.ip; break;
            case 'ENDLOOP': if (--a.giri !== 0) a.ip = a.giro; else if (o[1]) for (const r of o[1]) { const c = this.campo(r, a); if (c) c[0][c[1]] = Math.round(c[0][c[1]] * 1e4) / 1e4; } break;
            case 'CALL': this.chiama(o[1], a); break;
            case 'MOVE': this.camminaVerso(this.leggi(o[1], a), this.leggi(o[2], a)); break;
            case 'PUT': if (z) this.timbra({ stanza: this.nome, img: z.chiave, fr: z.fr, x: this.leggi(o[2], a), y: this.leggi(o[3], a), z: z.z, maschera: !!o[4] }); break;
            case 'INC': case 'DEC': case '=': case 'SET': {
              let v = this.leggi(o[2], a);
              if (o[3]) { if (!v || this.tick % Math.abs(v)) break; v = v > 0 ? 1 : -1; }
              const l = a.var[o[1]], som = o[0] === 'INC' ? v : -v;
              if (o[0] === '=' || o[0] === 'SET') { if (l) l[0] = v; else { const c = this.campo(o[1], a); if (c) c[0][c[1]] = v; } break; }
              if (l) { l[0] += som; if (l.length > 2) { if (l[0] >= l[2]) l[0] = l[1]; if (l[0] < l[1]) l[0] = l[2] - 1; } }
              else { const c = this.campo(o[1], a); if (c) c[0][c[1]] += som; }
              break;
            }
          }
          a.ip++;
        }
        if (a.f.CHARACTER) a.z = a.y + a.h;
        if (this.finita) return;
      }
      this.tick++;
    }

    /* lo stesso oggetto stampato due volte nello stesso punto conta una volta sola */
    timbra(t) { const l = this.timbri = this.timbri || [], i = l.findIndex(q => q.img === t.img && q.x === t.x && q.y === t.y); if (i >= 0) l.splice(i, 1); l.push(t); }

    /* introduzione: un clic la salta tutta */
    saltabile() { return !!this.nome && !this.finita && !this.modale && /^it\/(title|intro)/.test(this.nome); }
    salta() { if (!this.saltabile()) return false; this.ui.fermaSuoni(true); this.ui.fermaMusica(); this.bloccato = false; this.finita = true; this.ui.fine('intro'); return true; }

    // ---------- un fotogramma di gioco
    passoGioco() {
      if (this.modale || this.finita || !this.stanza) return;
      if (this.pausa) {                                     // effetti durante i quali l'originale ferma tutto
        const p = this.pausa, n = ++p.n; if (p.tipo === 'faro') this.faro = n < 100 ? [n + 20, 50 - (n >> 1)] : n < 150 ? [n + 20, (n - 100) >> 1] : [320 - n, 24];
        if (p.tipo === 'scossa' && n === 1 && /labo1$/.test(this.nome)) { this.cicli.clear(); this.ui.fermaSuoni(false); const z = this.cerca('fran'); if (z) this.suona(z); }
        if (n >= p.durata) { this.pausa = null; if (p.tipo === 'scossa' && /labo1$/.test(this.nome)) this.ronzio(); } return;
      }
      if (this.evento && !this.cammino && !this.bloccato) { const z = this.evento; this.evento = null; if (!this.cambio) this.avviaZona(z); if (this.modale) return; }
      if (this.attesa && !this.giroDovuto) { const z = this.attesa; this.attesa = null; this.avviaZona(z); if (this.modale) { this.giroDovuto = true; return; } }
      if (this.cambio && !this.attesa) { this.cambiaStanza(this.cambio); return; }
      this.giroDovuto = false;                              // fra due dialoghi in fila le animazioni fanno un giro: cosi' finiscono e possono ripartire
      this.programmi(); this.muovi();
      if (this.aspettaAuto) { const a = this.cerca('autob'); if (this.nome !== 'donnait/tgz4' || !a || !this.ha('TIOKO')) this.aspettaAuto = false; else if (a.x > -30 && a.x < 120 && this.pronto()) { this.aspettaAuto = false; this.fai(a, a.x + (a.w >> 1), a.y + (a.h >> 1)); } }
      for (const z of this.zone) if (z.k === 'A' && z.f.REMOVE) z.f.ACTIVE = 0;
    }
  }
  Motore.TRATTO = TRATTO; Motore.SCALE = SCALE; Motore.CARTELLE = CARTELLE; Motore.INIZI = INIZI; Motore.delPrologo = delPrologo;
  return Motore;
});
