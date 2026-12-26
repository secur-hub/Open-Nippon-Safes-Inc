/* Le uscite: come si chiama il gesto ("Vai in piazza", "Esci", "Entra al ristorante") e da che parte punta la freccia.
   Nell'originale c'era solo il nome del posto. La chiave e' l'etichetta italiana; prima della barra il verbo, dopo il resto. */
(function (r) {
  'use strict';
  const T = {
    //  etichetta: [italiano, inglese, francese, tedesco]
    'uscita': ['Esci|', 'Leave|', 'Sors|', 'Geh hinaus|'], 'porta': ['Passa|dalla porta', 'Go|through the door', 'Passe|par la porte', 'Geh|durch die Tür'], 'casadough.porta': ['Esci|di casa', 'Leave|the house', 'Sors|de la maison', 'Verlass|das Haus'],
    'museo': ['Vai|al museo', 'Go|to the museum', 'Va|au musée', 'Geh|zum Museum'], 'tangenziale': ['Vai|sulla tangenziale', 'Go|to the ring road', 'Va|sur la rocade', 'Geh|zur Umgehungsstraße'], 'piazza': ['Vai|in piazza', 'Go|to the square', 'Va|sur la place', 'Geh|zum Platz'],
    'hall': ['Vai|nella hall', 'Go|to the hall', 'Va|dans le hall', 'Geh|in die Halle'], 'laboratorio': ['Vai|in laboratorio', 'Go|to the laboratory', 'Va|au laboratoire', 'Geh|ins Labor'], 'caveau': ['Entra|nel caveau', 'Enter|the vault', 'Entre|dans la chambre forte', 'Geh|in den Tresorraum'],
    'residenza': ['Vai|alla residenza', 'Go|to the residence', 'Va|à la résidence', 'Geh|zur Residenz'], 'parco': ['Vai|nel parco', 'Go|into the park', 'Va|dans le parc', 'Geh|in den Park'], 'ristorante': ['Entra|al ristorante', 'Enter|the restaurant', 'Entre|au restaurant', 'Geh|ins Restaurant'],
    'entrata hot sushi': ['Entra|all\'Hot Sushi', 'Enter|the Hot Sushi', 'Entre|au Hot Sushi', 'Geh|ins Hot Sushi'], 'via': ['Vai|in strada', 'Go|to the street', 'Va|dans la rue', 'Geh|auf die Straße'], 'metro': ['Vai|alla metro', 'Go|to the underground', 'Va|au métro', 'Geh|zur U-Bahn'],
    'bagni sento': ['Entra|ai bagni sento', 'Enter|the sento baths', 'Entre|aux bains sento', 'Geh|ins Sento-Bad'], 'torre tv': ['Vai|alla torre TV', 'Go|to the TV tower', 'Va|à la tour TV', 'Geh|zum Fernsehturm'], 'arena sumo': ['Entra|nell\'arena del sumo', 'Enter|the sumo arena', 'Entre|dans l\'arène de sumo', 'Geh|in die Sumo-Arena'],
    'entrata': ['Entra|', 'Go in|', 'Entre|', 'Geh hinein|'], 'grandi magazzini': ['Entra|ai Grandi Magazzini', 'Enter|the department store', 'Entre|dans le grand magasin', 'Geh|ins Kaufhaus'], 'casa di doug': ['Entra|in casa di Doug', 'Enter|Doug\'s house', 'Entre|chez Doug', 'Geh|in Dougs Haus'],
    'ascensore': ['Vai|all\'ascensore', 'Go|to the lift', 'Va|à l\'ascenseur', 'Geh|zum Aufzug'], 'hotel l\' eterno riposo': ['Entra|all\'hotel L\'Eterno Riposo', 'Enter|the Eternal Rest hotel', 'Entre|à l\'hôtel L\'Éternel Repos', 'Geh|ins Hotel Ewige Ruhe'], 'lucky look': ['Entra|da Lucky Look', 'Enter|Lucky Look', 'Entre|chez Lucky Look', 'Geh|zu Lucky Look'],
    'salone': ['Vai|nel salone', 'Go|to the drawing room', 'Va|au salon', 'Geh|in den Salon'], 'stanza imperatore': ['Entra|nella stanza dell\'imperatore', 'Enter|the emperor\'s room', 'Entre|dans la chambre de l\'empereur', 'Geh|ins Zimmer des Kaisers'], 'ingresso': ['Vai|all\'ingresso', 'Go|to the entrance hall', 'Va|à l\'entrée', 'Geh|zum Eingang'],
    'per tioko': ['Vai|verso Tioko', 'Go|towards Tioko', 'Va|vers Tioko', 'Geh|Richtung Tioko'], 'corridoio': ['Vai|nel corridoio', 'Go|into the corridor', 'Va|dans le couloir', 'Geh|in den Gang'], 'cucina': ['Vai|in cucina', 'Go|to the kitchen', 'Va|à la cuisine', 'Geh|in die Küche'], 'cella': ['Entra|nella cella', 'Enter|the cell', 'Entre|dans la cellule', 'Geh|in die Zelle'],
    'sala buddha': ['Entra|nella sala del Buddha', 'Enter|the Buddha room', 'Entre|dans la salle du Bouddha', 'Geh|in den Buddha-Saal'], 'piazzale': ['Vai|nel piazzale', 'Go|to the courtyard', 'Va|dans la cour', 'Geh|in den Hof'], 'al monastero': ['Vai|al monastero', 'Go|to the monastery', 'Va|au monastère', 'Geh|zum Kloster'], 'monastero': ['Entra|nel monastero', 'Enter|the monastery', 'Entre|dans le monastère', 'Geh|ins Kloster'],
    'fogne': ['Vai|nelle fogne', 'Go|into the sewers', 'Va|dans les égouts', 'Geh|in die Kanalisation'], 'stazione': ['Vai|in stazione', 'Go|to the station', 'Va|à la station', 'Geh|zur Station'], 'pachinko': ['Entra|nella sala pachinko', 'Enter|the pachinko parlour', 'Entre|dans la salle de pachinko', 'Geh|in die Pachinko-Halle'], 'vicolo': ['Vai|nel vicolo', 'Go|into the alley', 'Va|dans la ruelle', 'Geh|in die Gasse'],
    'resest.via': ['Vai|in strada, verso la piazza', 'Go|to the street, towards the square', 'Va|dans la rue, vers la place', 'Geh|auf die Straße, Richtung Platz'], 'resest.parco': ['Vai|nel parco', 'Go|into the park', 'Va|dans le parc', 'Geh|in den Park'],
    '>gira': ['Vai|avanti: qui il viale gira', 'Go|on: the path bends back here', 'Continue|: ici l\'allée tourne', 'Geh|weiter: hier macht der Weg eine Kehre'],
    '>avanti': ['Vai|avanti', 'Go|on', 'Continue|', 'Geh|weiter']
  };
  T['>arena'] = ['Vai|all\'arena del sumo', 'Go|to the sumo arena', 'Va|à l\'arène de sumo', 'Geh|zur Sumo-Arena']; T['>ristorante'] = ['Vai|al ristorante', 'Go|to the restaurant', 'Va|au restaurant', 'Geh|zum Restaurant'];
  /* posti che nell'originale sono segnati come oggetti fissi o porte chiuse: si puo' solo andarci davanti */
  const GIRA = /^parco(8|9)\.leftexit$|^parco1[34]\.rightexit$/;      // qui il viale fa una curva a U: si esce da un lato e si rientra dallo stesso
  const POSTI = { residenza: 'residenza', museo: 'museo', ristorante: '>ristorante', 'arena sumo': '>arena', laboratorio: 'laboratorio' };
  /* etichette che dicono gia' il gesto ("bussa", "chiama un taxi") */
  const GIA = /^(accendi|annaffia|annusa|apri|avvelena|baratta|bussa|cambia|canta|cattura|chiama|chiedi|collega|colpisci|comanda|compra|consegna|conta|esamina|fabbrica|fai|gioca|inserisci|iscriviti|leggi|mangia|metti|mostra|offri|posa|premi|riempi|scassina|sega|semina|smanetta|smonta|solleva|spacca|taglia|telefona|usa)( |$)/;
  /* il verbo giusto per una cosa: chiave da tradurre, '' = solo il nome. dentro = nella porta aperta si puo' camminare */
  function gesto(z, t, it, dentro) {
    const l = (it || '').trim().toLowerCase(); if (GIA.test(l)) return '';
    if (t === 'DOOR') return z.f.CLOSED || z.f.LOCKED ? 'Apri' : dentro ? '' : 'Chiudi';
    if (t === 'SPEAK') return /^(citofono|karaoke)$/.test(l) ? 'Usa' : 'Parla con';
    if (t === 'GET') return /^sarc\d$/.test(z.n) && !z.f.FIXED ? 'Sposta' : l === 'cassa' ? 'Apri' : /^(grata|pannello)$/.test(l) ? 'Togli' : z.f.FIXED && !z.ic && l !== 'radio' ? '' : 'Prendi';
    return t === 'EXAMINE' ? 'Esamina' : t === 'SCALE' ? 'Usa' : '';
  }
  /* "Parla con il barman", "Talk to the barman": i nomi propri restano soli */
  function persona(l, it, lingua) {
    if (!l) return '';
    if (/^[A-ZÀ-Ý]/.test(it) && !/^(Giocatore)$/.test(it)) return l; if (lingua === 'en') return 'the ' + l;
    if (lingua === 'fr') { const k = l.toLowerCase(); return (k === 'punks' ? 'aux ' : /^(geisha|corneille)/.test(k) ? 'à la ' : /^[aeiouhéèê]/.test(k) ? "à l'" : 'au ') + l; }
    if (lingua === 'de') return l === 'Punks' ? 'den Punks' : 'dem ' + l.replace(/^(Dunkler|Merkwürdiger) /, t => t.slice(0, -2) + 'en ').replace(/^Polizist$/, 'Polizisten').replace(/Bediensteter$/, 'Bediensteten');
    const k = l.toLowerCase(); return (/^(geisha|gracula)/.test(k) ? 'la ' : k === 'punks' ? 'i ' : /^[aeiou]/.test(k) ? "l'" : /^(s[^aeiou]|z|gn|ps)/.test(k) ? 'lo ' : 'il ') + l;
  }
  const LINGUE = ['it', 'en', 'fr', 'de'];
  const haLuogo = c => (c || []).some(q => q.c === 'LOCATION');
  /* stanza = "doughit/plaza1"; z = zona; it = etichetta italiana; cerca(nome) = animazione della stanza. Dice se da li' si va altrove */
  function uscita(stanza, z, it, cerca, lingua) {
    const fisso = POSTI[(it || '').trim().toLowerCase()]; if (z.t !== 'DOOR' && z.t !== 'COMMAND' && !(fisso && z.t === 'GET') || z.o) return null; const s = stanza.split('/')[1], porta = !!z.loc || haLuogo(z.c) || (z.c || []).some(q => { const a = q.c === 'START' && cerca(q.a[0]); return !!a && haLuogo(a.c); }); if (!porta && (!fisso || z.t === 'COMMAND')) return null;
    const k = GIRA.test(s + '.' + z.n) ? '>gira' : !porta ? fisso : it && !z.f.NONAME ? it.trim().toLowerCase() : /^tgz\d/.test(s) && z.r ? '>avanti' : s === 'punks' && z.n === 'parco' ? 'parco' : null, t = k && (T[s + '.' + k] || T[k]); if (!t) return null;
    const [v, d] = t[Math.max(0, LINGUE.indexOf(lingua))].split('|'); const g = verso(s, z); return { v, d, verso: g === 'giu' && /^(entra|bagni|hotel|lucky|arena)/.test(k) ? 'su' : g };
  }
  function verso(s, z) {
    if (!z.r) return 'su'; if (s === 'estcarcere') return z.n === 'exit' ? 'dx' : 'sx'; /* la strada va di qua e di la', le zone del 1992 stanno tutte e due in basso */ const [x1, y1, x2, y2] = z.r, n = z.n || '', cx = (x1 + x2) / 2; if (/^tgz\d/.test(s)) return cx < 160 ? 'sx' : 'dx';
    if (/leftexit|exitl$/.test(n)) return 'sx'; if (/rightexit|exitr$/.test(n)) return 'dx'; if (/topexit|exitc$/.test(n)) return 'su'; if (/centerexit|exita$/.test(n)) return 'giu';
    if (x1 <= 15 && x2 < 100) return 'sx'; if (x2 >= 305 && x1 > 220) return y1 >= 185 ? 'giu' : 'dx'; return y2 >= 195 && y1 >= 150 ? 'giu' : 'su';
  }
  /* le frecce sul telefono: solo in tangenziale e fuori dal carcere, dove le uscite non si vedono; i passaggi e dove metterle */
  const PUNTO = { 'estcarcere.exit': [236, 162], 'estcarcere.exit2': [116, 188] };
  function frecce(m, italiano, lingua) {
    const s = m.nome.split('/')[1], L = []; if (!CON_FRECCE.test(m.nome)) return L;
    for (const z of m.zone) {
      if (!z.r || z.k === 'A' || z.f.REMOVE || z.t !== 'DOOR' && z.t !== 'COMMAND' || z.stanza && z.stanza !== m.nome || m.cieca && m.cieca(z)) continue; const it = italiano(m.nome, z) || '', u = uscita(m.nome, z, it, n => m.cerca(n), lingua); if (!u) continue; const q = s + '.' + z.n;
      if (z.f.CLOSED || z.f.LOCKED) continue; const x1 = Math.max(0, z.r[0]), y1 = Math.max(0, z.r[1]), x2 = Math.min(320, z.r[2]), y2 = Math.min(200, z.r[3]), x = (x1 + x2) / 2, y = (y1 + y2) / 2; if (x2 <= x1 || y2 <= y1 || !m.azioni(x, y).some(a => a.z === z)) continue;
      const d = u.verso, P = PUNTO[q] || [d === 'sx' ? 12 : 308, 150];
      L.push({ z, x, y, px: P[0], py: P[1], d, frase: (u.v + ' ' + u.d).trim() });
    } return L;
  }
  /* dove si cammina toccando la strada in quelle stanze: il punto calpestabile piu' vicino, sullo stesso pavimento, a dodici punti dai passaggi */
  const CON_FRECCE = /\/(tgz\d|estcarcere)$/;
  function fermo(m, x, y) {
    if (!CON_FRECCE.test(m.nome)) return null; const R = m.zone.filter(z => z.t === 'DOOR' && z.loc && z.r && !z.f.REMOVE).map(z => z.r), I = m.isole(), p = m.pg, qui = I[Math.max(0, Math.min(199, p.y + p.h)) * 320 + Math.max(0, Math.min(319, p.x + (p.w >> 1)))]; let e = 1e9, v = null;
    for (let b = 0; b < 200; b++) for (let a = 0; a < 320; a++) { const n = I[b * 320 + a]; if (!n || qui && n !== qui) continue; const d = (a - x) ** 2 + (b - y) ** 2; if (d < e && !R.some(r => a > r[0] - 12 && a < r[2] + 12 && b > r[1] - 12 && b < r[3] + 12)) { e = d; v = [a, b]; } }
    return v || [p.x + (p.w >> 1), p.y + p.h];
  }
  r.VIE = { fermo, frecce, uscita, gesto, persona, verso, T };
})(typeof window !== 'undefined' ? window : globalThis);
