/* Online play: login, cloud saves and the live market.
   The phone plays instantly, keeps a list of taps, and sends it every few seconds.
   The server replays the taps, saves the result, and corrects the phone if they ever disagree. */
const net = {
  on: !!((window.COZY || {}).url && window.COZY.key), stage: 'loading', offline: false, google: false, email: '', msg: '', subs: new Set(),
  version: 0, log: [], chain: Promise.resolve(), lostAt: 0,
  set(p) { Object.assign(this, p); this.v = (this.v || 0) + 1; this.subs.forEach(f => f()); },

  async boot() {
    const C = window.COZY;
    try {
      await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/dist/umd/supabase.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
      this.sb = window.supabase.createClient(C.url, C.key);
      fetch(C.url + '/auth/v1/settings', { headers: { apikey: C.key } }).then(r => r.json()).then(d => this.set({ google: !!(d.external && d.external.google) })).catch(() => {});
      this.sb.auth.onAuthStateChange((ev, ses) => setTimeout(() => {
        if (ev === 'PASSWORD_RECOVERY') return this.set({ stage: 'newpass' });
        if (ev === 'SIGNED_OUT') { store.set(null); this.log = []; return this.set({ stage: 'login', email: '' }); }
        if (ses && ses.user.id !== this.uid && this.stage !== 'newpass') { this.uid = ses.user.id; this.email = ses.user.email || ''; this.enter(); }
        if (!ses && this.stage === 'loading') this.set({ stage: 'login' });
      }, 0));
    } catch (e) { this.set({ stage: 'login', msg: 'Could not reach the login service. Check your internet and reload.' }); }
  },
  async token() { const { data } = await this.sb.auth.getSession(); return data.session ? data.session.access_token : ''; },
  async post(path, body) {
    const text = JSON.stringify(body || {});
    const r = await fetch('api/' + path, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + await this.token() }, body: text, keepalive: text.length < 60000 });
    const d = await r.json().catch(() => ({ error: 'server' }));
    if (!r.ok) { const e = new Error(d.error || 'server'); e.code = r.status; throw e; }
    return d;
  },
  async enter() {
    this.set({ stage: 'loading', msg: '' });
    try { const d = await this.post('load'); this.adopt(d); }
    catch (e) { if (e.code === 401) return this.leave(); this.set({ stage: 'trouble', msg: e.code === 503 ? 'The game is still being set up. Please come back soon.' : 'Could not load your game. Check your internet.' }); }
  },
  adopt(d) { this.log = []; if (d.state) { this.version = d.version; store.set(d.state); this.set({ stage: 'play' }); } else { store.set(null); this.set({ stage: 'new' }); } },
  async create(form) { try { this.adopt(await this.post('new', form)); } catch (e) { return e.message === 'restart' ? 'You can start over once a day. Try again tomorrow.' : 'That did not go through. Please try again.'; } },
  leave() { this.uid = null; return this.sb.auth.signOut({ scope: 'local' }); },

  // Remember a tap. Ticks are counted together to keep messages small.
  record(a) {
    const last = this.log[this.log.length - 1];
    if (a.t !== 'tick') this.log.push(a);
    else { const k = a.inShop ? 1 : 0; if (Array.isArray(last) && last[1] === k) last[0]++; else this.log.push([1, k]); }
  },
  sync(path = 'sync', job) {
    const run = async () => {
      if (this.stage !== 'play' || (!job && !this.log.length)) return {};
      const body = { version: this.version, batch: Math.random().toString(36).slice(2) + Date.now().toString(36), log: this.log, digest: digest(store.s), job };
      this.log = [];
      for (let wait = 1500; ; wait = Math.min(wait * 1.6, 10000)) {
        try {
          const d = await this.post(path, body);
          if (this.stage !== 'play') return {};
          if (this.offline) this.set({ offline: false });
          this.lostAt = 0; this.version = d.version;
          if (d.moved) { this.log = []; store.set(d.state); note('Loaded your latest save', 'arrow-counter-clockwise'); }
          else if (d.state) { let s = d.state; for (const x of this.log) { if (Array.isArray(x)) for (let i = 0; i < x[0]; i++) s = step(s, { t: 'tick', dt: TICK, inShop: !!x[1] }); else s = step(s, x); } store.set(s); }
          return d;
        } catch (e) {
          if (e.code === 401) { await this.leave(); return {}; }
          if (e.code === 404) { this.set({ stage: 'new' }); return {}; }
          if (this.stage !== 'play') return {};
          if (!this.lostAt) this.lostAt = Date.now();
          this.set({ offline: true });
          await new Promise(r => setTimeout(r, wait)); // send the very same message again; the server counts it once
        }
      }
    };
    return (this.chain = this.chain.then(run, run));
  },
  // Stop the clock if the connection has been gone for five minutes.
  frozen() { return this.lostAt && Date.now() - this.lostAt > 300000; },
};
const LiveMarket = (() => {
  const WHY = { gone: 'Someone else got there first', changed: 'That offer just changed', own: 'That is your own stall', full: 'All 4 stalls are in use', stock: 'You do not have that many', price: 'That price is not allowed', coins: 'Not enough coins', locked: 'You cannot use that yet' };
  const go = async (path, job) => { const d = await net.sync('market/' + path, job); if (d.error) note(WHY[d.error] || 'That did not go through', 'storefront'); };
  return {
    live: true, start() {}, publish: j => go('publish', j), withdraw: id => go('withdraw', { id }), buy: (o, qty) => go('buy', { id: o.id, qty, price: o.price }),
    async browse() { return (await net.post('market/browse', { inds: store.s.shops.map(h => h.ind) })).offers; },
  };
})();
const market = net.on ? LiveMarket : SimMarket;
