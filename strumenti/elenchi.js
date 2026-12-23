/* Divide il lavoro in 6 parti: scrive prova-hd/parteN/elenco.md e elenco.json.  node strumenti/elenchi.js */
const fs = require('fs'); require('../gioco/dati.js'); require('../gioco/hd/hd.js'); const D = DATI, H = HD;
const P = { 1: 'plaza3 night metro resest via2 plaza2', 2: 'casadough estcarc taxint tgz resint pacinko pacinkoexa hotelest', 3: 'piazzale1 piazzale2 corrimon cellamon basemon cucinaref guru salabuddah fogne fognelab1 fognelab2 fognelab3 fognelab4 fognelab5 fognelab6 fognecelle metrolab', 4: 'corpohall labo1 labo2 salatest test towertop tvtower sento sentoantic ristoint arenasumo market', 5: 'parco1 parco2 parco3 parco4 plaza4 punks corrihotel hotel salonbeaute salone stanzimp', 6: 'ingressocav grottaint fornace final intro title1 title2 title3 title4 titledesk' };
const di = {}; for (const n in P) for (const b of P[n].split(' ')) di[b] = +n;
const E = {}; for (const n in P) E[n] = { sfondi: {}, figure: {}, ritratti: {}, icone: [] };
const fatto = c => H[c] || H[c.split('/')[1]], presi = {};
const trova = (disk, n) => [disk + '/' + n, 'disk0/' + n, ...[1, 2, 3, 4].map(d => `disk${d}/${n}`)].find(k => D.immagini[k]);
const prendi = (n, disk, nome, dove) => { const k = trova(disk, nome); if (!k || fatto(k)) return; const p = presi[k] || (presi[k] = n), t = E[p][/\.talk$/.test(k) ? 'ritratti' : 'figure'], q = D.immagini[k]; (t[k] = t[k] || { file: 'gioco/orig/' + q[0], w: q[1], h: q[2], fotogrammi: q[3], stanze: [] }).stanze.push(dove); };
// personaggi interi
for (const [n, l] of [[2, 'dough minidough dough.talk'], [4, 'minidino'], [5, 'donnatras minidonna minidonnatras donnatras.talk'], [6, 'drki minidrki drki.talk']]) for (const x of l.split(' ')) prendi(n, 'disk0', x, 'personaggio');
const persi = new Set();
for (const k in D.stanze) { const S = D.stanze[k], n = di[S.bg] || (/^dough/.test(k) ? 2 : /^donna/.test(k) ? 5 : /^drki/.test(k) ? 6 : /common/.test(k) ? 4 : 0); if (!n) { if (!H.stanze[S.disk + '/' + S.bg]) persi.add(k); }
  const p = n || (/^dough/.test(k) ? 2 : 1), disk = S.disk || 'disk0'; if (di[S.bg]) (E[n].sfondi[disk + '/' + S.bg] = E[n].sfondi[disk + '/' + S.bg] || []).push(k);
  for (const z of S.z) { if (z.img && z.img !== 'yourself') { prendi(p, disk, z.img, k + ':' + z.n); if (z.t === 'SPEAK') prendi(p, disk, z.img + '.talk', k + ':' + z.n); } if (z.tf) prendi(p, disk, z.tf, k + ':' + z.n); } }
// icone: a chi ha la stanza dove l'oggetto si prende
const visti = new Set(H.icone.nomi); const gi = {};
for (const pg of ['dough', 'dino', 'donna', 'drki']) for (const o of D.oggetti[pg]) { if (visti.has(o)) continue; visti.add(o); let n = 0; for (const k in D.stanze) if (k.startsWith(pg)) for (const z of D.stanze[k].z) if (!n && (z.ic === o || z.o3 === o) && di[D.stanze[k].bg]) n = di[D.stanze[k].bg]; n = n || { dough: 2, dino: 4, donna: 5, drki: 6 }[pg]; E[n].icone.push(o + ' (' + pg + ', fotogramma ' + (5 + D.oggetti[pg].indexOf(o)) + ' di gioco/orig/' + D.immagini['disk0/' + pg + '.objs'][0] + ')'); }
for (const n in E) { const e = E[n]; fs.writeFileSync(`prova-hd/parte${n}/elenco.json`, JSON.stringify(e, null, 1)); let t = `# Parte ${n}\n\n## Sfondi (${Object.keys(e.sfondi).length})\n`; for (const b in e.sfondi) t += `- ${b}: ${e.sfondi[b].join(', ')}\n`;
  for (const q of ['figure', 'ritratti']) { t += `\n## ${q} (${Object.keys(e[q]).length})\n`; for (const k in e[q]) { const f = e[q][k]; t += `- ${k}: ${f.w}x${f.h}, ${f.fotogrammi} fotogr.; ${[...new Set(f.stanze)].slice(0, 5).join(', ')}\n`; } } t += `\n## Icone della borsa (${e.icone.length})\n- ` + e.icone.join('\n- ') + '\n'; fs.writeFileSync(`prova-hd/parte${n}/elenco.md`, t);
  console.log(n, 'sfondi', Object.keys(e.sfondi).length, 'figure', Object.keys(e.figure).length, 'fotogrammi', Object.values(e.figure).reduce((a, f) => a + f.fotogrammi, 0), 'ritratti', Object.keys(e.ritratti).length, 'icone', e.icone.length); }
console.log('senza padrone', [...persi].join(' ')); const tutte = Object.keys(D.immagini).filter(k => !presi[k] && !fatto(k)); console.log('immagini non usate da nessuna stanza', tutte.length, tutte.join(' ').slice(0, 1500));
