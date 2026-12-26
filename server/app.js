/* The game server. It replays every tap with the same rules as the phone (public/game.js),
   so the phone can only ask for things. The server decides how many coins a player has. */
const express = require('express');
const fs = require('fs');
const path = require('path');
const { randomUUID, randomInt } = require('crypto');
const G = require('../public/game.js');

const PUBLIC = path.join(__dirname, '..', 'public');
const CITY = ['Corner Kettle', 'Second Bloom', 'Glow Theory', 'Side B', 'Dev Prints', 'Noor Atelier', 'Leaf Letter', 'Skyline Media'];
const SUPPLIERS = { cafe: ['Harbour Bakehouse', 'Morning Mill'], boutique: ['Cotton Row', 'Stitch Supply'], studio: ['Oak & Ash', 'Loom House'], agency: ['Pixel Yard', 'Studio Nine'] };
const any = a => a[Math.floor(Math.random() * a.length)];
const BANK_MAX = 600;   // a player who loses signal can catch up at most 10 minutes
const CITY_GAP = 20;    // seconds between visits from city shoppers

class Problem extends Error { constructor(code, status = 400) { super(code); this.status = status; } }

/* deps: { rpc(name, args), whoIs(token) -> user id or null, forget(userId), publicConfig, missing[] } */
function createApp(deps) {
  const { rpc } = deps;
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '300kb' }));

  const pictures = () => { try { return fs.readdirSync(path.join(PUBLIC, 'images')).filter(f => /\.(png|jpe?g|webp)$/i.test(f)); } catch { return []; } };
  app.get('/config.js', (q, r) => {
    r.type('js').set('cache-control', 'no-store');
    r.send('window.COZY = ' + JSON.stringify({ ...(deps.missing.length ? {} : deps.publicConfig), images: pictures(), showSlots: !process.env.REPLIT_DEPLOYMENT, setup: deps.missing }).replace(/</g, '\\u003c') + ';');
  });
  // A plain yes/no page for whoever is setting the game up. It never shows a key.
  app.get('/setup', async (q, r) => {
    const rows = [['Secrets are filled in', !deps.missing.length, deps.missing.length ? 'Missing: ' + deps.missing.join(', ') : '']];
    if (!deps.missing.length) { try { await rpc('city_look', {}); rows.push(['Database is connected and set up', true, '']); } catch (e) { rows.push(['Database is connected and set up', false, 'Check SUPABASE_URL and SUPABASE_SECRET_KEY, and that setup.sql was run.']); } }
    rows.push([`Pictures found: ${pictures().length}`, true, '']);
    r.send(`<!DOCTYPE html><meta name="viewport" content="width=device-width"><title>Setup check</title><body style="font:18px/1.6 system-ui;max-width:560px;margin:40px auto;padding:0 20px;background:#F6EEE6;color:#2A1D18"><h1>Setup check</h1>${rows.map(([t, ok, why]) => `<p><b style="color:${ok ? '#2A7A48' : '#B3261E'}">${ok ? 'OK' : 'Fix this'}</b> &nbsp;${t}${why ? `<br><small>${why}</small>` : ''}</p>`).join('')}<p><a href="/">Open the game</a> &nbsp; <a href="/images.html">Picture checklist</a></p>`);
  });

  /* ---------- who is asking ---------- */
  const seen = new Map(), hits = new Map();
  setInterval(() => { const t = Date.now(); for (const [k, v] of seen) if (v.until < t) seen.delete(k); hits.clear(); }, 60000).unref();
  const auth = async (q, r, next) => {
    try {
      if (deps.missing.length) throw new Problem('setup', 503);
      const token = (q.get('authorization') || '').replace(/^Bearer /, '');
      if (!token) throw new Problem('login', 401);
      let hit = seen.get(token);
      if (!hit || hit.until < Date.now()) { const id = await deps.whoIs(token); if (!id) throw new Problem('login', 401); hit = { id, until: Date.now() + 60000 }; seen.set(token, hit); }
      const n = (hits.get(hit.id) || 0) + 1; hits.set(hit.id, n);
      if (n > 150) throw new Problem('slow', 429);
      q.user = hit.id; next();
    } catch (e) { fail(r, e); }
  };
  const fail = (r, e) => { if (!(e instanceof Problem)) console.error(e); r.status(e.status || 500).json({ error: e instanceof Problem ? e.message : 'server' }); };

  /* ---------- one player at a time ---------- */
  const cache = new Map(), queue = new Map();
  const inTurn = (id, fn) => { const p = (queue.get(id) || Promise.resolve()).catch(() => {}).then(fn); queue.set(id, p); p.catch(() => {}).finally(() => { if (queue.get(id) === p) queue.delete(id); }); return p; };
  const load = async id => {
    const d = await rpc('game_load', { p_user: id });
    if (!d.save) { cache.delete(id); return null; }
    const s = { state: d.save.state, version: +d.save.version, batch: d.save.last_batch, bank: +d.save.time_bank, at: Date.now() - d.save.idle * 1000, age: +d.save.age, read: Date.now() };
    cache.set(id, s); if (cache.size > 2000) cache.delete(cache.keys().next().value);
    return s;
  };
  const stale = e => /stale/.test(e.message);

  /* Replay the phone's taps on the server's copy, then do one optional extra job, then save it all together. */
  const turn = (id, body, job) => inTurn(id, async () => {
    for (let attempt = 0; ; attempt++) {
      const c = (attempt === 0 && cache.get(id)) || await load(id);
      if (!c) throw new Problem('nogame', 404);
      const mine = +body.version === c.version;
      // The phone is resending something we already saved: just hand back the result.
      if (!mine && body.batch && body.batch === c.batch) return { version: c.version, state: c.state };
      if (!mine) { if (attempt === 0) { cache.delete(id); continue; } return { version: c.version, state: c.state, moved: true }; }

      const now = Date.now(); let s = c.state, bank = Math.min(BANK_MAX, c.bank + (now - c.at) / 1000), refused = false;
      const log = Array.isArray(body.log) ? body.log.slice(0, 3000) : [];
      let total = 0;
      for (const raw of log) {
        const a = Array.isArray(raw) ? { t: 'tick', inShop: raw[1] === 1 } : G.clean(raw), times = Array.isArray(raw) ? Math.max(0, Math.min(2400, raw[0] | 0)) : 1;
        if (!a) { refused = true; continue; }
        if (a.t === 'tick') a.dt = G.TICK;
        for (let k = 0; k < times; k++) {
          if (++total > 6000) { refused = true; break; }
          if (a.t === 'tick' && !s.modal) { if (bank < G.TICK - 3) { refused = true; break; } bank -= G.TICK; } // no faster than real time
          s = G.step(s, a);
        }
      }
      const phoneAgrees = !refused && body.digest === G.digest(s);
      const sales = await rpc('game_sales', { p_user: id });
      for (const x of sales) s = G.step(s, { t: 'sold', sale: { listingId: x.listing, qty: x.qty, buyer: x.buyer } });

      const base = { p_user: id, p_version: c.version, p_batch: String(body.batch || '').slice(0, 40), p_bank: Math.round(bank * 100) / 100, p_sales: sales.map(x => x.id) };
      const save = async (state, fn = 'game_save', extra = {}) => {
        const version = +(await rpc(fn, { ...base, p_state: state, ...extra }));
        cache.set(id, { ...c, state, version, batch: base.p_batch, bank: base.p_bank, at: now });
        return version;
      };
      try {
        if (job) {
          try {
            const [state, fn, extra] = await job(s);
            const version = await save(state, fn, extra);
            return { version, state };
          } catch (e) {
            if (stale(e)) throw e;
            if (/changed/.test(e.message) && attempt < 2) { cache.delete(id); continue; }
            const code = e instanceof Problem ? e.message : (/\b(gone|own|full|changed)\b/.exec(e.message) || [])[0];
            if (!code) throw e;
            return { version: await save(s), state: s, error: code }; // the job failed, the play before it still counts
          }
        }
        const version = await save(s);
        return phoneAgrees && !sales.length ? { version } : { version, state: s };
      } catch (e) {
        cache.delete(id);
        if (stale(e) && attempt < 2) continue;
        throw e;
      }
    }
  });
  const route = (url, fn) => app.post(url, auth, async (q, r) => { try { cityVisit(); r.json(await fn(q.user, q.body || {})); } catch (e) { fail(r, e); } });

  route('/api/load', id => inTurn(id, async () => { const c = await load(id); return c ? { version: c.version, state: c.state } : { state: null }; }));
  route('/api/new', (id, b) => inTurn(id, async () => {
    const name = G.cleanName(b.name), biz = G.cleanName(b.biz);
    if (!name || !biz || !Object.hasOwn(G.INDUSTRIES, b.ind) || !Object.hasOwn(G.AIMS, b.aim)) throw new Problem('form');
    const old = await load(id);
    if (old && old.age < 86400) throw new Problem('restart');
    const state = G.newGame({ id, rng: randomInt(1, 2 ** 31 - 1), name, biz, ind: b.ind, aim: b.aim, look: Number.isInteger(b.look) && b.look >= 0 && b.look < 6 ? b.look : 0 });
    await rpc('game_new', { p_user: id, p_state: state }); cache.delete(id);
    const c = await load(id); return { version: c.version, state: c.state };
  }));
  route('/api/sync', (id, b) => turn(id, b));
  route('/api/market/browse', async (id, b) => ({ offers: await rpc('market_browse', { p_user: id, p_inds: (Array.isArray(b.inds) ? b.inds : []).filter(i => Object.hasOwn(G.INDUSTRIES, i)).slice(0, 2) }) }));
  route('/api/market/publish', (id, b) => turn(id, b, async s => {
    const { item, qty, price } = b.job || {}, h = s.shops[s.cur];
    if (![item, qty, price].every(Number.isInteger) || !G.TIERS[item] || qty < 1 || qty > 10 || h.stock[item] < qty) throw new Problem('stock');
    const [lo, hi] = G.priceRange(item); if (price < lo || price > hi) throw new Problem('price');
    const listing = { id: randomUUID(), sellerId: id, shopName: h.biz, ind: h.ind, item, qty, price, createdAt: Date.now() };
    const n = G.step(s, { t: 'list', listing }); if (n === s) throw new Problem('full');
    return [n, 'market_publish', { p_listing: listing.id, p_shop: h.biz, p_ind: h.ind, p_item: item, p_qty: qty, p_price: price }];
  }));
  route('/api/market/withdraw', (id, b) => turn(id, b, async s => {
    const l = s.listings.find(x => x.id === (b.job || {}).id); if (!l) throw new Problem('gone');
    return [G.step(s, { t: 'unlist', id: l.id, returned: l.left }), 'market_withdraw', { p_listing: l.id, p_left: l.left }];
  }));
  route('/api/market/buy', (id, b) => turn(id, b, async s => {
    const { id: lid, qty, price } = b.job || {};
    if (!/^[0-9a-f-]{36}$/.test(String(lid)) || !Number.isInteger(qty) || qty < 1 || qty > 10) throw new Problem('gone');
    const l = await rpc('market_find', { p_listing: lid });
    if (!l || l.status !== 'open' || l.left < qty) throw new Problem('gone');
    if (l.price !== price) throw new Problem('changed');
    const offer = { ind: l.ind, item: l.item, price: l.price, player: !!l.seller };
    if (G.buyBlock(s, offer)) throw new Problem('locked');
    if (s.coins < l.price * qty) throw new Problem('coins');
    return [G.step(s, { t: 'mbuy', offer, qty }), 'market_buy', { p_listing: lid, p_qty: qty, p_price: l.price, p_buyer: s.shops[s.cur].biz }];
  }));
  route('/api/forget', id => inTurn(id, async () => { await deps.forget(id); cache.delete(id); for (const [k, v] of seen) if (v.id === id) seen.delete(k); return { ok: true }; }));

  /* ---------- city shoppers: keep the market alive when few people are playing ---------- */
  let busy = false, last = 0;
  const cityVisit = async force => {
    if (busy || (!force && Date.now() - last < CITY_GAP * 1000)) return;
    busy = true; last = Date.now();
    try {
      const secs = force || +(await rpc('city_turn', { p_gap: CITY_GAP })); if (!secs) return;
      const look = await rpc('city_look', {});
      for (const l of look.players) {
        const want = G.cityDemand(l, null) * secs / 60, qty = Math.floor(want) + (Math.random() < want % 1 ? 1 : 0);
        if (qty > 0) await rpc('city_buy', { p_listing: l.id, p_qty: Math.min(10, qty), p_name: any(CITY) });
      }
      for (const ind of Object.keys(G.INDUSTRIES)) for (let n = look.city[ind] || 0; n < 5; n++) {
        const item = n % 5; await rpc('city_stock', { p_shop: any(SUPPLIERS[ind]), p_ind: ind, p_item: item, p_qty: 2 + Math.floor(Math.random() * 5), p_price: Math.round(G.TIERS[item].price * (0.72 + Math.random() * 0.2)) });
      }
    } catch (e) { console.error('City shoppers:', e.message); } finally { busy = false; }
  };
  app.cityVisit = cityVisit;

  app.use('/images', express.static(path.join(PUBLIC, 'images'), { maxAge: '1h' }));
  app.use(express.static(PUBLIC, { maxAge: 0 }));
  app.use((e, q, r, n) => r.status(400).json({ error: 'request' }));
  return app;
}
module.exports = { createApp };
