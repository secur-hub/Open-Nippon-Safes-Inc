/* Quanto e come si gioca: servizio Cloudflare a parte (nippon-numeri). Il gioco manda minuti, personaggio, lingua, tipo di schermo, ultima stanza e fine della storia.
   Non riceve e non conserva nomi, indirizzi, cookie o codici che riconoscano una persona: il codice della seduta nasce a caso ogni volta che si apre il gioco e non resta sul dispositivo.
   L'indirizzo di rete serve solo al freno contro gli abusi, sul momento. Istruzioni in STATO-LAVORI.md. */
import { DurableObject } from 'cloudflare:workers';

const CHI = ['dough', 'donna', 'dino', 'drki'], LINGUE = ['it', 'en', 'fr', 'de'], GIORNI = 400, TETTO = 20000;      // GIORNI: poi si cancella; TETTO: righe nuove al giorno
const oggi = (meno = 0) => new Date(Date.now() - meno * 864e5).toISOString().slice(0, 10);

export class Numeri extends DurableObject {
  constructor(c, e) { super(c, e); this.sql = c.storage.sql; this.sql.exec('CREATE TABLE IF NOT EXISTS sedute (id TEXT PRIMARY KEY, giorno TEXT, chi TEXT, prologo INTEGER, lingua TEXT, telefono INTEGER, secondi INTEGER, stanza TEXT, fine INTEGER); CREATE INDEX IF NOT EXISTS g ON sedute (giorno)'); }
  segna(d) {
    const c = this.sql.exec('SELECT 1 FROM sedute WHERE id = ?', d.id).toArray().length;
    if (!c) { if (this.sql.exec('SELECT COUNT(*) n FROM sedute WHERE giorno = ?', oggi()).one().n >= TETTO) return; this.sql.exec('DELETE FROM sedute WHERE giorno < ?', oggi(GIORNI)); }
    this.sql.exec('INSERT INTO sedute VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET secondi = MAX(secondi, excluded.secondi), stanza = excluded.stanza, fine = MAX(fine, excluded.fine)', d.id, oggi(), d.chi, d.prologo, d.lingua, d.telefono, d.secondi, d.stanza, d.fine);
  }
  /* al massimo 20 password sbagliate ogni 10 minuti, da chiunque arrivino */
  prova(giusta) { const t = Date.now(); this.errori = (this.errori || []).filter(e => t - e < 6e5); if (this.errori.length >= 20) return 429; if (giusta) return 200; this.errori.push(t); return 403; }
  leggi(giorni) {
    const da = oggi(giorni - 1), q = (s) => this.sql.exec(s, da).toArray(), W = ' FROM sedute WHERE giorno >= ? ', tempi = q('SELECT secondi s' + W + 'ORDER BY s').map(r => r.s), n = tempi.length;
    return { n, media: n ? tempi.reduce((a, b) => a + b, 0) / n : 0, meta: n ? tempi[n >> 1] : 0, totale: tempi.reduce((a, b) => a + b, 0),
      giorni: q('SELECT giorno k, COUNT(*) n, SUM(secondi) s' + W + 'GROUP BY k ORDER BY k DESC LIMIT 60'), chi: q('SELECT CASE prologo WHEN 1 THEN \'prologo\' ELSE chi END k, COUNT(*) n, AVG(secondi) s, SUM(fine) f' + W + 'GROUP BY k ORDER BY n DESC'),
      lingue: q('SELECT lingua k, COUNT(*) n, AVG(secondi) s' + W + 'GROUP BY k ORDER BY n DESC'), schermi: q('SELECT CASE telefono WHEN 1 THEN \'telefono o tavoletta\' ELSE \'computer\' END k, COUNT(*) n, AVG(secondi) s' + W + 'GROUP BY k ORDER BY n DESC'),
      stanze: q('SELECT CASE prologo WHEN 1 THEN \'prologo\' ELSE chi END || \' · \' || stanza k, COUNT(*) n, AVG(secondi) s' + W + 'AND fine = 0 GROUP BY k ORDER BY n DESC LIMIT 20') };
  }
}

/* confronto in tempo costante, sulle impronte */
async function uguali(a, b) { const h = t => crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)), [x, y] = (await Promise.all([h(a), h(b)])).map(v => new Uint8Array(v)); let d = 0; for (let i = 0; i < 32; i++) d |= x[i] ^ y[i]; return !d; }

const PAGINA = `<!DOCTYPE html><html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Nippon Safes: i numeri</title>
<style>body{font:17px/1.45 system-ui,sans-serif;background:#fff3dc;color:#17121c;margin:0 auto;max-width:720px;padding:20px 16px 60px}h1{color:#c22f2a;font-size:28px;margin:0 0 12px}h2{font-size:19px;margin:28px 0 6px}input,button,select{font:inherit;padding:10px 12px;border:2px solid #17121c;border-radius:10px;background:#fff;color:inherit}button{background:#1f6b48;color:#fff}form{display:flex;gap:8px;flex-wrap:wrap}input{flex:1;min-width:150px}
.g{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin-top:18px}.g div{background:#fff;border:2px solid #17121c;border-radius:12px;padding:10px 12px}.g b{display:block;font-size:26px}table{width:100%;border-collapse:collapse}td,th{text-align:right;padding:6px 4px;border-bottom:1px solid #0002}td:first-child,th:first-child{text-align:left;overflow-wrap:anywhere}th{font-size:14px;font-weight:600}small{color:#5b5260}</style>
<h1>I numeri di Nippon Safes</h1><form id="f"><input id="p" type="password" placeholder="Password" autocomplete="current-password" aria-label="Password" required><select id="d" aria-label="Periodo"><option value="7">7 giorni<option value="30" selected>30 giorni<option value="400">tutto</select><button>Mostra</button></form><p id="m" role="status"></p><main id="r"></main>
<script>const $=i=>document.getElementById(i),t=s=>s<60?Math.round(s)+' s':s<3600?Math.round(s/60)+' min':(s/3600).toFixed(1).replace('.',',')+' ore',E=(n,x,p)=>{const e=document.createElement(n);if(x!==undefined)e.textContent=x;p&&p.append(e);return e};
function tab(h,c,R){E('h2',h,$('r'));if(!R.length){E('small','Ancora niente.',$('r'));return}const T=E('table',undefined,$('r')),a=E('tr',undefined,T);c.forEach(x=>E('th',x,a));R.forEach(r=>{const q=E('tr',undefined,T);r.forEach(x=>E('td',x,q))})}
async function via(){$('m').textContent='Un momento…';$('r').textContent='';let v;try{v=await fetch('/leggi',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p:$('p').value,g:+$('d').value})})}catch{$('m').textContent='Rete assente, riprova.';return}
if(!v.ok){$('m').textContent=v.status===503?'La password non è ancora stata impostata su Cloudflare.':v.status===429?'Troppi tentativi: aspetta dieci minuti.':'Password sbagliata.';return}const d=await v.json();$('m').textContent='';const G=E('div',undefined,$('r'));G.className='g';
[['Partite',d.n],['Durata media',t(d.media)],['Metà gioca più di',t(d.meta)],['Tempo in tutto',t(d.totale)]].forEach(([a,b])=>{const c=E('div',undefined,G);E('b',b,c);E('span',a,c)});
tab('Con chi giocano',['Personaggio','Partite','Media','Storie finite'],d.chi.map(r=>[r.k,r.n,t(r.s),r.f]));const L={"ufficio":"Ufficio del direttore","museo":"Museo","caveau":"Caveau del museo","estmuseo":"Davanti al museo","plaza3":"Davanti al museo","endtgz":"Davanti al museo","plaza1":"Piazza dell'Hot Sushi","intsushi":"Hot Sushi","hotsushi":"Hot Sushi","via1":"Via dell'edicola","via2":"Via dei Grandi Magazzini","vicolo":"Vicolo","market":"Grandi Magazzini","resest":"Residenza imperiale","resint":"Dentro la residenza","salone":"Salone della residenza","stanzaimp":"Stanza dell'imperatore","metro":"Metrò","metrolab1":"Tunnel del metrò","metrolab2":"Tunnel del metrò","kinza":"Stazione di Kinza","subu":"Stazione di Subu","tozaiku":"Stazione di Tozaiku","plaza2":"Piazza di Subu","plaza4":"Piazza di Kinza","tvtower":"Torre TV","towertop":"Cima della torre TV","arenasumo":"Arena del sumo","sento":"Bagni Sento","sentoantic":"Bagni Sento","ristoint":"Ristorante","punks":"Parco, i punk","pacinko":"Sala Pacinko","pacinkoexa":"Sala Pacinko","salonbeaute":"Salone di bellezza","hotelest":"Hotel","corrihotel":"Hotel","hotel":"Hotel","corpohall":"Mitsushita","salatest":"Mitsushita","labo1":"Laboratorio","labo2":"Laboratorio","casadough":"Casa di Doug","estcarcere":"Fuori dal carcere","taxint":"Taxi","basemon":"Ai piedi del monastero","piazzale1":"Monastero","piazzale2":"Giardino del monastero","guru":"Monastero","cucina":"Monastero","corridoio":"Monastero","salabudda":"Monastero","estgrotta":"Grotta","intgrotta":"Grotta","fornace":"Grotta","night":"Notte a Tioko"},dove=k=>{const[a,b]=k.split(' · '),l=L[b]||(/^parco/.test(b)?'Parco':/^fogne/.test(b)?'Fogne':/^tgz/.test(b)?'Tangenziale':/^cella/.test(b)?'Monastero':'');return a+' · '+(l?l+' ('+b+')':b)};tab('Dove smettono',['Ultima stanza','Partite','Media'],d.stanze.map(r=>[dove(r.k),r.n,t(r.s)]));tab('In che lingua',['Lingua','Partite','Media'],d.lingue.map(r=>[r.k,r.n,t(r.s)]));tab('Con quale schermo',['Schermo','Partite','Media'],d.schermi.map(r=>[r.k,r.n,t(r.s)]));tab('Giorno per giorno',['Giorno','Partite','Tempo'],d.giorni.map(r=>[r.k.split('-').reverse().join('/'),r.n,t(r.s)]))}
$('f').onsubmit=e=>{e.preventDefault();via()};$('d').onchange=()=>{$('p').value&&via()}</script></html>`;

export default {
  async fetch(q, env) {
    const u = new URL(q.url), dice = (n, x) => new Response(x === undefined ? null : JSON.stringify(x), { status: n, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } }), ip = q.headers.get('CF-Connecting-IP') || '-', archivio = () => env.NUMERI.get(env.NUMERI.idFromName(env.ARCHIVIO));
    if (q.method === 'GET' && u.pathname === '/') return new Response(PAGINA, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY' } });
    if (q.method !== 'POST') return dice(404);
    let d; try { const t = await q.text(); if (t.length > 1000) return dice(413); d = JSON.parse(t); } catch { return dice(400); } if (!d || typeof d !== 'object') return dice(400);
    if (u.pathname === '/leggi') {
      if (!env.PAROLA) return dice(503); if (!(await env.PORTA.limit({ key: ip })).success) return dice(429); const esito = await archivio().prova(typeof d.p === 'string' && await uguali(d.p, env.PAROLA)); if (esito !== 200) return dice(esito);
      return dice(200, await archivio().leggi([7, 30].includes(d.g) ? d.g : GIORNI));
    }
    if (u.pathname !== '/' || !env.SITO.split(' ').includes(q.headers.get('Origin') || '')) return dice(403); if (!(await env.FRENO.limit({ key: ip })).success) return dice(429);
    if (!/^[0-9a-f-]{36}$/.test(d.id) || !CHI.includes(d.chi) || !LINGUE.includes(d.lingua) || !/^[a-z0-9_]{1,24}$/.test(d.stanza) || !(d.secondi >= 1 && d.secondi < 86400)) return dice(400);
    await archivio().segna({ id: d.id, chi: d.chi, prologo: d.prologo ? 1 : 0, lingua: d.lingua, telefono: d.telefono ? 1 : 0, secondi: Math.round(d.secondi), stanza: d.stanza, fine: d.fine ? 1 : 0 }); return dice(204);
  }
};
