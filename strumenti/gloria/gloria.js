/* La Hall of Fame: servizio Cloudflare a parte (nippon-gloria). Tiene nome scelto dal giocatore, paese (due lettere, ricavate dalla rete da Cloudflare), i tempi delle tre storie e il giorno.
   L'indirizzo di rete non si conserva: serve solo al freno contro gli abusi, sul momento. Il codice "id" sta sul dispositivo di chi si iscrive, serve ad aggiornare o togliere la propria riga e non esce mai da qui.
   Istruzioni in STATO-LAVORI.md. */
import { DurableObject } from 'cloudflare:workers';

const STORIE = ['dough', 'donna', 'dino'], MINIMI = { dough: 240, donna: 240, dino: 170 }, MASSIMO = 360000, TETTO = 5000, QUANTI = 100;      // MINIMI: secondi sotto i quali nemmeno una partita perfetta ci riesce
const VIETATE = /cazz|merda|stronz|puttan|troi[ae]|vaffan|minchi|coglion|froci|negr[oaie]|bastard|fuck|shit|cunt|bitch|nigg|faggot|whore|rapist|hitler|nazi|heilh|putain|merde|connard|salope|encul|niqu|scheis|fotze|hure(n|$)|arschl|wichs|schlampe|puta(s|$)|mierda|cabron|porn/;
export function pulisci(t) {
  if (typeof t !== 'string') return ''; const n = t.normalize('NFKC').replace(/\s+/g, ' ').trim(); if (!/^[\p{L}\p{N}][\p{L}\p{M}\p{N} ._'’-]{0,14}[\p{L}\p{M}\p{N}.!]$/u.test(n) || /\.\p{L}/u.test(n) || /\d{6}/.test(n)) return '';
  const s = n.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[013457$@]/g, c => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't' }[c] || c)).replace(/[^a-z]/g, ''); return VIETATE.test(s) ? '' : n;
}
export function tempiBuoni(t) { return !!t && typeof t === 'object' && STORIE.every(c => Number.isInteger(t[c]) && t[c] >= MINIMI[c] && t[c] <= MASSIMO); }

export class Gloria extends DurableObject {
  constructor(c, e) { super(c, e); this.sql = c.storage.sql; this.sql.exec('CREATE TABLE IF NOT EXISTS albo (n INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT UNIQUE, nome TEXT, paese TEXT, dough INTEGER, donna INTEGER, dino INTEGER, totale INTEGER, giorno TEXT); CREATE INDEX IF NOT EXISTS t ON albo (totale, n)'); }
  elenco(id) {
    const riga = r => ({ nome: r.nome, paese: r.paese, dough: r.dough, donna: r.donna, dino: r.dino, totale: r.totale, giorno: r.giorno, mio: !!id && r.id === id });
    const L = this.sql.exec('SELECT * FROM albo ORDER BY totale, n LIMIT ?', QUANTI).toArray().map((r, i) => ({ posto: i + 1, ...riga(r) })), quanti = this.sql.exec('SELECT COUNT(*) n FROM albo').one().n; let mio = L.find(r => r.mio) || null;
    if (id && !mio) { const r = this.sql.exec('SELECT * FROM albo WHERE id = ?', id).toArray()[0]; if (r) mio = { posto: this.sql.exec('SELECT COUNT(*) n FROM albo WHERE totale < ? OR totale = ? AND n < ?', r.totale, r.totale, r.n).one().n + 1, ...riga(r) }; }
    return { quanti, elenco: L, mio };
  }
  /* chi c'e' gia' puo' cambiare nome quando vuole; i tempi cambiano solo se il totale migliora */
  iscrivi(d) {
    const totale = STORIE.reduce((a, c) => a + d.tempi[c], 0), v = this.sql.exec('SELECT * FROM albo WHERE id = ?', d.id).toArray()[0], oggi = new Date().toISOString().slice(0, 10);
    if (v) { if (totale < v.totale) { this.sql.exec('DELETE FROM albo WHERE n = ?', v.n); this.sql.exec('INSERT INTO albo (id, nome, paese, dough, donna, dino, totale, giorno) VALUES (?,?,?,?,?,?,?,?)', d.id, d.nome, d.paese || v.paese, d.tempi.dough, d.tempi.donna, d.tempi.dino, totale, oggi); } else this.sql.exec('UPDATE albo SET nome = ? WHERE n = ?', d.nome, v.n); }
    else {
      if (this.sql.exec('SELECT COUNT(*) n FROM albo').one().n >= TETTO) { const u = this.sql.exec('SELECT n, totale FROM albo ORDER BY totale DESC, n DESC LIMIT 1').one(); if (u.totale <= totale) return this.elenco(d.id); this.sql.exec('DELETE FROM albo WHERE n = ?', u.n); }
      this.sql.exec('INSERT INTO albo (id, nome, paese, dough, donna, dino, totale, giorno) VALUES (?,?,?,?,?,?,?,?)', d.id, d.nome, d.paese, d.tempi.dough, d.tempi.donna, d.tempi.dino, totale, oggi);
    }
    return this.elenco(d.id);
  }
  togli(id) { this.sql.exec('DELETE FROM albo WHERE id = ?', id); return this.elenco(''); }
  /* per il proprietario */
  prova(giusta) { const t = Date.now(); this.errori = (this.errori || []).filter(e => t - e < 6e5); if (this.errori.length >= 20) return 429; if (giusta) return 200; this.errori.push(t); return 403; }
  tutto() { return this.sql.exec('SELECT n, nome, paese, dough, donna, dino, totale, giorno FROM albo ORDER BY totale, n LIMIT 1000').toArray(); }
  cancella(n) { this.sql.exec('DELETE FROM albo WHERE n = ?', n); return this.tutto(); }
}

async function uguali(a, b) { const h = t => crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)), [x, y] = (await Promise.all([h(a), h(b)])).map(v => new Uint8Array(v)); let d = 0; for (let i = 0; i < 32; i++) d |= x[i] ^ y[i]; return !d; }

const PAGINA = `<!DOCTYPE html><html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Nippon Safes: Hall of Fame, gestione</title>
<style>body{font:17px/1.45 system-ui,sans-serif;background:#fff3dc;color:#17121c;margin:0 auto;max-width:760px;padding:20px 16px 60px}h1{color:#c22f2a;font-size:26px}input,button{font:inherit;padding:10px 12px;border:2px solid #17121c;border-radius:10px;background:#fff;color:inherit}button{background:#1f6b48;color:#fff}td button{background:#c22f2a;padding:6px 10px}form{display:flex;gap:8px;flex-wrap:wrap}input{flex:1;min-width:150px}table{width:100%;border-collapse:collapse;margin-top:16px}td{padding:6px 4px;border-bottom:1px solid #0002;overflow-wrap:anywhere}</style>
<h1>Hall of Fame: gestione</h1><form id="f"><input id="p" type="password" placeholder="Password" autocomplete="current-password" aria-label="Password" required><button>Mostra</button></form><p id="m" role="status"></p><table id="t"></table>
<script>const $=i=>document.getElementById(i),h=s=>Math.floor(s/3600)+':'+String(Math.floor(s/60)%60).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
async function via(n){$('m').textContent='Un momento…';let v;try{v=await fetch('/gestione',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p:$('p').value,n})})}catch{$('m').textContent='Rete assente, riprova.';return}
if(!v.ok){$('m').textContent=v.status===503?'La password (PAROLA) non è ancora stata impostata su Cloudflare.':v.status===429?'Troppi tentativi: aspetta dieci minuti.':'Password sbagliata.';return}const L=await v.json();$('m').textContent=L.length?L.length+' iscritti':'Ancora nessuno.';$('t').textContent='';
L.forEach((r,i)=>{const q=$('t').insertRow();[i+1,r.nome,r.paese,h(r.totale),'Doug '+h(r.dough)+', Donna '+h(r.donna)+', Dino '+h(r.dino),r.giorno].forEach(x=>{q.insertCell().textContent=x});const b=document.createElement('button');b.textContent='Togli';b.onclick=()=>{if(confirm('Togliere '+r.nome+'?'))via(r.n)};q.insertCell().append(b)})}
$('f').onsubmit=e=>{e.preventDefault();via()}</script></html>`;

export default {
  async fetch(q, env) {
    const u = new URL(q.url), da = q.headers.get('Origin') || '', nostro = env.SITO.split(' ').includes(da), dice = (n, x) => new Response(x === undefined ? null : JSON.stringify(x), { status: n, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', Vary: 'Origin', ...(nostro ? { 'Access-Control-Allow-Origin': da } : {}) } }), ip = q.headers.get('CF-Connecting-IP') || '-', albo = n => env.GLORIA.get(env.GLORIA.idFromName(n));
    if (q.method === 'GET' && u.pathname === '/') return new Response(PAGINA, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY' } });
    if (q.method !== 'POST') return dice(404);
    let d; try { const t = await q.text(); if (t.length > 1000) return dice(413); d = JSON.parse(t); } catch { return dice(400); } if (!d || typeof d !== 'object') return dice(400);
    if (u.pathname === '/gestione') {
      if (!env.PAROLA) return dice(503); if (!(await env.PORTA.limit({ key: ip })).success) return dice(429); const A = albo('albo'), esito = await A.prova(typeof d.p === 'string' && await uguali(d.p, env.PAROLA)); if (esito !== 200) return dice(esito);
      return dice(200, Number.isInteger(d.n) ? await A.cancella(d.n) : await A.tutto());
    }
    if (!nostro) return dice(403); const A = albo(d.prova === true ? 'prova' : 'albo'), id = typeof d.id === 'string' && /^[0-9a-f-]{36}$/.test(d.id) ? d.id : '';
    if (u.pathname === '/classifica') { if (!(await env.FRENO.limit({ key: ip })).success) return dice(429); return dice(200, await A.elenco(id)); }
    if (!(await env.PORTA.limit({ key: ip })).success) return dice(429); if (!id) return dice(400);
    if (u.pathname === '/togli') return dice(200, await A.togli(id));
    if (u.pathname !== '/iscrivi') return dice(404);
    const nome = pulisci(d.nome); if (!nome) return dice(422, { errore: 'nome' }); if (!tempiBuoni(d.tempi)) return dice(422, { errore: 'tempi' });
    const p = q.cf && q.cf.country, paese = typeof p === 'string' && /^[A-Z]{2}$/.test(p) && p !== 'XX' ? p : ''; return dice(200, await A.iscrivi({ id, nome, paese, tempi: d.tempi }));
  }
};
