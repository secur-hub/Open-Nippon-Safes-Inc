/* Il modulo "Scrivici" del gioco: servizio Cloudflare a parte (nippon-contatto), cosi' il gioco non ne dipende.
   Controlla l'antibot (Turnstile), poi spedisce una email al proprietario. Non conserva niente. Istruzioni in STATO-LAVORI.md. */
import { EmailMessage } from 'cloudflare:email';

const b64 = t => { const b = new TextEncoder().encode(t); let s = ''; for (const c of b) s += String.fromCharCode(c); return btoa(s); };
const riga = (t, n) => String(t ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, n);

function lettera(env, d) {
  const testo = `${d.testo}\n\n-- \nNome: ${d.nome || '(non scritto)'}\nEmail: ${d.email || '(non scritta)'}\nLingua del gioco: ${d.lingua}\n`;
  return [`From: "Nippon Safes" <${env.DA}>`, `To: <${env.A}>`, ...(d.email ? [`Reply-To: <${d.email}>`] : []), `Subject: =?UTF-8?B?${b64('Nippon Safes: messaggio di ' + (d.nome || 'un giocatore'))}?=`,
    `Message-ID: <${crypto.randomUUID()}@${env.DA.split('@')[1]}>`, `Date: ${new Date().toUTCString().replace('GMT', '+0000')}`, 'MIME-Version: 1.0', 'Content-Type: text/plain; charset=utf-8', 'Content-Transfer-Encoding: base64', '', b64(testo).replace(/.{76}/g, '$&\r\n')].join('\r\n');
}

export default {
  async fetch(q, env) {
    const o = q.headers.get('Origin') || '', buona = !!o && env.SITO.split(' ').includes(o),      /* SITO: gli indirizzi del gioco, separati da uno spazio */ H = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', Vary: 'Origin', ...(buona ? { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type' } : {}) }, dice = (n, errore) => new Response(JSON.stringify(errore ? { errore } : { ok: true }), { status: n, headers: H });
    if (!buona) return dice(403, 'origine'); if (q.method === 'OPTIONS') return new Response(null, { status: 204, headers: H }); if (q.method !== 'POST') return dice(405, 'metodo');
    const ip = q.headers.get('CF-Connecting-IP') || '-'; if (env.FRENO && !(await env.FRENO.limit({ key: ip })).success) return dice(429, 'troppi');
    let d; try { const t = await q.text(); if (t.length > 20000) return dice(413, 'lungo'); d = JSON.parse(t); } catch { return dice(400, 'dati'); } if (!d || typeof d !== 'object') return dice(400, 'dati');
    if (d.sito) return dice(200);      // campo nascosto: lo riempiono solo i robot
    const m = { nome: riga(d.nome, 60), email: riga(d.email, 120), lingua: riga(d.lingua, 2), testo: String(d.testo ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, 4000) };
    if (m.testo.length < 3 || m.email && !/^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(m.email)) return dice(400, 'dati');
    const v = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: String(d.prova || ''), remoteip: ip }) }).then(r => r.json()).catch(() => ({}));
    if (!v.success) { const c = v['error-codes'] || []; if (c.some(x => /secret/.test(x))) { console.error('chiave Turnstile sbagliata'); return dice(500, 'chiave'); } return dice(403, 'robot'); }
    try { await env.POSTA.send(new EmailMessage(env.DA, env.A, lettera(env, m))); } catch (e) { console.error('invio non riuscito', e && e.message); return dice(502, 'invio'); }
    return dice(200);
  }
};
