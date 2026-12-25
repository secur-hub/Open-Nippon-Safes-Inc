/* Lingue. L'italiano e' il testo di partenza (dati.js, nomi.js, schermo.js); le altre arrivano da lingue/<codice>.js e cambiano solo le parole, mai la logica. */
(function (r) {
  'use strict';
  const L = r.LINGUA_TESTI || { cod: 'it' }, cod = L.cod, menu = L.menu || {};
  const LINGUE = { it: 'Italiano', en: 'English', fr: 'Français', de: 'Deutsch' }, PAESE = { it: 'it-IT', en: 'en-GB', fr: 'fr-FR', de: 'de-DE' }[cod];
  /* T('Posto {0}', 2): la frase nella lingua scelta, con i valori al loro posto */
  const T = (s, ...a) => { const t = menu[s] === undefined ? s : menu[s]; return a.length ? t.replace(/\{(\d)\}/g, (q, n) => a[n]) : t; };
  const NOMI_PROPRI = /^(Honest Chan|Chan|Doug|Donna|Dino|Dr\.|Max|Mr\.|Bobo|Gioconda|Figaro|Hot Sushi|Kos|Kubo|Handtracin'|Zeeu|Workin' Art|Minestra zoop|Zoop|Jagoo|Jewel|Untiled|Untitled|OROlogio|Fishy|Dentiero|Broken Art|Zagon|Noze|Secondo|Last Food|Tyoko|Tioko|ETERNAL|TV|CD|COBOL|Susy|Nippon|Vice|Buddha|Bouddha|Allen|Dead|Sento|XXX|Lucky|Mitsushita)(?![\wà-ÿ])/;
  const minimo = t => !t || cod === 'de' || NOMI_PROPRI.test(t) ? t : t[0].toLowerCase() + t.slice(1);       // in tedesco i nomi restano maiuscoli
  /* "leggi la lettera" con un oggetto in mano diventa "lettera" */
  const VIA = {
    en: /^(push|call|read|examine|open|break|saw|take|use|look at|hit|lift|turn on)\s+((the|a|an)\s+)?/i,
    fr: /^(appuye sur|appelle|lis|examine|ouvre|casse|scie|prends|utilise|regarde|frappe|soulève|allume)\s+(l'\s*|(le|la|les|un|une)\s+)?/i,
    de: /^(Drücke auf|Lies|Untersuche|Prüfe|Öffne|Zerschlage|Säge|Nimm|Benutze|Schlage)\s+((den|die|das|dem|der|ein|eine|einen)\s+)?/i
  }[cod];
  const nudo = l => VIA ? l.replace(VIA, '') : l;
  /* i testi del 1992: spazi, maiuscole a inizio frase, apostrofi staccati */
  function bello(s, punti) {
    s = s.replace(/@@+/g, '…').replace(/%s/g, punti || 0).replace(/\s+\/\s*|\s*\/\s+/g, '\n').replace(/ {2,}/g, ' ');
    if (cod === 'fr') s = s.replace(/\b([cdjlmnst]|qu)' +(?=[a-zàâäéèêëîïôöùûüh])/gi, "$1'").replace(/ +(?=[:;?!»])/g, '\u00a0');
    s = s.replace(/([a-zà-ÿß"][!?.] +)([a-zà-ÿ])/g, (t, p, l) => p + l.toUpperCase()).trim();
    const i = s.search(/[a-zà-ÿ]/i); return i >= 0 && i < 3 ? s.slice(0, i) + s[i].toUpperCase() + s.slice(i + 1) : s;
  }
  const primi = {}, italiano = (stanza, z) => primi[stanza + '/' + z.n] || z.l;      // l'etichetta italiana di una zona, qualunque lingua si veda
  function applica(D, NOMI) {
    if (!L.stanze || D.lingua === cod) return; D.lingua = cod;
    for (const k in L.stanze) {
      const S = D.stanze[k], q = L.stanze[k]; if (!S) continue; for (const b of ['com', 'fine']) if (q[b]) S[b] = [].concat(q[b]);
      for (const i in q.z || {}) {
        const z = S.z[i], w = q.z[i]; if (w.l && z.l) primi[k + '/' + z.n] = z.l; for (const b of ['l', 'd', 'st']) if (w[b]) z[b] = w[b];
        if (w.dg) w.dg.forEach((g, n) => { const v = z.dg[n]; if (!g || !v) return; if (v.t !== 'NULL') v.t = g[0]; g[1].forEach((t, j) => { if (v.r[j] && v.r[j].t !== 'NULL') v.r[j].t = t; }); });
      }
    }
    if (NOMI) Object.assign(NOMI, L.nomi);
  }
  r.LINGUA = { cod, LINGUE, PAESE, T, minimo, nudo, bello, italiano, applica }; if (r.DATI) applica(r.DATI, r.NOMI);
})(typeof window !== 'undefined' ? window : globalThis);
