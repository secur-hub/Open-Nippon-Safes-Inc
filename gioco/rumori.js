/* i rumori che nel 1992 mancavano: porte, mobili, cadute, attrezzi. Non toccano la logica: dopo ogni passo si guarda che cosa e' cambiato nella stanza (una cosa compare, sparisce, si apre, cambia posa) e si suona.
   Regola: [zona, quando, suono, volume, ritardo in fotogrammi, condizione]
   quando: '+' compare, '-' sparisce, '!' il suo programma parte, 'apre' / 'chiude', 'f3' passa alla posa 3
   suono: file in audio/ senza .ogg; 'nome*' = una variante a caso; piu' suoni in fila: 'a|b' */
(function (r) {
  const METRO = [['barra', '-', 'rm_tornello', .5], ['barra', '+', 'rm_scatto', .3]];
  const PORTONE = [['portone', 'f1', 'rm_portone', .6, 0, m => m.pg.f.ACTIVE === 0 || !m.visibile(m.pg)]], GONFIA = [['bamb1', '+', 'rm_gonfia', .55]];
  const CASA = [['bacio', '+', 'rm_bacio', .6, 7], ['bacio', '+', 'rm_bacio', .75, 25], ['c1', '+', 'fx_magic', .22], ['magnete', '-', 'rm_scatto', .5]];
  const REGOLE = {
    metro: METRO, kinza: METRO, subu: METRO, tozaiku: METRO, estcarcere: PORTONE, casadough: CASA, resint: GONFIA.concat([['cassaopen', '+', 'rm_trascina', .5]]), stanzaimp: GONFIA,
    piazzale1: [['lancio', 'f4', 'fx_salto', .6], ['lancio', 'f4', 'rm_fischio', .4, 2], ['corda1', '-', 'rm_taglio', .5], ['corda2', '-', 'rm_taglio', .5], ['fontana2', '+', 'ev_gorgoglio*', .5], ['prendipesci', '-', 'ev_rigagnolo*', .5]],
    piazzale2: [...[1, 2, 3, 4, 5, 6].map(n => ['foglia' + n, '-', 'rm_foglia', .5]), ['scende1', '!', 'rm_ali', .45], ['scende2', '!', 'rm_ali', .45]],
    basemon: [['para1', '+', 'rm_telo', .6], ['para1', '+', 'rm_vento', .4, 8], ['para3', '+', 'rm_corpo', .6], ['para4', '+', 'rm_stoffa', .45, 5], ['piatta', '!', 'rm_carrucola', .5], ['balzo', '+', 'fx_salto', .5]],
    endtgz: [['taxi', '!', 'rm_portiera', .5, 49], ['taxi', '!', 'ev_auto*', .4, 54], ['parc', '-', 'rm_scatto|nuovo_moneta', .6]],
    plaza1: [['botte2', '+', 'rm_corpo', .7], ['taxista', '-', 'rm_portiera', .5, 4, m => !vede(m, 'pugno') && vede(m, 'taxi')], ['taxista', '-', 'ev_auto*', .4, 20, m => !vede(m, 'pugno') && vede(m, 'taxi')], ['cartello', '-', 'rm_legnetto', .35, 15]],
    fognecelle: [['buco', '+', 'rm_piccone', .7]],
    punks: [['ehi', '+', 'fx_salto', .45], ['getfumetto', '+', 'fx_foglio', .5]],
    resest: [['tuffo', '+', 'rm_tuffo', .8], ['sgocciola', '+', 'rm_sgocciola', .5], ['asciuga', '+', 'rm_stoffa', .5, 10], ['residenza', 'apre', 'rm_serratura|rm_portone', .5]],
    salone: GONFIA.concat([['cassa', 'apre', 'rm_cassaforte', .8]]),
    hotel: [['portaloc', '-', 'fx_porta', .35]],
    corrihotel: [['telefona', '+', 'rm_telefono', .5], ['telefona', '-', 'rm_scatto', .3], ['ascensore', 'apre', 'rm_ascensore', .6]],
    museo: [['manina', '-', 'rm_sega', .6], ['sposta', '+', 'rm_trascinalungo', .65], ['finito', 'f1', 'fx_sbuffo1', .5], ['finito', 'f2', 'fx_sbuffo2', .5], ['finito', 'f0', 'fx_sbuffo3', .5, 0, m => vede(m, 'finito')], ['testa4', '+', 'rm_tonfopietra', .5, 7],
      ...[1, 2, 3, 4].flatMap(n => [['int' + n, 'apre', 'fx_luce', .6], ['int' + n, 'chiude', 'fx_luce', .6]]), ['caveau', 'apre', 'rm_portone', .5], ['pannello', '-', 'rm_griglia', .5]],
    plaza3: [['scassa', '+', 'rm_strappo', .6], ['sirena', '!', 'rm_lamiera', .7], ['furgone', '+', 'fx_frenata', .45, 24], ['police', '+', 'rm_portiera', .5]],
    parco17: [['mangia', '!', 'rm_mangia', .6]],
    corpohall: [['doorl', '!', 'rm_scorre', .5], ['doorr', '!', 'rm_scorre', .5]],
    salatest: [['door', '!', 'rm_scorre', .5], ['cavo2', '+', 'rm_spina', .5], ['pannello', '-', 'rm_griglia', .5]],
    labo1: [['fioripieno', 'borsa', 'rm_acqua', .5], ['ridux', '+', 'fx_luce', .6], ['grata', '-', 'rm_griglia', .6], ['robothead', '+', 'fx_luce', .5]],
    tvtower: [['scassa', '+', 'rm_maniglia', .6], ['door', 'apre', 'rm_serratura|rm_portone', .5]],
    towertop: [['pacco', '+', 'rm_cartone', .6, 4]],
    caveau: [...Array.from({ length: 13 }, (q, n) => ['cassa' + (n + 1), '-', 'rm_legno', .6]), ['porta2', '+', 'rm_portone', .6], ['colpisce', 'f1', 'fx_pugno', .6]],
    estmuseo: [['furgone.door', '+', 'rm_portiera', .5], ['furgone.door', '-', 'rm_portiera', .5], ['corpo', 'apre', 'rm_serratura|rm_portone', .5]],
    vicolo: [['casad', 'apre', 'rm_serratura|fx_porta', .5]],
    parco6: [['pieno', 'borsa', 'rm_acqua', .5]], parco25: [['pieno', 'borsa', 'rm_acqua', .5]],
    plaza4: [['incontro', '!', 'fx_pugno', .3, 4], ['incontro', '!', 'fx_pugno', .35, 13]],
    salabudda: [['budda', '!', 'fx_stone', .6]],
    intgrotta: [['inmagnete', '+', 'rm_incastro', .6], ['inkatana', '+', 'rm_incastro', .6], ['inbudda', '+', 'rm_incastro', .6], ['monitor', '+', 'fx_magic', .3], ['cassani', '+', 'rm_schianto', .8]],
    fornace: [['forno4', 'f1', 'fx_asc3', .7]]
  };
  /* mobili e porte che si aprono: il suono dipende dal disegno */
  const ANTE = { tenda: 'rm_tenda', tenda2: 'rm_tenda', cassetto: 'rm_cassetto', contel: 'rm_cassetto', conter: 'rm_cassetto', armadiol: 'rm_anta', armadior: 'rm_anta', armadietto: 'rm_anta', armadiocassa: 'rm_anta', cassa: 'rm_coperchio', toolbox: 'rm_latta', posta: 'rm_latta', portasento: 'fx_porta', portalab2: 'rm_scorre', portalab2in: 'rm_scorre' };
  /* passando da una porta vera; le strade e i parchi no */
  const VARCHI = { portain: 'fx_porta', portaout: 'fx_porta', portares: 'fx_porta', portaintres: 'fx_porta', portasento: 'fx_porta', portamarket: 'rm_scorre', portasce: 'rm_scorre', portalab2: 'rm_scorre', portalab2in: 'rm_scorre', portone: 'rm_portone', portatower: 'rm_portone', museoporta: 'rm_portone' };
  /* prima di certe azioni si bussa, si suona, si compone il numero: [suono, volume, attesa in millisecondi] */
  const PRIMA = [[/^(bussa|portabussa)$/, 'rm_nocche', .7, 650], [/^(citofono|mitsu)$/, 'rm_citofono', .4, 650], [/^smanetta$/, 'rm_disco', .5, 800]];
  const TELE = ['rm_scatto', 'rm_tvneve', 'rm_tvquiz', 'rm_tvsigla', 'rm_tvspenta'], PALMI = ['rm_palmo0', 'rm_palmo1', 'rm_palmo2'], AGENTI = /^(fogne|hotsushi|plaza3|night)$/;      // televisore di Doug e manganelli battuti sul palmo: li fa suonare schermo.js, che li disegna
  const VIGNETTE = { prologoa: ['rm_foto', .7], prologoc: ['rm_manette', .7], beauty: ['rm_forbici', .5], enddough: ['rm_vento', .4] };
  const vede = (m, n) => { const z = m.zone.find(q => q.n === n); return !!z && c(m, z); }, c = (m, z) => z.k === 'A' ? !!m.visibile(z) : !z.f.REMOVE, base = m => (m.nome || '').split('/')[1];
  let chi = null, stanza = '', prima = new Map(), borsa = [], coda = [], vignetta = null, varco = null, foglio = 0, binario = 0;
  const foto = m => { prima = new Map(m.zone.map(z => [z, [c(m, z), !!z.f.CLOSED, !!z.f.ACTING, z.fr]])); borsa = m.inv.slice(); };
  function guarda(m, suona) {
    if (!m || !m.stanza) return; const qui = base(m), R = REGOLE[qui] || [];
    if (chi !== m || stanza !== m.nome) { if (chi === m && varco) suona(varco, .3); chi = m; stanza = m.nome; coda = []; varco = null; foglio = 0; foto(m); /* i comandi d'ingresso partono dal primo passo: chi entra in scena subito si sente */ for (const z of m.zone) if (z.f.ACTING) prima.get(z)[2] = false; }
    if (m.modale) { const f = m.modale; if (vignetta !== f) { vignetta = f; const v = f.tipo === 'slide' && VIGNETTE[String(f.img || '').split('/').pop()]; if (v) suona(v[0], v[1]); } if (f.tipo === 'commento') return; }
    const F = (s, v) => { for (const q of s.split('|')) suona(q, v); };
    if (!m.modale && !m.pausa) { for (const q of coda) q[2]--; for (const q of coda.filter(q => q[2] <= 0)) F(q[0], q[1]); coda = coda.filter(q => q[2] > 0); }
    const dai = ([, , s, v, t, se]) => { if (se && !se(m)) return; if (t) coda.push([s, v, t]); else F(s, v); };
    const visti = new Set();
    for (const z of m.zone) {
      const p = prima.get(z), n = [c(m, z), !!z.f.CLOSED, !!z.f.ACTING, z.fr]; if (!p) continue; const E = new Set();
      if (n[0] !== p[0]) E.add(n[0] ? '+' : '-'); if (n[1] !== p[1]) E.add(n[1] ? 'chiude' : 'apre'); if (n[2] && !p[2]) E.add('!'); if (n[3] !== p[3] || n[0] && !p[0]) E.add('f' + n[3]);
      if (!E.size) continue; let fatto = false; for (const q of R) if (q[0] === z.n && E.has(q[1]) && !visti.has(q)) { visti.add(q); dai(q); fatto = true; }
      if (!fatto && z.t === 'DOOR' && (E.has('apre') || E.has('chiude')) && ANTE[z.img]) F(ANTE[z.img], .5);
      if (z.n === 'sposta' && qui === 'museo' && E.has('-')) suona('rm_tonfopietra', .55, 'rm_trascinalungo'); if (z.n === 'para3' && E.has('+')) suona(null, 0, 'rm_vento');
    }
    /* la borsa: riempita (acqua) o alleggerita, una volta sola anche se le cose date sono molte */
    const presi = m.inv.filter(o => !borsa.includes(o)), dati = borsa.filter(o => !m.inv.includes(o)); for (const q of R) if (q[1] === 'borsa' && presi.length) { const z = m.zone.find(a => a.n === q[0]); if (z && (z.ic || presi.some(o => o.toLowerCase() === String(z.n)))) dai(q); }
    if (dati.length === 1 && !presi.length && !visti.size && !/\dY$/.test(dati[0])) suona(/VOLA|LETTER|MANDATO|GIORNALE|FUMETTO|BIGLIETTO|BUONO|KINZA|SUBU|TOZAIKU|SPORT|DIVA|AUTOGRAFO/.test(dati[0]) ? 'nuovo_carta' : 'nuovo_tocco', .4);
    /* il treno: arriva quando comincia a muoversi */
    if (R === METRO) { const z = m.zone.find(q => q.n === 'metro' && q.k === 'A'); if (z) { if (z.x < 368 && binario >= 368 && c(m, z)) suona('fx_metro', .7); binario = z.x; } }
    /* la matita del disegnatore: suona finche' la mano si muove */
    if (qui === 'titledesk') { const t = m.tratto; if (t !== foglio) { foglio = t; suona('fx_disegno', .45, null, true); } }
    if (m.cambio) { const d = m.zone.find(z => z.t === 'DOOR' && z.loc === m.cambio && VARCHI[z.img] && !z.f.CLOSED); varco = d ? VARCHI[d.img] : null; }
    foto(m);
  }
  /* i suoni del 1992 sbagliati in quella scena: [stanza, suono, che cosa suona al suo posto (niente = lo fa una regola), ritardo] */
  const apreMetro = m => { const a = m.zone.find(z => z.n === 'portal'), b = m.zone.find(z => z.n === 'portar'); return a && b && b.x - a.x < 40 ? 'rm_metroapre' : 'rm_metrochiude'; };
  const INVECE = [[/^(metro|kinza|subu|tozaiku)$/, 'metro', null], [/^(metro|kinza|subu|tozaiku)$/, 'portametro', apreMetro], [/^museo$/, 'glass', 'rm_crollo'], [/^intgrotta$/, 'lastralegno', 'rm_cancello'], [/^fornace$/, 'asc3', null], [/^salabudda$/, 'budda', 'fx_budda', m => { const z = m.zone.find(q => q.n === 'cadebudda'); return z && z.f.ACTING ? 14 : 4; }], [/^hotsushi$/, 'pugno', 'fx_pugno', () => 9]];
  function invece(m, n, suona) { const q = INVECE.find(q => q[1] === n && q[0].test(base(m))); if (!q) return false; const f = typeof q[2] === 'function' ? q[2](m) : q[2], t = q[3] ? q[3](m) : 0; if (f) { if (t) coda.push([f, .7, t]); else suona(f, .7); if (f === 'rm_metrochiude') coda.push(['rm_trenovia', .6, 17]); } return true; }
  function attesa(z, suona) { const q = z && PRIMA.find(q => q[0].test(z.n) && !z.f.REMOVE); if (!q) return 0; suona(q[1], q[2]); return q[3]; }
  /* tutti i file che la stanza puo' usare: si caricano entrando */
  function file(m) {
    const qui = base(m), S = new Set(['nuovo_carta', 'nuovo_tocco']), piu = s => { for (const q of s.split('|')) S.add(q); }; for (const q of REGOLE[qui] || []) piu(q[2]);
    for (const z of m.stanza.z) { if (z.t === 'DOOR') for (const T of [ANTE, VARCHI]) if (T[z.img]) S.add(T[z.img]); for (const q of PRIMA) if (q[0].test(z.n)) S.add(q[1]); }
    for (const q of INVECE) if (q[0].test(qui)) { if (typeof q[2] === 'string') S.add(q[2]); if (q[2] === apreMetro) { S.add('rm_metroapre'); S.add('rm_metrochiude'); S.add('rm_trenovia'); S.add('fx_metro'); } } if (qui === 'casadough') for (const s of TELE) S.add(s); if (AGENTI.test(qui)) for (const s of PALMI) S.add(s); if (qui === 'museo') S.add('rm_tonfopietra'); if (qui === 'titledesk') S.add('fx_disegno');
    const v = { fogne: 'prologoa', night: 'prologoc', salonbeaute: 'beauty', basemon: 'enddough', piazzale1: 'enddough' }[qui]; if (v) S.add(VIGNETTE[v][0]); return [...S];
  }
  const O = { guarda, invece, attesa, file, PALMI, tutti: () => { const S = new Set([...TELE, ...PALMI, 'rm_trenovia', 'fx_metro', 'rm_tonfopietra', 'rm_metroapre', 'rm_metrochiude']); for (const k in REGOLE) for (const q of REGOLE[k]) for (const s of q[2].split('|')) S.add(s); for (const T of [ANTE, VARCHI]) for (const k in T) S.add(T[k]); for (const q of PRIMA) S.add(q[1]); for (const q of INVECE) if (typeof q[2] === 'string') S.add(q[2]); for (const k in VIGNETTE) S.add(VIGNETTE[k][0]); return [...S]; }, REGOLE };
  if (typeof module !== 'undefined' && module.exports) module.exports = O; r.RUMORI = O;
})(typeof window !== 'undefined' ? window : globalThis);
