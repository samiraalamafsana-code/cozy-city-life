/* Game data and rules. No React in here: every change goes through step(state, action). */
const MARKET_FEE = 0.1; // the City Market keeps 10% of every sale
const INDUSTRIES = {
  cafe: { name: 'Cozy Café', icon: 'coffee', pitch: 'Warm mugs, good cake, regulars who stay all day.',
    names: ['The Butter Spoon', 'Slow Morning', 'Mug & Maple'],
    items: [['latte', 'Oat latte', 'coffee'], ['cookies', 'Choc cookies', 'cookie'], ['bowl', 'Brunch bowl', 'bowl-food'], ['cake', 'Berry cake', 'cake'], ['hightea', 'High tea set', 'tea-bag']] },
  boutique: { name: 'Fashion Boutique', icon: 'dress', pitch: 'Small-batch pieces people cross town for.',
    names: ['Velvet Lane', 'Thread & Honey', 'Sunday Closet'],
    items: [['socks', 'Cozy socks', 'sock'], ['tee', 'Graphic tee', 't-shirt'], ['tote', 'Everyday tote', 'tote-simple'], ['dress', 'Linen dress', 'dress'], ['heels', 'Party heels', 'high-heel']] },
  studio: { name: 'Interior Studio', icon: 'armchair', pitch: 'Turn plain rooms into places people love.',
    names: ['Nook & Co', 'Soft Corners', 'House of Calm'],
    items: [['mood', 'Moodboard', 'palette'], ['rug', 'Woven rug', 'rug'], ['lamp', 'Table lamp', 'lamp'], ['chair', 'Accent chair', 'armchair'], ['room', 'Room makeover', 'couch']] },
  agency: { name: 'Marketing Agency', icon: 'megaphone', pitch: 'Big ideas for small brands with big plans.',
    names: ['Loud & Lovely', 'Bright Side', 'Paper Plane'],
    items: [['post', 'Social post', 'chat-circle-dots'], ['logo', 'Logo pack', 'pen-nib'], ['shoot', 'Photo shoot', 'camera'], ['film', 'Video ad', 'film-slate'], ['launch', 'Brand launch', 'rocket-launch']] },
};
// One craft makes two items. cost = materials, secs = craft time, lvl = shop level that unlocks it.
const TIERS = [
  { cost: 14, price: 22, en: 5, secs: 3, lvl: 1 },
  { cost: 24, price: 34, en: 7, secs: 5, lvl: 1 },
  { cost: 40, price: 56, en: 9, secs: 7, lvl: 2 },
  { cost: 58, price: 78, en: 12, secs: 9, lvl: 3 },
  { cost: 84, price: 112, en: 16, secs: 12, lvl: 5 },
];
const UPGRADES = {
  light: { name: 'Lighting', icon: 'lamp-pendant', perk: '+5% on every sale', cost: [140, 520, 1800] },
  bench: { name: 'Workbench', icon: 'wrench', perk: 'Craft faster, +1 craft slot', cost: [170, 620, 2000] },
  front: { name: 'Shopfront', icon: 'storefront', perk: 'Customers arrive sooner', cost: [160, 560, 1900] },
  seats: { name: 'Seating', icon: 'armchair', perk: 'Customers wait longer', cost: [120, 440, 1500] },
};
const MARKET = {
  food: { name: 'Snacks', items: [
    { id: 'chai', name: 'Masala chai', icon: 'coffee', cost: 18, energy: 15, by: 'Rafi', shop: 'Corner Kettle' },
    { id: 'fruit', name: 'Fruit box', icon: 'orange', cost: 28, energy: 25, by: 'June', shop: 'Peel Good' },
    { id: 'ramen', name: 'Ramen bowl', icon: 'bowl-steam', cost: 42, energy: 40, by: 'Kenji', shop: 'Noodle Nook' },
    { id: 'smoothie', name: 'Power smoothie', icon: 'pint-glass', cost: 58, energy: 60, by: 'Ama', shop: 'Blend Bar' }] },
  outfit: { name: 'Outfits', items: [
    { id: 'denim', name: 'Denim jacket', icon: 'hoodie', cost: 180, tips: 5, by: 'Lola', shop: 'Second Bloom' },
    { id: 'blazer', name: 'Linen blazer', icon: 'coat-hanger', cost: 340, tips: 10, by: 'Mateo', shop: 'Tailor Made' },
    { id: 'silk', name: 'Silk wrap', icon: 'flower-lotus', cost: 850, tips: 15, by: 'Noor', shop: 'Noor Atelier' },
    { id: 'coat', name: 'Runway coat', icon: 'sparkle', cost: 2400, tips: 25, by: 'Ines', shop: 'Maison Ines' }] },
  decor: { name: 'Decor', items: [
    { id: 'fern', name: 'Big leafy plant', icon: 'plant', cost: 120, sale: 3, by: 'Theo', shop: 'Leaf Letter' },
    { id: 'neon', name: 'Neon heart', icon: 'heart', cost: 260, sale: 5, by: 'Kiki', shop: 'Glow Theory' },
    { id: 'vinyl', name: 'Record player', icon: 'vinyl-record', cost: 420, sale: 7, by: 'Otis', shop: 'Side B' },
    { id: 'cat', name: 'Shop cat', icon: 'cat', cost: 680, sale: 10, by: 'Mina', shop: 'Paws & Pals' }] },
  ad: { name: 'Ads', items: [
    { id: 'flyer', name: 'Flyer drop', icon: 'newspaper-clipping', cost: 60, rate: 1.5, secs: 60, fans: 10, by: 'Dev', shop: 'Dev Prints' },
    { id: 'story', name: 'Story shoutout', icon: 'megaphone', cost: 140, rate: 2, secs: 75, fans: 45, by: 'Zuri', shop: 'Zuri Daily' },
    { id: 'board', name: 'City billboard', icon: 'broadcast', cost: 320, rate: 2.6, secs: 120, fans: 120, by: 'Hugo', shop: 'Skyline Media' }] },
};
const HOMES = [
  { name: 'Starter studio', cost: 0, max: 100, note: 'Small, sunny, yours.' },
  { name: 'Corner one-bed', cost: 800, max: 115, note: 'A real bedroom and a bigger window.' },
  { name: 'Garden loft', cost: 3200, max: 130, note: 'High ceilings and room to breathe.' },
  { name: 'Skyline penthouse', cost: 12000, max: 150, note: 'The whole city, right there.' },
];
const LIFE = [
  { id: 'lamp', name: 'Reading lamp', icon: 'lamp', cost: 90 },
  { id: 'monstera', name: 'Potted monstera', icon: 'plant', cost: 140 },
  { id: 'books', name: 'Bookshelf', icon: 'book-open-text', cost: 260 },
  { id: 'chair', name: 'Hug chair', icon: 'armchair', cost: 420 },
  { id: 'guitar', name: 'Acoustic guitar', icon: 'guitar', cost: 640 },
  { id: 'scope', name: 'Telescope', icon: 'binoculars', cost: 980 },
];
// Goals read the whole save, across every branch.
// Picture file names come from the item names, e.g. slot('item', 'Linen dress') is item-linen-dress.
const slot = (kind, name) => kind + '-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const SLOT_OF = { food: 'snack', outfit: 'outfit', decor: 'decor', ad: 'ad' };
const ups = s => s.shops.reduce((n, h) => n + Object.values(h.ups).reduce((a, b) => a + b, 0), 0);
const topLevel = s => Math.max(...s.shops.map(h => h.level));
const decorCount = s => s.shops.reduce((n, h) => n + h.decor.length, 0);
const EMPIRE = [['Open a second branch', s => s.shops.length - 1, 1, 1500], ['Make 4,000 profit in one day', s => Math.max(0, s.best), 4000, 5000]];
const AIMS = {
  culinary: { name: 'Culinary Mogul', icon: 'chef-hat', perk: 'Tips are 20% bigger', line: 'Feed a city, one happy customer at a time.', goals: [
    ['Serve 12 customers', s => s.served, 12, 80], ['Earn 1,000 coins', s => s.earned, 1000, 120], ['Craft 80 items', s => s.crafted, 80, 200], ['Reach shop level 5', topLevel, 5, 350], ['Serve 150 customers', s => s.served, 150, 1000]] },
  fashion: { name: 'Fashion Icon', icon: 'sparkle', perk: 'Outfits earn double tips', line: 'Be the look everyone screenshots.', goals: [
    ['Own your first outfit', s => s.owned.outfit.length, 1, 80], ['Reach 200 followers', s => s.fans, 200, 120], ['Own 3 outfits', s => s.owned.outfit.length, 3, 300], ['Earn 4,000 coins', s => s.earned, 4000, 350], ['Own every outfit', s => s.owned.outfit.length, 4, 1000]] },
  design: { name: 'Design Tycoon', icon: 'palette', perk: '15% off decor and shop upgrades', line: 'Leave every room better than you found it.', goals: [
    ['Buy 2 shop upgrades', ups, 2, 80], ['Place 2 decor pieces', decorCount, 2, 150], ['Move to the one-bed', s => s.home, 1, 200], ['Max out every upgrade', ups, 12, 600], ['Live in the penthouse', s => s.home, 3, 1000]] },
  media: { name: 'Media Mogul', icon: 'broadcast', perk: 'Gain followers 50% faster', line: 'If the city is talking, it is about you.', goals: [
    ['Post 1 update on CityBuzz', s => s.posted, 1, 80], ['Reach 250 followers', s => s.fans, 250, 120], ['Run 3 ad boosts', s => s.adsRun, 3, 200], ['Reach 1,000 followers', s => s.fans, 1000, 400], ['Reach 2,500 followers', s => s.fans, 2500, 1000]] },
};
for (const a of Object.values(AIMS)) a.goals.push(...EMPIRE);

const UPDATES = [
  { id: 'peek', label: 'Behind the scenes', text: b => `A little peek behind the counter at ${b} today. It is messier than it looks!`, fans: 18 },
  { id: 'thanks', label: 'Thank you note', text: () => 'To everyone who stopped by this week: you make this job feel like a hobby.', fans: 24 },
  { id: 'tease', label: 'Tease something new', text: () => 'Something new is on the workbench. No, I will not say what. Yes, you will like it.', fans: 32 },
];
const FOLK = ['Maya', 'Tobi', 'Priya', 'Leo', 'Hana', 'Sam', 'Aisha', 'Finn', 'Rosa', 'Imran', 'Ellie', 'Kofi'];
/* The dice live inside the save (s.rng). Same save + same taps = same result, on a phone or on the
   server. That is what lets the server check every coin. Never use Math.random() in these rules. */
let R = 1;
const rnd = () => { R = (R + 0x6D2B79F5) | 0; let x = Math.imul(R ^ (R >>> 15), 1 | R); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
const pick = a => a[Math.floor(rnd() * a.length)];
const say = {
  sale: [(b, i) => `Just picked up the ${i} from ${b}. I am not sharing.`, (b, i) => `The ${i} at ${b} fixed my whole Tuesday, and it is not even Tuesday.`, (b, i) => `${b} remembered my name AND my order. ${i} forever.`, (b, i) => `Went in for a look, came out with the ${i}. Typical.`],
  city: [() => 'The light on Maple Street this evening. That is the post.', () => 'Overheard at the tram stop: "I do not have hobbies, I have small businesses."', () => 'Whoever is playing saxophone on 5th, please never stop.', () => 'Farmers market is back this weekend. Bring a bigger bag than you think.'],
  missed: [b => `Had to dash before my turn at ${b}. Trying again tomorrow!`, b => `${b} is that busy now? Good for them. Sad for me.`],
};


/* ---------- Strategy: prices, rent, staff, prestige, trends ---------- */
const DAY_SECS = 180;            // one trading day, 9 am to 9 pm
const BRANCH = { prestige: 400, cost: 4000 };
const HIRE = 250;
const STAFF = [
  { title: 'Trainee', every: 10, wage: 60, perk: 'Serves one customer every 10 seconds' },
  { title: 'Shop pro', every: 7, wage: 120, cost: 450, perk: 'Serves one customer every 7 seconds' },
  { title: 'Manager', every: 5, wage: 210, cost: 1200, perk: 'Every 5 seconds, and restocks empty items' },
];
const CREW = ['Nadia', 'Ben', 'Yuki', 'Omar', 'Clara', 'Jules'];
const RANKS = [[0, 'New on the block'], [75, 'Local favourite'], [200, 'Street star'], [400, 'District name'], [1000, 'City icon'], [2500, 'Living legend']];
const rank = p => RANKS.filter(r => p >= r[0]).pop()[1];
// p is the player's price as a percent of the usual price.
const zone = p => p < 90 ? 'Budget' : p <= 115 ? 'Balanced' : 'Luxury';
const TRENDS = [
  { id: 'cafe', ind: 'cafe', name: 'Coffee craze', text: 'Café earnings +35%', icon: 'coffee' },
  { id: 'boutique', ind: 'boutique', name: 'Street style week', text: 'Boutique earnings +35%', icon: 'dress' },
  { id: 'studio', ind: 'studio', name: 'Home glow-up fever', text: 'Studio earnings +35%', icon: 'armchair' },
  { id: 'agency', ind: 'agency', name: 'Launch season', text: 'Agency earnings +35%', icon: 'rocket-launch' },
  { id: 'bargain', name: 'Bargain hunters', text: 'Budget demand +60%', icon: 'tag' },
  { id: 'lux', name: 'Payday splurge', text: 'Luxury demand +60%', icon: 'crown-simple' },
  { id: 'rain', name: 'Rainy day', text: 'Quieter, but double tips', icon: 'house-line' },
  { id: 'trade', name: 'Trade fair', text: 'Market sells 2x faster', icon: 'buildings' },
];
const trendOf = s => TRENDS.find(t => t.id === s.trend);
const drawTrend = s => { const mine = s.shops.map(h => h.ind); return rnd() < 0.45 ? pick(mine) : pick(TRENDS.filter(t => t.id !== s.trend)).id; };

const newDay = coins => ({ open: coins, sales: 0, tips: 0, market: 0, rewards: 0, materials: 0, rent: 0, wages: 0, snacks: 0, ads: 0, invest: 0, served: 0, missed: 0, fans: 0 });
const newShop = (ind, biz) => ({
  ind, biz, level: 1, xp: 0, stock: [2, 0, 0, 0, 0], crafts: [], queue: [], nextIn: 1, pop: [],
  ups: { light: 0, bench: 0, front: 0, seats: 0 }, decor: [], price: [100, 100, 100, 100, 100], staff: null, sold: 0,
});
const FOOD = () => ({ chai: 3, fruit: 3, ramen: 2, smoothie: 2 });
const newGame = p => ({
  v: 3, id: p.id || 'p' + Math.random().toString(36).slice(2, 10), rng: p.rng || Math.floor(Math.random() * 2 ** 31), awake: 0, name: p.name, look: p.look, aim: p.aim,
  shops: [newShop(p.ind, p.biz)], cur: 0,
  coins: 500, energy: 100, fans: 40, prestige: 0, day: 1, clock: 0, uid: 1,
  owned: { outfit: [], life: [] }, wear: null, home: 0,
  boost: null, food: FOOD(), rates: {}, deal: 'fruit', trend: p.ind, nextTrend: 'bargain',
  served: 0, earned: 0, crafted: 0, posted: 0, adsRun: 0, missed: 0, vips: 0,
  claimed: 0, legacy: 0, postedDay: 0, owed: 0, best: 0, streak: 0, today: newDay(500),
  listings: [],
  feed: [
    { id: 'a', who: 'City Hall', k: 'city', day: 1, text: `Welcome to the neighbourhood, ${p.biz}! Doors open today.`, likes: 31 },
    { id: 'b', who: 'Otis', shop: 'Side B', k: 'rival', day: 1, text: 'New shop on the block? I will be round with a welcome record.', likes: 12 },
  ],
  unread: 2, toast: null, modal: null,
});
// Saves from the first version keep everything they had.
const migrate = o => {
  if (!o || !o.name) return null;
  if (o.v === 3) return o;
  if (o.v === 2) return { ...o, v: 3, awake: 60, rng: Math.floor(Math.random() * 2 ** 31) };
  if (o.v !== 1) return null;
  const s = newGame({ name: o.name, look: o.look, aim: o.aim, ind: o.ind, biz: o.biz });
  for (const k of ['coins', 'energy', 'fans', 'day', 'wear', 'home', 'food', 'rates', 'deal', 'served', 'earned', 'crafted', 'posted', 'adsRun', 'missed', 'claimed', 'postedDay', 'feed', 'unread']) if (o[k] !== undefined) s[k] = o[k];
  s.uid = (o.uid || 1) + 1; s.owned = { outfit: o.owned.outfit, life: o.owned.life };
  Object.assign(s.shops[0], { level: o.level, xp: o.xp, stock: o.stock, ups: o.ups, decor: o.owned.decor });
  s.prestige = Math.min(300, o.served + o.level * 10); s.today = newDay(o.coins);
  return s;
};

/* One branch merged with the shared save: what the screens and the sums below work from. */
const view = (s, n = s.cur) => ({ ...s, ...s.shops[n], shop: n, owned: { ...s.owned, decor: s.shops[n].decor } });
const maxEnergy = s => HOMES[s.home].max;
const wakeEnergy = s => Math.min(maxEnergy(s), Math.max(s.energy, 0) + 65 + s.owned.life.length * 5);
const xpNeed = l => Math.round(60 * Math.pow(l, 1.7));
const slots = v => 2 + v.ups.bench;
const craftSecs = (v, i) => TIERS[i].secs * (1 - 0.15 * v.ups.bench);
// Every shop level is worth +2%, which is what pays for its higher rent.
const saleBonus = v => (v.level - 1) * 2 + v.ups.light * 5 + MARKET.decor.items.filter(d => v.decor.includes(d.id)).reduce((a, d) => a + d.sale, 0);
const trendPay = v => trendOf(v).ind === v.ind ? 1.35 : 1;
const usualPrice = (v, i) => TIERS[i].price * (1 + saleBonus(v) / 100);
const salePrice = (v, i) => Math.round(usualPrice(v, i) * v.price[i] / 100 * trendPay(v));
// How many customers want an item at your price: 1 is normal, 1.6 is a rush, 0.5 is a trickle.
const demand = (v, i) => Math.round(Math.pow(v.price[i] / 100, -1.35) * 1000) / 1000 * (v.trend === 'bargain' && zone(v.price[i]) === 'Budget' || v.trend === 'lux' && zone(v.price[i]) === 'Luxury' ? 1.6 : 1);
const known = v => TIERS.map((_, i) => i).filter(i => TIERS[i].lvl <= v.level);
const traffic = v => { const k = known(v); return k.reduce((a, i) => a + demand(v, i), 0) / k.length; };
const tipRate = v => {
  const o = MARKET.outfit.items.find(x => x.id === v.wear);
  return (10 + (o ? o.tips * (v.aim === 'fashion' ? 2 : 1) : 0)) * (v.aim === 'culinary' ? 1.2 : 1) * (v.trend === 'rain' ? 2 : 1);
};
const rentOf = (h, n) => (n ? 100 : 40) + 75 * (h.level - 1);
const rentDue = s => s.shops.reduce((a, h, n) => a + rentOf(h, n), 0) + s.owed;
const wagesDue = s => s.shops.reduce((a, h) => a + (h.staff && (h.staff.on || h.staff.worked) ? STAFF[h.staff.lvl].wage : 0), 0);
const profitOf = d => d.sales + d.tips + d.market - d.materials - d.rent - d.wages - d.snacks - d.ads;
const upCost = (v, k) => { const c = UPGRADES[k].cost[v.ups[k]]; return c && Math.round(c * (v.aim === 'design' ? 0.85 : 1)); };
const marketPrice = (s, it) => Math.round(it.cost * (s.rates[it.id] || 1) * (s.deal === it.id ? 0.7 : 1) * (it.sale && s.aim === 'design' ? 0.85 : 1));
// After the last goal the game keeps setting a new one: beat your best day by 20%.
// Why a player can't use an offer (null when they can). Real players trade after 20 customers, which stops throwaway accounts.
const buyBlock = (s, o) => {
  const h = s.shops.find(x => x.ind === o.ind);
  return !h ? `Needs a ${INDUSTRIES[o.ind].name.toLowerCase()}` : TIERS[o.item].lvl > h.level ? `Unlocks at shop level ${TIERS[o.item].lvl}` : o.player && s.served < 20 ? `Serve ${20 - s.served} more customers first` : null;
};
const priceRange = i => [Math.ceil(TIERS[i].price * 0.5), Math.floor(TIERS[i].price * 2)];
// How keen city shoppers are, in units per minute.
const cityDemand = (l, trend) => { const r = l.price / TIERS[l.item].price; return r > 1.8 ? 0 : Math.min(9, 3 * Math.pow(r, -2.4)) * (trend === 'trade' ? 2 : 1) * (trend === l.ind ? 1.5 : 1); };
const goalNow = s => AIMS[s.aim].goals[s.claimed] || [`Make ${s.legacy.toLocaleString('en-US')} profit in one day`, x => Math.max(0, x.best), s.legacy, 1000];
const aimProgress = s => { const g = AIMS[s.aim].goals; return g.reduce((a, x, i) => a + (i < s.claimed ? 1 : Math.min(1, x[1](s) / x[2])), 0) / g.length; };
const clockText = c => { const m = Math.floor((9 * 60 + c * 720) / 15) * 15, h = Math.floor(m / 60); return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };

const TICK = 0.25; // every tick is exactly this many seconds
const step = (prev, a) => { R = prev.rng; const n = rules(prev, a); if (n !== prev) n.rng = R; return n; };

/* What a phone may ask for. Anything else, or anything malformed, becomes null and is ignored. */
const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const cleanName = x => String(x || '').replace(/[^\p{L}\p{N} .,'&!+-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 20);
const clean = a => {
  if (!a || typeof a !== 'object') return null;
  const i = Number.isInteger(a.i) && a.i >= 0 && a.i < 5;
  switch (a.t) {
    case 'tick': return { t: 'tick', dt: TICK, inShop: !!a.inShop };
    case 'craft': return i ? { t: a.t, i: a.i } : null;
    case 'serve': return Number.isInteger(a.id) ? { t: a.t, id: a.id } : null;
    case 'price': return (i || a.i === 'all') && Number.isInteger(a.pct) ? { t: a.t, i: a.i, pct: a.pct } : null;
    case 'upgrade': return has(UPGRADES, a.k) ? { t: a.t, k: a.k } : null;
    case 'visit': return a.n === 0 || a.n === 1 ? { t: a.t, n: a.n } : null;
    case 'branch': return has(INDUSTRIES, a.ind) && cleanName(a.biz) ? { t: a.t, ind: a.ind, biz: cleanName(a.biz) } : null;
    case 'buy': return has(MARKET, a.cat) && MARKET[a.cat].items.some(x => x.id === a.id) ? { t: a.t, cat: a.cat, id: a.id } : null;
    case 'wear': return MARKET.outfit.items.some(x => x.id === a.id) ? { t: a.t, id: a.id } : null;
    case 'life': return LIFE.some(x => x.id === a.id) ? { t: a.t, id: a.id } : null;
    case 'post': return UPDATES.some(x => x.id === a.id) ? { t: a.t, id: a.id } : null;
    case 'like': return typeof a.id === 'string' ? { t: a.t, id: a.id } : null;
    case 'hire': case 'train': case 'shift': case 'branchform': case 'home': case 'read': case 'claim': case 'energy': case 'sleep': case 'close': return { t: a.t };
    default: return null;
  }
};
// A short fingerprint of a save. If phone and server agree on this, they agree on the game.
const digest = s => [s.rng, s.uid, s.coins, s.energy, s.day, Math.round(s.clock * 1e6), s.prestige, s.shops.map(h => h.stock.join('.')).join('/')].join('|');

function rules(prev, a) {
  if (a.t === 'tick' && prev.modal) return prev;
  const s = JSON.parse(JSON.stringify(prev)), h = s.shops[s.cur];
  const toast = (text, icon) => { s.toast = { id: s.uid++, text, icon, left: 2.6 }; };
  const post = p => { s.feed.unshift({ id: 'p' + s.uid++, day: s.day, likes: 3 + Math.floor(rnd() * 20 + s.fans / 12), ...p }); s.feed.length = Math.min(s.feed.length, 40); if (p.k !== 'me') s.unread++; };
  const fans = n => { const g = Math.round(n * (s.aim === 'media' ? 1.5 : 1)); s.fans += g; s.today.fans += g; return g; };
  const fame = n => { s.prestige = Math.max(0, s.prestige + n); };
  // Every coin in or out goes through these two, so the daily books always add up.
  const pay = (c, book) => { if (s.coins < c) { toast(`You need ${c - s.coins} more coins`, 'coins'); return false; } s.coins -= c; s.today[book] += c; return true; };
  const gain = (c, book) => { s.coins += c; s.today[book] += c; };

  const arrive = (o, n) => {
    const v = view(s, n), k = known(v), have = k.filter(i => o.stock[i] > 0);
    const vip = s.served >= 5 && !o.queue.some(q => q.vip) && rnd() < 0.06;
    let pool = s.served === 0 ? [0] : vip ? k.filter(i => o.stock[i] || craftSecs(v, i) < 6) : have.length && rnd() < 0.4 ? have : k;
    let roll = rnd() * pool.reduce((x, i) => x + demand(v, i), 0), item = pool[pool.length - 1];
    for (const i of pool) { roll -= demand(v, i); if (roll <= 0) { item = i; break; } }
    const wait = (vip ? 22 : 26) + o.ups.seats * (vip ? 4 : 8), who = pick(FOLK.filter(f => !o.queue.some(q => q.who === f)));
    o.queue.push({ id: s.uid++, who, vip, item, left: wait, wait, top: Math.floor(rnd() * 6), look: pick([0, 1, 2, 3, 4, 5].filter(l => !o.queue.some(q => q.look === l))), seat: [0, 1, 2].find(x => !o.queue.some(q => q.seat === x)) });
    if (vip && n === s.cur) toast(`VIP ${who} is here. Be quick for 3x pay`, 'crown-simple');
  };
  const serve = (o, n, q, byStaff) => {
    const v = view(s, n), it = INDUSTRIES[o.ind].items[q.item], quick = q.left / q.wait > 0.4, vip = q.vip && quick && !byStaff;
    o.stock[q.item]--; o.queue = o.queue.filter(x => x.id !== q.id);
    const base = salePrice(v, q.item) * (vip ? 3 : 1), tip = quick && !byStaff && !vip ? Math.max(1, Math.round(base * tipRate(v) / 100)) : 0;
    gain(base, 'sales'); gain(tip, 'tips'); o.sold += base + tip;
    s.earned += base + tip; s.served++; s.today.served++; o.xp += 6 + q.item * 5;
    const z = zone(o.price[q.item]); fans(2 + q.item + (z === 'Budget' ? 2 : 0));
    fame(vip ? 8 : byStaff ? 0 : quick ? (z === 'Luxury' ? 2 : 1) : 0);
    o.pop.push({ id: s.uid++, seat: q.seat, n: base + tip, tip, vip, left: 1.1 });
    if (vip) { s.vips++; post({ who: q.who, k: 'cust', item: 'crown-simple', text: `I do not hand out praise easily. ${o.biz} earned it today.` }); }
    else if (s.served === 1 || s.served % 6 === 0) post({ who: q.who, k: 'cust', item: it[2], pic: slot('item', it[1]), text: pick(say.sale)(o.biz, it[1].toLowerCase()) });
    if (s.served % 50 === 0) post({ who: 'City Hall', k: 'city', text: `${o.biz} just served customer number ${s.served}. The whole street is proud.` });
    if (o.xp >= xpNeed(o.level)) {
      o.xp -= xpNeed(o.level); o.level++; fame(10);
      const i = TIERS.findIndex(t => t.lvl === o.level), gift = 30 + o.level * 20;
      gain(gift, 'rewards');
      if (byStaff) toast(`${o.biz} reached level ${o.level}`, 'star'); else s.modal = { k: 'level', item: i < 0 ? null : i, gift, rent: rentOf(o, n) };
      post({ who: pick(FOLK), k: 'cust', text: `${o.biz} is level ${o.level} now. I was a fan before it was cool.` });
    }
  };

  if (a.t === 'tick') {
    s.awake += a.dt;
    const dt = a.dt, on = s.shops.map((o, n) => (a.inShop && n === s.cur) || !!(o.staff && o.staff.on));
    if (on.some(Boolean) && s.clock < 1) {
      s.clock = Math.min(1, s.clock + dt / DAY_SECS);
      if (s.clock === 1) toast('Closing time', 'moon-stars');
    }
    if (s.boost && s.clock < 1 && on.some(Boolean) && (s.boost.left -= dt) <= 0) { s.boost = null; toast('Your ad boost has finished', 'megaphone'); }
    if (s.toast && (s.toast.left -= dt) <= 0) s.toast = null;
    s.shops.forEach((o, n) => {
      o.pop = o.pop.map(p => ({ ...p, left: p.left - dt })).filter(p => p.left > 0);
      o.crafts.forEach(c => { c.left -= dt; });
      o.crafts.filter(c => c.left <= 0).forEach(c => { o.stock[c.i] += 2; s.crafted += 2; });
      o.crafts = o.crafts.filter(c => c.left > 0);
      if (!on[n]) return; // an unstaffed shop waits for you
      const here = a.inShop && n === s.cur;
      o.queue.forEach(q => { q.left -= dt; });
      const gone = o.queue.filter(q => q.left <= 0);
      if (gone.length) {
        o.queue = o.queue.filter(q => q.left > 0); s.missed += gone.length; s.today.missed += gone.length;
        if (here) fame(-gone.length);
        if (rnd() < 0.2) post({ who: gone[0].who, k: 'cust', text: pick(say.missed)(o.biz) });
      }
      const w = o.staff;
      if (w && w.on) {
        w.worked = true; w.cool -= dt;
        if (w.cool <= 0) {
          const q = o.queue.filter(x => o.stock[x.item] && !(x.vip && here)).sort((x, y) => x.left - y.left)[0];
          if (q) { serve(o, n, q, true); w.cool = STAFF[w.lvl].every; }
          else if (w.lvl === 2 && o.crafts.length < slots(o)) {
            const need = i => !o.stock[i] && !o.crafts.some(c => c.i === i), i = [...o.queue.map(x => x.item), ...known(o)].find(need);
            if (i !== undefined && s.coins >= TIERS[i].cost) { pay(TIERS[i].cost, 'materials'); const secs = craftSecs(o, i) * 1.6; o.crafts.push({ id: s.uid++, i, left: secs, total: secs }); w.cool = STAFF[2].every; }
          }
        }
      }
      if (s.clock < 1 && (o.nextIn -= dt) <= 0 && o.queue.length < 3) {
        arrive(o, n);
        const rate = (1 + o.ups.front * 0.13 + Math.min(s.fans / 8000, 0.35)) * (s.boost ? s.boost.rate : 1) * traffic(view(s, n)) * (s.trend === 'rain' ? 0.75 : 1) * (here ? 1 : 0.6);
        o.nextIn = 8 * (0.7 + rnd() * 0.6) / rate;
      }
    });
  }
  if (a.t === 'craft') {
    const T = TIERS[a.i];
    if (T.lvl > h.level) toast(`Unlocks at shop level ${T.lvl}`, 'lock-simple');
    else if (h.crafts.length >= slots(h)) toast('Your hands are full. Wait for a craft to finish', 'hourglass-medium');
    else if (s.energy < T.en) s.modal = { k: 'energy' };
    else if (pay(T.cost, 'materials')) { s.energy -= T.en; const secs = craftSecs(h, a.i); h.crafts.push({ id: s.uid++, i: a.i, left: secs, total: secs }); }
  }
  if (a.t === 'serve') {
    const q = h.queue.find(x => x.id === a.id);
    if (!q) return prev;
    const it = INDUSTRIES[h.ind].items[q.item];
    if (h.stock[q.item]) serve(h, s.cur, q, false);
    else toast(h.crafts.some(c => c.i === q.item) ? `${it[1]} is nearly ready` : `Make ${it[1]} first`, it[2]);
  }
  if (a.t === 'price') { const p = Math.max(70, Math.min(170, a.pct)); if (a.i === 'all') h.price = h.price.map(() => p); else h.price[a.i] = p; }
  if (a.t === 'upgrade') {
    const c = upCost(view(s), a.k), U = UPGRADES[a.k];
    if (c && pay(c, 'invest')) { h.ups[a.k]++; fame(6); const f = fans(12); toast(`${U.name} upgraded, +${f} followers`, U.icon); post({ who: pick(FOLK), k: 'cust', item: U.icon, text: `Did ${h.biz} get new ${{ light: 'lights', bench: 'gear', front: 'windows', seats: 'chairs' }[a.k]}? It looks SO good in there.` }); }
  }
  if (a.t === 'hire' && !h.staff && pay(HIRE, 'invest')) {
    const name = pick(CREW.filter(c => !s.shops.some(o => o.staff && o.staff.name === c)));
    h.staff = { name, look: pick([0, 1, 2, 3, 4, 5].filter(l => l !== s.look)), lvl: 0, on: true, cool: 4, worked: false };
    toast(`${name} joins the team`, 'users'); post({ who: name, k: 'cust', item: 'users', text: `First day at ${h.biz}! Say hi if you stop by.` });
  }
  if (a.t === 'train' && h.staff && h.staff.lvl < 2 && pay(STAFF[h.staff.lvl + 1].cost, 'invest')) { h.staff.lvl++; toast(`${h.staff.name} is now a ${STAFF[h.staff.lvl].title.toLowerCase()}`, 'star'); }
  if (a.t === 'shift' && h.staff) h.staff.on = !h.staff.on;
  if (a.t === 'branchform') s.modal = { k: 'branch' };
  if (a.t === 'branch' && s.shops.length < 2 && s.prestige >= BRANCH.prestige && INDUSTRIES[a.ind] && a.biz && pay(BRANCH.cost, 'invest')) {
    s.shops.push(newShop(a.ind, a.biz)); s.cur = 1; s.modal = null; fans(80); toast('Your second branch is open', 'buildings');
    post({ who: 'City Hall', k: 'city', item: 'buildings', text: `${s.name} just opened ${a.biz}. Two shops, one very busy owner.` });
  }
  if (a.t === 'visit' && s.shops[a.n]) s.cur = a.n;
  if (a.t === 'buy') {
    const it = MARKET[a.cat].items.find(x => x.id === a.id), book = { food: 'snacks', ad: 'ads' }[a.cat] || 'invest';
    if (a.cat === 'food' && s.energy >= maxEnergy(s)) toast('You are already full of energy', 'lightning');
    else if (a.cat === 'food' && !s.food[it.id]) toast('Sold out until tomorrow', 'tag');
    else if (a.cat === 'ad' && s.boost) toast('One ad at a time. Yours is still running', 'megaphone');
    else if (a.cat === 'ad' && s.clock >= 1) toast('The shop is closed. Run it tomorrow', 'moon-stars');
    else if (a.cat === 'outfit' && s.owned.outfit.includes(it.id) || a.cat === 'decor' && h.decor.includes(it.id)) return prev;
    else if (pay(marketPrice(s, it), book)) {
      if (a.cat === 'food') { const e = s.energy; s.energy = Math.min(maxEnergy(s), e + it.energy); s.food[it.id]--; toast(`Delicious. +${s.energy - e} energy`, 'lightning'); }
      if (a.cat === 'outfit') { s.owned.outfit.push(it.id); s.wear = it.id; fame(8); const f = fans(20); toast(`You look great. +${f} followers`, it.icon); post({ who: it.by, shop: it.shop, k: 'rival', item: it.icon, pic: slot(SLOT_OF[a.cat], it.name), text: `Spotted: the owner of ${h.biz} in my ${it.name.toLowerCase()}. Obsessed.` }); }
      if (a.cat === 'decor') { h.decor.push(it.id); fame(6); const f = fans(15); toast(`Placed in ${h.biz}. +${f} followers`, it.icon); post({ who: pick(FOLK), k: 'cust', item: it.icon, pic: slot(SLOT_OF[a.cat], it.name), text: it.id === 'cat' ? `${h.biz} HAS A CAT. I repeat, there is a cat.` : `The new ${it.name.toLowerCase()} at ${h.biz} is worth the visit on its own.` }); }
      if (a.cat === 'ad') { s.boost = { name: it.name, left: it.secs, total: it.secs, rate: it.rate }; s.adsRun++; s.shops.forEach(o => { o.nextIn = 0.5; }); const f = fans(it.fans); toast(`${it.name} is live. +${f} followers`, it.icon); post({ who: it.by, shop: it.shop, k: 'rival', item: it.icon, pic: slot(SLOT_OF[a.cat], it.name), text: `If you have not been to ${h.biz} yet, what are you doing with your life?` }); }
    }
  }
  /* Marketplace. The game only moves stock and coins; who buys is decided by the service in market.js. */
  if (a.t === 'list') {
    const l = a.listing;
    if (s.listings.length >= 4 || !(l.qty > 0) || !(l.price > 0) || h.stock[l.item] < l.qty || s.listings.some(x => x.id === l.id)) return prev;
    h.stock[l.item] -= l.qty; s.listings.push({ ...l, shop: s.cur, left: l.qty, got: 0, day: s.day }); toast('Listed on the City Market', 'storefront');
  }
  if (a.t === 'sold') {
    const l = s.listings.find(x => x.id === a.sale.listingId);
    if (!l) return prev;
    const qty = Math.min(a.sale.qty, l.left), net = Math.round(qty * l.price * (1 - MARKET_FEE));
    if (!qty) return prev;
    l.left -= qty; l.got += net; l.buyer = a.sale.buyer; gain(net, 'market'); s.earned += net;
    const name = INDUSTRIES[l.ind].items[l.item][1];
    if (!l.left) { s.listings = s.listings.filter(x => x.id !== l.id); fame(3); fans(5); if (!s.modal) toast(`${name} sold out, +${l.got} coins in total`, 'storefront'); post({ who: a.sale.buyer, k: 'rival', item: INDUSTRIES[l.ind].items[l.item][2], pic: slot('item', name), text: `Stocked up on ${name.toLowerCase()} from ${l.shopName}. My customers will be thrilled.` }); }
    else if (!s.modal) toast(`${a.sale.buyer} bought ${qty} x ${name}`, 'storefront');
  }
  if (a.t === 'unlist') {
    const l = s.listings.find(x => x.id === a.id);
    if (!l) return prev;
    s.shops[l.shop].stock[l.item] += Math.min(l.left, a.returned); s.listings = s.listings.filter(x => x.id !== a.id); toast('Back in your stockroom', 'storefront');
  }
  // Buying stock from another shop. Live games reach this only through the server.
  if (a.t === 'mbuy') {
    const o = a.offer, n = s.shops.findIndex(x => x.ind === o.ind), why = buyBlock(s, o);
    if (why) toast(why, 'storefront');
    else if (o.price > 0 && a.qty > 0 && pay(o.price * a.qty, 'materials')) { s.shops[n].stock[o.item] += a.qty; toast(`${a.qty} x ${INDUSTRIES[o.ind].items[o.item][1]} now in stock`, 'storefront'); }
  }
  if (a.t === 'wear' && s.owned.outfit.includes(a.id)) s.wear = s.wear === a.id ? null : a.id;
  if (a.t === 'home' && s.home < 3) {
    const H = HOMES[s.home + 1];
    if (pay(H.cost, 'invest')) { s.home++; fame(12); fans(30); toast(`Welcome home. Max energy is now ${H.max}`, 'house-line'); post({ who: s.name, k: 'me', item: 'house-line', text: `New keys! Moving into a ${H.name.toLowerCase()}. ${h.biz} paid for every brick.` }); }
  }
  if (a.t === 'life' && !s.owned.life.includes(a.id)) {
    const it = LIFE.find(x => x.id === a.id);
    if (pay(it.cost, 'invest')) { s.owned.life.push(it.id); toast('You will wake up with +5 energy', it.icon); post({ who: s.name, k: 'me', item: it.icon, pic: slot('life', it.name), text: `Treated myself to a ${it.name.toLowerCase()}. No regrets.` }); }
  }
  if (a.t === 'post' && s.postedDay !== s.day) {
    const u = UPDATES.find(x => x.id === a.id);
    s.postedDay = s.day; s.posted++; const f = fans(u.fans + topLevel(s) * 4);
    post({ who: s.name, k: 'me', text: u.text(h.biz) }); toast(`Posted. +${f} followers`, 'heart');
  }
  if (a.t === 'like') { const p = s.feed.find(x => x.id === a.id); if (!p) return prev; p.liked = !p.liked; p.likes += p.liked ? 1 : -1; }
  if (a.t === 'read') { if (!s.unread) return prev; s.unread = 0; }
  if (a.t === 'claim') {
    const g = goalNow(s), all = AIMS[s.aim].goals.length;
    if (g && g[1](s) >= g[2]) { s.claimed++; fame(20); gain(g[3], 'rewards'); s.modal = { k: 'aim', goal: g[0], gift: g[3], done: s.claimed === all }; if (s.claimed >= all) s.legacy = Math.ceil(s.best * 1.2 / 100) * 100; if (s.claimed === all) post({ who: 'City Hall', k: 'city', item: 'trophy', text: `It is official: ${s.name} of ${h.biz} is our newest ${AIMS[s.aim].name}!` }); }
  }
  if (a.t === 'energy') s.modal = { k: 'energy' };
  if (a.t === 'sleep' && s.awake < 20) { s.modal = null; toast('The day has only just begun', 'moon-stars'); }
  else if (a.t === 'sleep') {
    s.awake = 0;
    // Wages first, then rent. Anything you cannot cover is added to tomorrow's rent.
    const wages = wagesDue(s), rent = rentDue(s), w = Math.min(s.coins, wages), r = Math.min(s.coins - w, rent);
    s.coins -= w + r; s.today.wages += w; s.today.rent += r; s.owed = wages - w + rent - r; if (s.owed) fame(-5);
    const books = s.today, profit = profitOf(books), record = profit > s.best && s.day > 1;
    s.best = Math.max(s.best, profit); s.streak = profit > 0 ? s.streak + 1 : 0;
    const from = s.energy, split = s.shops.map(o => ({ biz: o.biz, sold: o.sold })), closing = s.coins;
    s.energy = wakeEnergy(s); s.day++; s.clock = 0; s.boost = null;
    s.shops.forEach(o => { o.crafts.forEach(c => { o.stock[c.i] += 2; s.crafted += 2; }); Object.assign(o, { crafts: [], queue: [], pop: [], nextIn: 1, sold: 0 }); if (o.staff) { o.staff.worked = false; o.staff.cool = 4; } });
    s.today = newDay(s.coins);
    const gift = s.coins < 42 && !s.shops.some(o => o.stock.some(Boolean)) ? 60 : 0; if (gift) gain(gift, 'rewards'); // never stuck
    s.food = FOOD(); s.trend = s.nextTrend; s.nextTrend = drawTrend(s);
    const all = Object.values(MARKET).flatMap(m => m.items);
    all.forEach(it => { s.rates[it.id] = 0.88 + rnd() * 0.3; }); s.deal = pick(all).id;
    post({ who: pick(FOLK), k: 'city', text: pick(say.city)() });
    const d = all.find(x => x.id === s.deal), T = trendOf(s); post({ who: d.by, shop: d.shop, k: 'rival', item: d.icon, text: `${d.name} is 30% off at ${d.shop} today only.` });
    post({ who: 'City Hall', k: 'city', item: T.icon, text: `Trend of the day: ${T.name.toLowerCase()}. ${T.text}.` });
    s.toast = null; s.modal = { k: 'day', books, profit, record, split, closing, owed: s.owed, up: s.energy - from, gift };
  }
  if (a.t === 'close') s.modal = null;
  return s;
}
if (typeof module !== 'undefined') module.exports = { step, clean, cleanName, digest, buyBlock, priceRange, cityDemand, slot, SLOT_OF, TICK, MARKET_FEE, newGame, migrate, view, TIERS, INDUSTRIES, AIMS, UPGRADES, MARKET, HOMES, LIFE, HOMES, STAFF, BRANCH, HIRE, TRENDS, upCost, marketPrice, goalNow, slots, wakeEnergy, profitOf, salePrice, known, zone, TIERS };
