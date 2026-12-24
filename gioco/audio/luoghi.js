/* come suona ogni luogo.
   letti: [file, lunghezza del giro in secondi, volume]; hanno durate diverse e un respiro lento, cosi' insieme non si ripetono mai uguali
   eventi: g = gruppo di colpi, ogni = [min, max] secondi, vol, ritmo, gruppo = probabilita' che ne segua un altro subito, passa = attraversa lo schermo
   eco: [secondi, quanta]   */
(function (N) {
  const A = (n, v) => ['amb_' + n + '.ogg', N.giro, v], L = (n, g, v) => ['letto_' + n + '.ogg', g, v];
  const V = (n, g, v, x, y, r) => ['letto_' + n + '.ogg', g, v, [x, y, r]];      // suono con un posto nella scena: piu' forte da vicino, piu' piano da lontano
  const BOSCO = [L('bosco', 46, .13), L('cicale', 17, .03), L('citta2', 43, .03)];
  const goccia = (a, b, v) => ({ g: 'ev_goccia', ogni: [a, b], vol: [v * .25, v], ritmo: [.75, 1.3], gruppo: .35 }), rivolo = (a, b, v) => ({ g: 'ev_rigagnolo', ogni: [a, b], vol: [v * .4, v], ritmo: [.85, 1.12] }), gorgo = (a, b, v) => ({ g: 'ev_gorgoglio', ogni: [a, b], vol: [v * .3, v], ritmo: [.8, 1.15] });
  const auto = (a, b, v) => ({ g: 'ev_autolontana', ogni: [a, b], vol: [v * .35, v], ritmo: [.88, 1.12], passa: true }), clacson = (a, b, v) => ({ g: 'ev_clacson', ogni: [a, b], vol: [v * .3, v], ritmo: [.86, 1.16], gruppo: .25 }), uccello = (a, b, v) => ({ g: 'ev_uccello', ogni: [a, b], vol: [v * .25, v], ritmo: [.94, 1.08], gruppo: .45 }), corvo = (a, b, v) => ({ g: 'ev_corvo', ogni: [a, b], vol: [v * .25, v], ritmo: [.95, 1.05] });
  N.luoghi = {
    fogne: { letti: [L('tubi', 10.5, .07), L('grondaia', 61, .045)], eco: [2.4, .32], eventi: [goccia(1.6, 6, .30), gorgo(9, 26, .20), rivolo(8, 22, .16)] },
    terme: { letti: [L('fontana', 53, .05), A('terme', .22)], eco: [1.9, .28], eventi: [goccia(2, 8, .24), gorgo(14, 34, .10)] },
    strada: { letti: [L('citta', 71, .22), L('folla', 47, .10)], eco: [.7, .07], eventi: [auto(7, 20, .30), clacson(24, 70, .10)] },
    piazza: { letti: [L('citta2', 43, .15), L('folla', 47, .11)], eco: [.8, .07], eventi: [auto(14, 36, .18), clacson(35, 90, .06), uccello(7, 20, .16)] },
    vicolo: { letti: [L('citta2', 43, .12), A('vicolo', .20), V('grondaia', 61, .13, 152, 186, 170)], eco: [.9, .14], eventi: [goccia(4, 14, .20), auto(16, 40, .14), clacson(40, 100, .05)] },
    quartiere: { letti: [L('citta2', 43, .10)], eco: [.6, .06], eventi: [uccello(4, 13, .24), auto(18, 45, .13)] },
    autostrada: { letti: [L('citta', 71, .16), A('montagna', .10)], eco: [.5, .04], eventi: [auto(5, 15, .26), clacson(45, 110, .06)] },
    parco: { letti: BOSCO, eco: [.4, .03], eventi: [uccello(2, 9, .34), uccello(14, 40, .12), corvo(18, 55, .15)] },
    fontana: { letti: [...BOSCO, V('fontana', 53, .30, 160, 158, 230)], eco: [.4, .03], eventi: [uccello(4, 14, .30), goccia(3, 11, .06), corvo(25, 70, .10)] },
    montagna: { letti: [A('montagna', .5)], eco: [1.2, .05], eventi: [uccello(10, 30, .14)] },
    monastero: { letti: [A('monastero', .34), L('ruscello', 73, .025), L('cicale', 17, .02)], eco: [.9, .08], eventi: [{ g: 'ev_bambu', ogni: [22, 60], vol: [.12, .28], ritmo: [.94, 1.05] }, uccello(5, 17, .24)] },
    pietra: { letti: [A('pietra', .42)], eco: [1.8, .20], eventi: [goccia(6, 20, .12)] },
    candele: { letti: [A('candele', .5)], eco: [1.6, .16], eventi: [] },
    sala: { letti: [L('folla', 47, .13), L('citta', 71, .05)], eco: [.7, .1], eventi: [] },
    interno: { letti: [A('interno', .5)], eco: [.35, .05], eventi: [auto(16, 45, .07), clacson(50, 130, .025)] },
    orologio: { letti: [A('orologio', .5)], eco: [.6, .05], eventi: [uccello(14, 40, .05)] },
    museo: { letti: [A('museo', .5)], eco: [2.6, .30], eventi: [] },
    caveau: { letti: [A('caveau', .5)], eco: [1.4, .24], eventi: [] },
    metro: { letti: [A('metro', .45), L('folla', 47, .06)], eco: [2.2, .26], eventi: [goccia(12, 40, .08)] },
    laboratorio: { letti: [A('laboratorio', .5)], eco: [.9, .12], eventi: [] },
    arena: { letti: [L('folla', 47, .24), A('arena', .24)], eco: [2, .22], eventi: [] },
    mercato: { letti: [L('folla', 47, .22), A('mercato', .16)], eco: [1.1, .12], eventi: [] },
    ristorante: { letti: [L('bar', 83, .26), A('ristorante', .14)], eco: [.5, .06], eventi: [] },
    salone: { letti: [A('salone', .42)], eco: [.5, .08], eventi: [auto(20, 60, .05)] },
    grotta: { letti: [A('grotta', .42)], eco: [2.8, .34], eventi: [goccia(3, 12, .26)] },
    fornace: { letti: [A('fornace', .5)], eco: [2, .22], eventi: [] },
    taxi: { letti: [A('taxi', .5)], eventi: [auto(6, 18, .14)] }
  };
  /* suoni del 1992 brevissimi e ripetuti senza fine: tacciono, ci pensa l'ambiente */
  N.taciuti = ['acqua', 'fognesfx', 'fognesfx2'];
  /* la radio di casa di Doug: ogni volta si capita in un punto diverso della canzone */
  N.radio = { f: 'radio_kojo.ogg', vol: .9, giro: 120 };
  /* 'musiche' del 1992 che erano grilli e versi di uccelli ripetuti in tondo: al loro posto il bosco vero */
  N.taciute = ['bosco'];
  /* effetti con piu' versioni: [gruppo, volume, quanto cambia la velocita', segue l'auto sullo schermo] */
  N.vari = { macchina: ['ev_auto', .5, .1, true] };
  /* pavimenti particolari */
  N.suolo = { 'disk2/museum': 'tappeto', 'disk4/corrihotel': 'tappeto', 'disk4/hotel': 'tappeto', 'disk2/ufficio': 'tappeto', 'disk2/resint': 'tappeto', 'disk3/casadough': 'tappeto', 'disk4/ristoint': 'tappeto', 'disk2/caveau': 'tappeto', 'disk4/corpohall': 'tappeto', 'disk2/tvtower': 'pietra', 'disk3/night': 'pietra', 'disk2/salone': 'pietra', 'disk2/stanzimp': 'pietra', 'disk4/arenasumo': 'legno' };
})(window.AUDIO_NUOVO);
