/* City Market. The screens call these five functions and do not care which version is behind them.
   LiveMarket (net.js, real players) is used when the game is online; SimMarket is the solo version. */
const SimMarket = (() => {
  const BUYERS = ['Corner Kettle', 'Second Bloom', 'Glow Theory', 'Side B', 'Dev Prints', 'Noor Atelier', 'Leaf Letter', 'Skyline Media'];
  let get = null, act = null, offers = [], day = -1;
  const any = a => a[Math.floor(Math.random() * a.length)];
  const restock = s => {
    day = s.day; offers = [];
    s.shops.forEach(h => { for (let i = 0; i < 5; i++) offers.push({ id: h.ind + i + '-' + day, shop: any(BUYERS), player: false, ind: h.ind, item: i, left: 2 + Math.floor(Math.random() * 5), price: Math.round(TIERS[i].price * (0.72 + Math.random() * 0.2)) }); });
  };
  return {
    live: false,
    start(getState, doAct) { get = getState; act = doAct; },
    async publish({ item, qty, price }) { const s = get(), h = s.shops[s.cur]; act('list', { listing: { id: 'l' + Date.now().toString(36), sellerId: s.id, shopName: h.biz, ind: h.ind, item, qty, price } }); },
    async withdraw(id) { const l = get().listings.find(x => x.id === id); if (l) act('unlist', { id, returned: l.left }); },
    async browse() { const s = get(); if (day !== s.day || !s.shops.every(h => offers.some(o => o.ind === h.ind))) restock(s); return offers.filter(o => o.left > 0).map(o => ({ ...o })); },
    async buy(o, qty) { const before = get().coins; act('mbuy', { offer: o, qty }); if (get().coins < before) offers.find(x => x.id === o.id).left -= qty; },
    // Solo only: computer shoppers look at your listings as time passes.
    tick(secs) { const s = get(); for (const l of [...s.listings]) if (Math.random() < cityDemand(l, s.trend) * secs / 60 / 1.5) act('sold', { sale: { listingId: l.id, qty: Math.min(l.left, 1 + Math.floor(Math.random() * 2)), buyer: any(BUYERS) } }); },
  };
})();
