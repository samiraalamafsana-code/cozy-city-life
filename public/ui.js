/* Screens. The store holds one game state; act() runs a rule from game.js and redraws. */
const html = htm.bind(React.createElement);
const { useState, useEffect, useSyncExternalStore } = React;
const KEY = 'cozy-city-life-1';
const store = {
  s: null, subs: new Set(), mute: false,
  set(n) { if (n === this.s) return; this.s = n; this.subs.forEach(f => f()); },
  save() { if (net.on) return; try { this.s ? localStorage.setItem(KEY, JSON.stringify(this.s)) : localStorage.removeItem(KEY); } catch (e) {} },
};
const useGame = () => useSyncExternalStore(f => { store.subs.add(f); return () => store.subs.delete(f); }, () => store.s);
let audio;
const chime = notes => {
  if (store.mute) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume();
    notes.forEach((f, i) => { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.08; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.24); });
  } catch (e) {}
};
const act = (t, more) => {
  const was = store.s, a = { t, ...more };
  if (!was) return;
  const n = step(was, a);
  if (n === was) return;
  if (net.on) net.record(a);
  store.set(n);
  if (t !== 'tick') {
    store.save();
    if (n.modal && n.modal !== was.modal && ['level', 'aim'].includes(n.modal.k)) chime([523, 659, 784, 1047]);
    else if (n.vips > was.vips) chime([784, 988, 1175, 1568]);
    else if (n.coins > was.coins) chime([880, 1175]);
    else if (n.coins < was.coins) chime([440]);
  }
};
// A message on this phone only. It is not part of the game rules, so the server never needs to know.
const note = (text, icon) => { if (store.s) store.set({ ...store.s, toast: { id: 'n' + Date.now(), text, icon, left: 2.6 } }); };
const fmt = n => n >= 100000 ? Math.floor(n / 1000) + 'k' : n.toLocaleString('en-US');
const Bar = ({ v, fill, label }) => html`<div className="bar" style=${fill ? { '--fill': fill } : null} role="progressbar" aria-label=${label} aria-valuenow=${Math.round(v * 100)}><i style=${{ width: Math.max(0, Math.min(1, v)) * 100 + '%' }} /></div>`;
const Coin = ({ n }) => html`<i className="coin" />${fmt(n)}`;
const Price = ({ s, n, on, label }) => html`<button className=${'btn gold' + (s.coins < n ? ' poor' : '')} onClick=${on} aria-label=${`${label}, ${n} coins`}><${Coin} n=${n} /></button>`;
const Seg = ({ opts, v, set }) => html`<div className="seg">${opts.map(([k, l]) => html`<button key=${k} aria-pressed=${v === k} onClick=${() => set(k)}>${l}</button>`)}</div>`;

const Icon = ({ n, s = 24 }) => html`<svg className="ic" width=${s} height=${s} viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" dangerouslySetInnerHTML=${{ __html: ICONS[n] || '' }} />`;
/* A picture slot: shows the file if it exists, otherwise a clean icon. */
const Art = ({ pic, n, s = 56 }) => {
  const url = picture(pic), [bad, setBad] = useState(false);
  return url && !bad ? html`<img className="art" src=${url} alt="" width=${s} height=${s} onError=${() => setBad(true)} />` : html`<span className="tile" style=${{ width: s, height: s }}><${Icon} n=${n} s=${Math.round(s * 0.56)} /></span>`;
};
const HUES = ['#C98B6B', '#8E5A4A', '#8C3A52', '#C77F3C', '#A5764F', '#5F4A5C'];
const Face = ({ look, s = 44, name = '' }) => { const url = picture('avatar-' + (look + 1)); return url ? html`<img className="face" src=${url} alt="" width=${s} height=${s} />` : html`<span className="face" style=${{ width: s, height: s, background: `radial-gradient(circle at 32% 24%, #ffffff88, transparent 46%), ${HUES[look]}`, fontSize: s * 0.42 }}>${name ? name[0].toUpperCase() : html`<${Icon} n="users" s=${s * 0.52} />`}</span>`; };
const Backdrop = ({ names, ind }) => {
  const found = names.map(picture).find(Boolean);
  return html`<div className=${'backdrop' + (found ? '' : ' empty ' + ind)} aria-hidden="true">${found && html`<img src=${found} alt="" />`}${!found && !/^bg-/.test(names[0]) && window.COZY && window.COZY.showSlots && html`<small>Picture slot: ${names[names.length - 1]}.jpg</small>`}</div>`;
};

/* ---------- Onboarding ---------- */
function Intro() {
  const [f, setF] = useState(() => ({ at: 0, name: '', look: 2, aim: null, ind: 'boutique', biz: '', ...store.draft })), [busy, setBusy] = useState(false), [oops, setOops] = useState('');
  const up = p => setF(x => (store.draft = { ...x, ...p }));
  const ok = [cleanName(f.name), f.aim, cleanName(f.biz)][f.at] && !busy;
  const next = async () => {
    if (!ok) return;
    if (f.at < 2) return up({ at: f.at + 1 });
    const form = { name: cleanName(f.name), look: f.look, aim: f.aim, ind: f.ind, biz: cleanName(f.biz) };
    if (net.on) { setBusy(true); const why = await net.create(form); if (why) { setOops(why); setBusy(false); return; } }
    else { store.set(newGame(form)); store.save(); }
    store.draft = null; store.tab = 'shop'; chime([523, 659, 784]);
  };
  return html`<div className=${'stage ' + f.ind}><main className="app"><${Backdrop} names=${['shop-' + f.ind]} ind=${f.ind} /><div className="intro">
    <div className="scroll" key=${f.at}>
      ${f.at === 0 && html`<div className="panel">
        <h1>Welcome to the city</h1><p className="mute">A little shop, a little apartment and a big plan. First, who are you?</p>
        <label htmlFor="pname">Your name</label><input id="pname" maxLength="16" autoComplete="off" placeholder="Type your name" value=${f.name} onChange=${e => up({ name: e.target.value })} onKeyDown=${e => e.key === 'Enter' && next()} />
        <label>Your portrait</label><div className="looks">${HUES.map((_, i) => html`<button key=${i} aria-label=${'Portrait ' + (i + 1)} aria-pressed=${f.look === i} onClick=${() => up({ look: i })}><${Face} look=${i} s=${48} name=${f.name.trim()} /></button>`)}</div></div>`}
      ${f.at === 1 && html`<div className="panel"><h1>What is your life aim?</h1><p className="mute" style=${{ marginBottom: 14 }}>It gives you a perk and goals to chase.</p><div className="stack">
        ${Object.entries(AIMS).map(([k, a]) => html`<button key=${k} className="card pickcard" aria-pressed=${f.aim === k} onClick=${() => up({ aim: k })}><span className="tile"><${Icon} n=${a.icon} s=${30} /></span><span className="grow"><h3>${a.name}</h3><p>${a.line}</p><span className="tag">${a.perk}</span></span></button>`)}</div></div>`}
      ${f.at === 2 && html`<div className="panel"><h1>Open your business</h1><p className="mute" style=${{ marginBottom: 14 }}>You start with 500 coins and 100 energy.</p>
        <div className="two">${Object.entries(INDUSTRIES).map(([k, d]) => html`<button key=${k} className="card pickcard" aria-pressed=${f.ind === k} onClick=${() => up({ ind: k })}><span className="row"><span style=${{ color: 'var(--accent)' }}><${Icon} n=${d.icon} s=${28} /></span><h3>${d.name}</h3></span><p>${d.pitch}</p></button>`)}</div>
        <label htmlFor="bname">Business name</label><input id="bname" maxLength="20" autoComplete="off" placeholder="Name your place" value=${f.biz} onChange=${e => up({ biz: e.target.value })} onKeyDown=${e => e.key === 'Enter' && next()} />
        <div className="names">${INDUSTRIES[f.ind].names.map(n => html`<button key=${n} onClick=${() => up({ biz: n })}>${n}</button>`)}</div>${oops && html`<p className="oops" role="alert">${oops}</p>`}</div>`}
    </div>
    <div className="foot">${f.at > 0 && html`<button className="btn quiet" aria-label="Back" onClick=${() => up({ at: f.at - 1 })}><${Icon} n="caret-left" /></button>`}
      <button className="btn big" disabled=${!ok} onClick=${next}>${busy ? 'Opening' : ['Choose my aim', 'Pick a business', 'Open the doors'][f.at]}</button></div>
  </div></main></div>`;
}

/* ---------- Login ---------- */
function Login() {
  const fresh = net.stage === 'newpass', [mode, setMode] = useState('in'), [email, setEmail] = useState(''), [pass, setPass] = useState(''), [msg, setMsg] = useState(net.msg), [busy, setBusy] = useState(false);
  const framed = window.top !== window.self, home = location.origin + location.pathname;
  const plain = e => /invalid login/i.test(e) ? 'That email and password do not match.' : /already registered/i.test(e) ? 'You already have an account. Log in instead.' : /not confirmed/i.test(e) ? 'Open the link in your email first, then log in.' : /password/i.test(e) ? 'Use a password with at least 8 characters.' : /rate limit/i.test(e) ? 'Too many emails were sent just now. Try again in an hour.' : /not authorized/i.test(e) ? 'Emails are not switched on for this game yet.' : 'That did not work. Please try again.';
  const send = async e => {
    e.preventDefault(); setBusy(true); setMsg('');
    const A = net.sb.auth, was = mode;
    const { data, error } = fresh ? await A.updateUser({ password: pass }) : was === 'forgot' ? await A.resetPasswordForEmail(email, { redirectTo: home }) : was === 'up' ? await A.signUp({ email, password: pass, options: { emailRedirectTo: home } }) : await A.signInWithPassword({ email, password: pass });
    setBusy(false);
    if (error) return setMsg(plain(error.message));
    if (fresh) { net.uid = data.user.id; net.email = data.user.email; net.enter(); }
    else if (was === 'forgot') setMsg('Check your email for a link to set a new password.');
    else if (was === 'up' && !data.session) setMsg('Almost there. Open the link we just emailed you, then log in.');
  };
  const google = async () => { const { error } = await net.sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: home } }); if (error) setMsg(plain(error.message)); };
  return html`<div className="stage boutique"><main className="app"><${Backdrop} names=${['shop-boutique', 'shop-cafe']} ind="boutique" /><div className="intro"><div className="scroll login"><div className="panel">
    <h1>${fresh ? 'Choose a new password' : 'Cozy city life'}</h1><p className="mute">${fresh ? 'Then you are back in business.' : 'Run your shop, trade with real players, live the good life.'}</p>
    ${!fresh && net.google && html`<div><button className="btn big cream" onClick=${google} disabled=${framed}>Continue with Google</button>${framed && html`<p className="mute" style=${{ marginTop: 8 }}>Open the game in its own browser tab to use Google.</p>`}<div className="or">or use your email</div></div>`}
    <form onSubmit=${send}>
      ${!fresh && html`<div><label htmlFor="email">Email</label><input id="email" type="email" required autoComplete="email" value=${email} onChange=${e => setEmail(e.target.value)} /></div>`}
      ${mode !== 'forgot' && html`<div><label htmlFor="pass">Password</label><input id="pass" type="password" required minLength="8" autoComplete=${mode === 'in' && !fresh ? 'current-password' : 'new-password'} value=${pass} onChange=${e => setPass(e.target.value)} /></div>`}
      ${msg && html`<p className="oops" role="alert">${msg}</p>`}
      <button className="btn big" disabled=${busy || !net.sb} style=${{ marginTop: 16 }}>${fresh ? 'Save password' : mode === 'in' ? 'Log in' : mode === 'up' ? 'Create my account' : 'Email me a link'}</button></form>
    ${!fresh && html`<div className="links"><button onClick=${() => { setMode(mode === 'in' ? 'up' : 'in'); setMsg(''); }}>${mode === 'in' ? 'I am new here' : 'I have an account'}</button>${mode === 'in' && html`<button onClick=${() => { setMode('forgot'); setMsg(''); }}>Forgot password</button>`}</div>`}
  </div></div></div></main></div>`;
}
const Wait = () => html`<div className="wait"><h1>Cozy city life</h1><p>${net.stage === 'trouble' ? net.msg : 'Opening the shutters'}</p>${net.stage === 'trouble' && html`<button className="btn" onClick=${() => net.enter()}>Try again</button>`}</div>`;

/* ---------- My Shop ---------- */
const TrendStrip = ({ s }) => { const T = trendOf(s); return html`<div className="trend"><${Icon} n=${T.icon} s=${22} /><span className="grow"><b>${T.name}</b><span>${T.text}</span></span><time>${s.clock >= 1 ? 'Closed' : clockText(s.clock)}</time></div>`; };
const Slider = ({ id, label, min, max, step: st, v, set }) => html`<input id=${id} className="slider" type="range" aria-label=${label} min=${min} max=${max} step=${st} value=${v} style=${{ '--at': (v - min) / (max - min) * 100 + '%' }} onChange=${e => set(+e.target.value)} />`;
const crowd = d => d >= 1.3 ? 'A rush' : d >= 0.85 ? 'A steady flow' : d >= 0.6 ? 'A slower flow' : 'A trickle';

function PricesPane({ s }) {
  const items = INDUSTRIES[s.ind].items, d = s.today;
  const spent = d.materials + d.snacks + d.ads, due = rentDue(s) + wagesDue(s), so = d.sales + d.tips + d.market - spent - due;
  const same = s.price.every(p => p === s.price[0]) ? zone(s.price[0]) : null;
  return html`<div>
    <${Seg} v=${same} set=${k => act('price', { i: 'all', pct: { Budget: 80, Balanced: 100, Luxury: 140 }[k] })} opts=${['Budget', 'Balanced', 'Luxury'].map(k => [k, k])} />
    <p className="mute" style=${{ margin: '-2px 0 12px' }}>Cheaper brings a rush and more followers. Pricier brings fewer people, bigger profit and more prestige.</p>
    <div className="stack">${items.map((it, i) => { const p = s.price[i], T = TIERS[i], z = zone(p); if (T.lvl > s.level) return null;
      return html`<div key=${i} className="card" style=${{ display: 'block' }}><div className="row"><${Art} pic=${slot('item', it[1])} n=${it[2]} s=${44} /><h3 className="grow">${it[1]}</h3><b className="num" style=${{ fontSize: 20 }}>${salePrice(s, i)}</b></div>
        <${Slider} id=${'price-' + i} label=${it[1] + ' price'} min=${70} max=${170} step=${5} v=${p} set=${pct => act('price', { i, pct })} />
        <div className="row small" style=${{ justifyContent: 'space-between' }}><b>${z}</b><span className="mute">${crowd(demand(s, i))} of customers</span><span className="tag">+${salePrice(s, i) - T.cost / 2} each</span></div></div>`; })}</div>
    <h2>Today so far</h2>
    <div className="card ledger">${[['Income', d.sales + d.tips + d.market], ['Materials, snacks and ads', -spent], ['Rent due at close', -rentDue(s)], wagesDue(s) > 0 && ['Wages due at close', -wagesDue(s)]].filter(Boolean).map(([k, n]) => html`<div key=${k}><span>${k}</span><b className="num">${signed(n)}</b></div>`)}<div className="sum"><span>${so < 0 ? 'Still to earn back' : 'On track for'}</span><b className=${'num ' + (so < 0 ? 'neg' : 'pos')}>${signed(so)}</b></div></div></div>`;
}
const signed = n => (n < 0 ? '\u2212' : n > 0 ? '+' : '') + fmt(Math.abs(n));

function TeamPane({ s }) {
  const w = s.staff, L = w && STAFF[w.lvl], up = w && STAFF[w.lvl + 1], can = s.prestige >= BRANCH.prestige;
  return html`<div>
    ${!w ? html`<div className="card row"><span className="tile"><${Icon} n="users" s=${32} /></span><div className="grow"><h3>Hire an assistant</h3><div className="small mute">Serves customers for you, even when you are on another tab. ${STAFF[0].wage} coins a day.</div></div><${Price} s=${s} n=${HIRE} label="Hire an assistant" on=${() => act('hire')} /></div>`
      : html`<div className="card"><div className="row"><${Face} look=${w.look} name=${w.name} s=${56} /><div className="grow"><h3>${w.name}, ${L.title.toLowerCase()}</h3><div className="small mute">${L.perk}</div><div className="small mute">${L.wage} coins a day</div></div></div>
          ${w.on && html`<div style=${{ margin: '12px 0 4px' }}><${Bar} v=${1 - Math.max(0, w.cool) / L.every} label="Next customer" /></div>`}
          <div className="row" style=${{ marginTop: 12 }}><button className="btn quiet grow" aria-pressed=${w.on} onClick=${() => act('shift')}>${w.on ? 'Give time off' : 'Back to work'}</button></div></div>
        ${up && html`<div className="card row" style=${{ marginTop: 10 }}><span className="tile"><${Icon} n="star" s=${30} /></span><div className="grow"><h3>Train to ${up.title.toLowerCase()}</h3><div className="small mute">${up.perk}. ${up.wage} a day.</div></div><${Price} s=${s} n=${up.cost} label=${'Train ' + w.name} on=${() => act('train')} /></div>`}`}
    <p className="mute" style=${{ marginTop: 10 }}>Assistants sell what is in stock. Tips and VIP bonuses only come when you serve.</p>
    ${s.shops.length < 2 && html`<div><h2>Second branch</h2><div className="card"><div className="row"><span className="tile"><${Icon} n="buildings" s=${32} /></span><div className="grow"><h3>${can ? 'The city wants more of you' : `Reach ${BRANCH.prestige} prestige`}</h3><div className="small mute">${can ? 'Pick any industry and run both shops.' : 'Earn it with fast service, VIPs, luxury sales, upgrades and goals.'}</div></div></div>
      ${can ? html`<button className="btn big" style=${{ marginTop: 12 }} onClick=${() => act('branchform')}>Plan my branch</button>` : html`<div style=${{ marginTop: 12 }}><${Bar} v=${s.prestige / BRANCH.prestige} label="Prestige towards a second branch" /><div className="small mute" style=${{ marginTop: 5 }}>${s.prestige} of ${BRANCH.prestige}</div></div>`}</div></div>`}</div>`;
}

function ShopTab({ s, go }) {
  const [pane, setPane] = useState('make');
  const items = INDUSTRIES[s.ind].items;
  const ready = s.queue.find(q => q.vip && s.stock[q.item] > 0) || s.queue.find(q => s.stock[q.item] > 0), want = s.queue.filter(q => !s.stock[q.item] && !s.crafts.some(c => c.i === q.item)).sort((a, b) => !!b.vip - !!a.vip);
  const goal = goalNow(s), low = s.energy < 5;
  const tip = s.clock >= 1 && !s.queue.length ? ['receipt', 'Closed for today. See how you did', () => act('sleep')]
    : goal[1](s) >= goal[2] ? ['trophy', 'Goal complete! Collect your reward in My Life', () => go('life')]
    : low ? ['lightning', 'Out of energy. Grab a snack or call it a day', () => act('energy')]
    : s.served === 0 && ready ? ['heart', 'Tap your first customer to serve them']
    : ready ? [ready.vip ? 'crown-simple' : 'check', ready.vip ? `Serve VIP ${ready.who} now for 3x pay` : `${ready.who} is ready to be served`]
    : want[0] ? [items[want[0].item][2], `${want[0].who} wants ${items[want[0].item][1].toLowerCase()}. Make it below`]
    : s.crafts.length ? ['hourglass-medium', 'Crafting. Each batch makes 2'] : ['sparkle', 'Make a few things ahead of the next customer'];
  return html`<${React.Fragment}>
    ${s.shops.length > 1 && html`<div className="branches">${s.shops.map((h, n) => html`<button key=${n} aria-pressed=${n === s.cur} onClick=${() => act('visit', { n })}><span>${h.biz}</span>${h.queue.length > 0 && html`<b>${h.queue.length}</b>`}${n !== s.cur && !(h.staff && h.staff.on) && html`<small>Closed</small>`}</button>`)}</div>`}
    <${TrendStrip} s=${s} />
    <div className="scene">
      ${s.boost && html`<div className="chip"><${Icon} n="megaphone" s=${18} />${s.boost.name} ${Math.floor(s.boost.left / 60)}:${String(Math.floor(s.boost.left % 60)).padStart(2, '0')}</div>`}
      <div className="placed">${s.staff && s.staff.on && html`<${Face} look=${s.staff.look} name=${s.staff.name} s=${40} />`}${MARKET.decor.items.filter(d => s.decor.includes(d.id)).map(d => html`<${Art} key=${d.id} pic=${slot('decor', d.name)} n=${d.icon} s=${40} />`)}</div>
      <div className="guests">${[0, 1, 2].map(n => { const q = s.queue.find(x => x.seat === n), p = s.pop.filter(x => x.seat === n), quick = q && q.left / q.wait > 0.4, it = q && items[q.item], body = q && picture(q.vip ? 'customer-vip' : 'customer-' + (q.look + 1));
        return html`<div key=${n} className="seat">${q && html`<button key=${q.id} className=${'guest' + (s.stock[q.item] ? ' ready' : '') + (q.vip ? ' vip' : '') + (body ? '' : ' plain')} onClick=${() => act('serve', { id: q.id })} aria-label=${`Serve ${q.vip ? 'VIP ' : ''}${q.who}: ${it[1]}`}>
          <span className="bubble">${q.vip && html`<strong><${Icon} n="crown-simple" s=${15} />${quick ? '3x' : '1x'}</strong>`}${s.stock[q.item] > 0 && html`<em><${Icon} n="check" s=${14} /></em>`}<${Art} pic=${slot('item', it[1])} n=${it[2]} s=${44} /><span>${it[1]}</span><${Bar} v=${q.left / q.wait} fill=${quick ? '#2F8A54' : '#D6452B'} label="Patience" /></span>
          ${body ? html`<img className="body" src=${body} alt="" />` : html`<span className="who"><${Face} look=${q.look} name=${q.who} s=${46} /><small>${q.who}</small></span>`}</button>`}
          ${p.map(x => html`<div key=${x.id} className="pop">+${x.n}${x.vip ? html`<small>VIP 3x</small>` : x.tip > 0 && html`<small>tip ${x.tip}</small>`}</div>`)}</div>`; })}</div>
    </div>
    <div className="scroll">
      <${Seg} v=${pane} set=${setPane} opts=${[['make', 'Craft'], ['price', 'Prices'], ['team', 'Team'], ['up', 'Upgrade']]} />
      ${pane === 'price' && html`<${PricesPane} s=${s} />`}${pane === 'team' && html`<${TeamPane} s=${s} />`}
      ${pane === 'make' && html`<div>
        ${tip[2] ? html`<button className="tip" style=${{ textAlign: 'left', minHeight: 32, textDecoration: 'underline', textUnderlineOffset: 3 }} onClick=${tip[2]}><${Icon} n=${tip[0]} />${tip[1]}</button>` : html`<div className="tip"><${Icon} n=${tip[0]} /><span>${tip[1]}</span></div>`}
        <div className="makes">${items.map((it, i) => { const T = TIERS[i], c = s.crafts.filter(x => x.i === i).sort((a, b) => a.left - b.left)[0];
          if (T.lvl > s.level) return html`<button key=${i} className="card make locked" onClick=${() => act('craft', { i })}><span className="tile"><${Icon} n="lock-simple" s=${26} /></span><h3>${it[1]}</h3><span className="cost">Shop level ${T.lvl}</span></button>`;
          return html`<button key=${i} className=${'card make' + (want.some(q => q.item === i) ? ' want' : '')} onClick=${() => act('craft', { i })} aria-label=${`Craft 2 ${it[1]}, ${T.cost} coins, ${T.en} energy, ${s.stock[i]} in stock`}>
            <${Art} pic=${slot('item', it[1])} n=${it[2]} s=${62} />${s.stock[i] > 0 && html`<span className="have">${s.stock[i]}</span>`}<h3>${it[1]}</h3>
            <span className="cost"><span><i className="coin" />${T.cost}</span><span><i className="bolt"><${Icon} n="lightning" s=${17} /></i>${T.en}</span></span><span className="tag">Sells for ${salePrice(s, i)}${trendPay(s) > 1 && html`<${Icon} n="trend-up" s=${16} />`}</span>
            ${c && html`<${Bar} v=${1 - c.left / c.total} label="Crafting" />`}</button>`; })}</div></div>`}
      ${pane === 'up' && html`<div className="stack">${Object.entries(UPGRADES).map(([k, U]) => { const c = upCost(s, k); return html`<div key=${k} className="card"><span className="tile"><${Icon} n=${U.icon} s=${30} /></span><div className="grow"><h3>${U.name}</h3><div className="small mute">${U.perk}</div><div className="pips" aria-label=${`Level ${s.ups[k]} of 3`}>${[0, 1, 2].map(i => html`<i key=${i} className=${i < s.ups[k] ? 'on' : ''} />`)}</div></div>${c ? html`<${Price} s=${s} n=${c} label=${'Upgrade ' + U.name} on=${() => act('upgrade', { k })} />` : html`<span className="tag"><${Icon} n="check" s=${18} />Max</span>`}</div>`; })}
        <button className="btn quiet" onClick=${() => go('market', 'decor')}>Find decor in City Market</button></div>`}
    </div><//>`;
}

/* ---------- City Market ---------- */
function SellPane({ s, go }) {
  const items = INDUSTRIES[s.ind].items, have = items.map((_, i) => i).filter(i => s.stock[i] > 0);
  const [pickd, setPick] = useState(null), [qty, setQty] = useState(1), [pct, setPct] = useState(90);
  const i = have.includes(pickd) ? pickd : [...have].sort((a, b) => s.stock[b] - s.stock[a])[0], max = i === undefined ? 0 : Math.min(10, s.stock[i]), n = Math.min(qty, max);
  const price = i === undefined ? 0 : Math.min(priceRange(i)[1], Math.max(priceRange(i)[0], Math.round(TIERS[i].price * pct / 100))), speed = i === undefined ? 0 : cityDemand({ ind: s.ind, item: i, price }, market.live ? null : s.trend);
  const full = s.listings.length >= 4;
  const [busy, setBusy] = useState(false), safely = async f => { setBusy(true); try { await f(); } catch (e) { note('The market did not answer. Try again', 'storefront'); } setBusy(false); };
  const publish = () => safely(async () => { await market.publish({ item: i, qty: n, price }); setQty(1); });
  const withdraw = id => safely(() => market.withdraw(id));
  return html`<div>
    ${!have.length ? html`<div className="card row"><span className="tile"><${Icon} n="storefront" s=${32} /></span><div className="grow"><h3>Nothing in stock to sell</h3><div className="small mute">Craft extra in ${s.biz}, then list it here for other shops.</div></div><button className="btn" onClick=${() => go('shop')}>Craft</button></div>`
      : html`<div className="card"><h3>New listing from ${s.biz}</h3>
        <div className="wares">${have.map(k => html`<button key=${k} aria-pressed=${k === i} aria-label=${`${items[k][1]}, ${s.stock[k]} in stock`} onClick=${() => setPick(k)}><${Art} pic=${slot('item', items[k][1])} n=${items[k][2]} s=${50} /><b>${s.stock[k]}</b></button>`)}</div>
        <div className="row" style=${{ justifyContent: 'space-between' }}><b>${items[i][1]}</b><div className="row stepper"><button aria-label="One fewer" disabled=${n <= 1} onClick=${() => setQty(n - 1)}><${Icon} n="minus" s=${18} /></button><b className="num">${n}</b><button aria-label="One more" disabled=${n >= max} onClick=${() => setQty(n + 1)}><${Icon} n="plus" s=${18} /></button></div></div>
        <div className="row" style=${{ justifyContent: 'space-between', marginTop: 8 }}><span>Price each</span><b className="num" style=${{ fontSize: 20 }}>${price}</b></div>
        <${Slider} id="list-price" label="Listing price" min=${50} max=${200} step=${5} v=${pct} set=${setPct} />
        <div className="row small" style=${{ justifyContent: 'space-between' }}><b>${speed > 5 ? 'Sells very fast' : speed > 2.5 ? 'Sells steadily' : speed > 0.8 ? 'Sells slowly' : speed > 0 ? 'May take days' : market.live ? 'Only for real players' : 'Nobody will pay this'}</b><span className="tag">You get ${Math.round(n * price * (1 - MARKET_FEE))}</span></div>
        <button className="btn big" style=${{ marginTop: 14 }} disabled=${full || busy} onClick=${publish}>${busy ? 'One moment' : full ? 'All 4 stalls are in use' : `List ${n} for sale`}</button><p className="mute" style=${{ marginTop: 8, textAlign: 'center' }}>The market keeps 10% of each sale.</p></div>`}
    ${s.listings.length > 0 && html`<div><h2>Your stalls</h2><div className="stack">${s.listings.map(l => { const it = INDUSTRIES[l.ind].items[l.item]; return html`<div key=${l.id} className="card"><${Art} pic=${slot('item', it[1])} n=${it[2]} s=${56} /><div className="grow"><h3>${it[1]}</h3><div className="small mute">${l.qty - l.left} of ${l.qty} sold at ${l.price}</div><div style=${{ marginTop: 6 }}><${Bar} v=${(l.qty - l.left) / l.qty} label="Sold" /></div></div><button className="btn quiet" disabled=${busy} onClick=${() => withdraw(l.id)} aria-label=${'Remove ' + it[1] + ' listing'}>Remove</button></div>`; })}</div></div>`}
    <p className="mute" style=${{ marginTop: 14 }}>${market.live ? 'Real players and city shoppers can buy from you, even while you are away.' : 'Solo preview: the shoppers here are run by the game.'}</p></div>`;
}

function StallsPane({ s }) {
  const [offers, setOffers] = useState(null), [each, setEach] = useState(1), [busy, setBusy] = useState(''), [lost, setLost] = useState(false);
  const look = async () => { try { setOffers(await market.browse()); setLost(false); } catch (e) { setLost(true); } };
  useEffect(() => { look(); const t = setInterval(() => { if (!document.hidden) look(); }, 8000); return () => clearInterval(t); }, [s.shops.length, market.live ? 0 : s.day]);
  const buy = async (o, qty) => { setBusy(o.id); try { await market.buy(o, qty); } catch (e) { note('The market did not answer. Try again', 'storefront'); } await look(); setBusy(''); };
  const useful = offers && offers.filter(o => s.shops.some(h => h.ind === o.ind));
  return html`<div><p className="lead">Buy finished stock for your shelves. It costs coins but no energy.</p>
    <${Seg} v=${each} set=${setEach} opts=${[[1, 'Buy 1'], [3, 'Buy 3'], [5, 'Buy 5']]} />
    ${lost && html`<p className="lead" role="status">Reconnecting to the market</p>`}${!offers && !lost && html`<p className="lead">Looking around the stalls</p>`}
    <div className="stack">${useful && useful.map(o => { const it = INDUSTRIES[o.ind].items[o.item], why = buyBlock(s, o), n = Math.min(each, o.left), h = s.shops.findIndex(x => x.ind === o.ind);
      return html`<div key=${o.id} className="card"><${Art} pic=${slot('item', it[1])} n=${it[2]} s=${60} /><div className="grow"><h3>${it[1]}</h3><div className="small mute">${o.shop}${o.player ? ', player' : ', city shop'}</div><div className="small mute">${o.left} left at ${o.price}</div>${why ? html`<span className="small">${why}</span>` : html`<span className="tag">You sell at ${salePrice(view(s, h), o.item)}</span>`}</div>
        ${!why && html`<button className=${'btn gold' + (s.coins < n * o.price ? ' poor' : '')} disabled=${!!busy} aria-label=${`Buy ${n} ${it[1]} for ${n * o.price} coins`} onClick=${() => buy(o, n)}><${Coin} n=${n * o.price} /></button>`}</div>`; })}</div>
    ${useful && !useful.length && html`<div className="card">No stalls for your kind of shop right now. New ones appear all the time.</div>`}</div>`;
}

function MarketTab({ s, cat, setCat, go }) {
  const [side, setSide] = useState('buy');
  const perk = it => it.energy ? `+${it.energy} energy, ${s.food[it.id]} left` : it.tips ? `+${it.tips * (s.aim === 'fashion' ? 2 : 1)}% tips when worn` : it.sale ? `+${it.sale}% on every sale` : `${it.rate}x customers for ${it.secs}s`;
  const lead = { food: 'Eat now to refill your energy.', outfit: 'Dress up to earn bigger tips.', decor: `Pieces go straight into ${s.biz}.`, ad: 'Bring a crowd. Stock up before you launch.' }[cat];
  return html`<div className="scroll"><h2>City Market</h2>
    <div className="under">${[['buy', 'Shops'], ['stalls', 'Player stalls'], ['sell', 'Sell']].map(([k, l]) => html`<button key=${k} aria-pressed=${side === k} onClick=${() => setSide(k)}>${l}${k === 'sell' && s.listings.length > 0 && html` <b>${s.listings.length}</b>`}</button>`)}</div>
    ${side === 'sell' ? html`<${SellPane} s=${s} go=${go} />` : side === 'stalls' ? html`<${StallsPane} s=${s} />` : html`<div><${Seg} v=${cat} set=${setCat} opts=${Object.entries(MARKET).map(([k, m]) => [k, m.name])} />
    <p className="mute" style=${{ marginBottom: 12 }}>${lead}</p>
    <div className="stack">${MARKET[cat].items.map(it => { const own = s.owned[cat] && s.owned[cat].includes(it.id), n = marketPrice(s, it), sold = cat === 'food' && !s.food[it.id];
      return html`<div key=${it.id} className="card"><${Art} pic=${slot(SLOT_OF[cat], it.name)} n=${it.icon} s=${60} /><div className="grow"><h3>${it.name}</h3><div className="small mute">${it.shop}, by ${it.by}</div><span className="tag">${perk(it)}</span>${s.deal === it.id && !own && html`<div className="tag" style=${{ color: 'var(--tint)' }}><${Icon} n="tag" s=${16} />30% off today</div>`}</div>
        ${own ? (cat === 'outfit' ? html`<button className=${'btn' + (s.wear === it.id ? '' : ' quiet')} aria-pressed=${s.wear === it.id} onClick=${() => act('wear', { id: it.id })}>${s.wear === it.id ? 'Wearing' : 'Wear'}</button>` : html`<span className="tag"><${Icon} n="check" s=${18} />Placed</span>`)
          : sold ? html`<span className="mute">Sold out</span>`
          : cat === 'ad' && s.boost && s.boost.name === it.name ? html`<span className="tag">Live now</span>`
          : html`<${Price} s=${s} n=${n} label=${'Buy ' + it.name} on=${() => act('buy', { cat, id: it.id })} />`}</div>`; })}</div>
    <p className="mute" style=${{ marginTop: 14 }}>These city shops are run by the game. Prices change every day.</p></div>`}</div>`;
}

/* ---------- CityBuzz ---------- */
function FeedTab({ s }) {
  useEffect(() => { act('read'); }, [s.unread]);
  const hue = w => ['#A5573A', '#6B5A7A', '#8C3A52', '#7D6234', '#4E6B58', '#8A4B6B'][[...w].reduce((a, c) => a + c.charCodeAt(0), 0) % 6];
  return html`<div className="scroll"><h2>CityBuzz</h2>
    <div className="card" style=${{ marginBottom: 14 }}><div className="row"><${Face} look=${s.look} name=${s.name} s=${44} /><div className="grow"><h3>${s.biz}</h3><div className="small mute">${fmt(s.fans)} followers, more visitors as you grow</div></div></div>
      ${s.postedDay === s.day ? html`<p className="mute" style=${{ marginTop: 10 }}>You have posted today. Come back tomorrow for another.</p>`
        : html`<div className="choices">${UPDATES.map(u => html`<button key=${u.id} onClick=${() => act('post', { id: u.id })}><span className="row"><${Icon} n="paper-plane-tilt" s=${20} />${u.label}</span><span className="tag">+${Math.round((u.fans + topLevel(s) * 4) * (s.aim === 'media' ? 1.5 : 1))}</span></button>`)}</div>`}</div>
    ${s.feed.map(p => html`<article key=${p.id} className="card post">${p.k === 'me' ? html`<${Face} look=${s.look} name=${s.name} s=${42} />` : html`<span className="ava" style=${{ background: hue(p.who) }}>${p.k === 'city' && p.who === 'City Hall' ? html`<${Icon} n="buildings" s=${24} />` : p.who[0]}</span>`}
      <div><div><b>${p.k === 'me' ? s.name : p.who}</b> <span className="mute">${p.shop ? p.shop + ', ' : ''}${p.day === s.day ? 'today' : 'day ' + p.day}</span></div><p>${p.text}</p>
        ${p.item && html`<div className="pic">${picture(p.pic) ? html`<img src=${picture(p.pic)} alt="" />` : html`<${Icon} n=${p.item} s=${60} />`}</div>`}
        <button className="like" aria-pressed=${!!p.liked} aria-label=${'Like, ' + p.likes} onClick=${() => act('like', { id: p.id })}><${Icon} n="heart" s=${22} />${p.likes}</button></div></article>`)}</div>`;
}

/* ---------- My Life ---------- */
function LifeTab({ s }) {
  const A = AIMS[s.aim], g = goalNow(s), can = g && g[1](s) >= g[2], next = HOMES[s.home + 1];
  const [sure, setSure] = useState(false), [gone, setGone] = useState(false), [mute, setMute] = useState(store.mute);
  return html`<div className="scroll"><div className="homeroom">${s.owned.life.length > 0 && html`<div className="placed">${LIFE.filter(l => s.owned.life.includes(l.id)).map(l => html`<${Art} key=${l.id} pic=${slot('life', l.name)} n=${l.icon} s=${46} />`)}</div>`}</div>
    <div className="row"><div className="grow"><h3 style=${{ fontSize: 20 }}>${HOMES[s.home].name}</h3><div className="small mute">${HOMES[s.home].note}</div></div>
      <button className="btn" onClick=${() => act('sleep')}><${Icon} n="moon-stars" s=${20} />End day ${s.day}</button></div>
    <div className="card stats" style=${{ marginTop: 14 }}><div><b>${fmt(s.prestige)}</b><span>${rank(s.prestige)}</span></div><div><b>${s.streak}</b><span>profit streak</span></div><div><b>${fmt(Math.max(0, s.best))}</b><span>best day</span></div></div>
    <h2>${A.name}</h2>
    <div className="card"><div className="row"><span className="tile"><${Icon} n=${A.icon} s=${32} /></span><div className="grow"><div className="row" style=${{ justifyContent: 'space-between', marginBottom: 6 }}><b>Life aim</b><b className="num">${Math.floor(aimProgress(s) * 100)}%</b></div><${Bar} v=${aimProgress(s)} label="Life aim progress" /></div></div>
      <div style=${{ marginTop: 10 }}>${[...A.goals, ...(s.claimed >= A.goals.length ? [goalNow(s)] : [])].map((x, i) => { const now = i === s.claimed || i === A.goals.length, done = !now && i < s.claimed; return html`<div key=${i} className=${'goal' + (done ? ' done' : '')}><span className="dot"><${Icon} n=${done ? 'check' : now ? 'star' : 'lock-simple'} s=${16} /></span><span className="grow">${x[0]}</span>
        ${now ? (can ? html`<button className="btn gold" onClick=${() => act('claim')}><${Icon} n="gift" s=${20} />Collect ${x[3]}</button>` : html`<span className="mute num">${fmt(Math.min(x[1](s), x[2]))} / ${fmt(x[2])}</span>`) : !done && html`<span className="mute row" style=${{ gap: 5 }}><i className="coin" />${fmt(x[3])}</span>`}</div>`; })}</div></div>
    <h2>Move up</h2>
    ${next ? html`<div className="card row"><span className="tile"><${Icon} n="house-line" s=${32} /></span><div className="grow"><h3>${next.name}</h3><div className="small mute">${next.note}</div><span className="tag">Max energy ${next.max}</span></div><${Price} s=${s} n=${next.cost} label=${'Move to ' + next.name} on=${() => act('home')} /></div>` : html`<div className="card row"><span className="tile"><${Icon} n="crown-simple" s=${32} /></span><h3>You live at the top of the city</h3></div>`}
    <h2>Make it yours</h2><p className="mute" style=${{ margin: '-4px 0 10px' }}>Each piece adds 5 energy to every morning.</p>
    <div className="stack">${LIFE.map(it => html`<div key=${it.id} className="card"><${Art} pic=${slot('life', it.name)} n=${it.icon} s=${56} /><h3 className="grow">${it.name}</h3>${s.owned.life.includes(it.id) ? html`<span className="tag"><${Icon} n="check" s=${18} />At home</span>` : html`<${Price} s=${s} n=${it.cost} label=${'Buy ' + it.name} on=${() => act('life', { id: it.id })} />`}</div>`)}</div>
    ${net.on && html`<div><h2>Account</h2><div className="card"><div className="small mute">Logged in as</div><b style=${{ overflowWrap: 'anywhere' }}>${net.email}</b><div className="row" style=${{ marginTop: 12 }}><button className="btn quiet grow" onClick=${async () => { await net.sync(); net.leave(); }}>Log out</button><button className="btn quiet grow" onClick=${async () => { if (!gone) return setGone(true); try { await net.post('forget'); } catch (e) { return note('Could not delete it. Try again', 'x'); } net.leave(); }}>${gone ? 'Tap to delete for good' : 'Delete account'}</button></div></div></div>`}
    <div className="row" style=${{ marginTop: 20 }}><button className="btn quiet grow" onClick=${() => { store.mute = !mute; setMute(!mute); }}><${Icon} n=${mute ? 'speaker-slash' : 'speaker-high'} s=${20} />Sound ${mute ? 'off' : 'on'}</button>
      <button className="btn quiet grow" onClick=${() => { if (!sure) return setSure(true); store.tab = 'shop'; if (net.on) return net.set({ stage: 'new' }); store.set(null); store.save(); }}><${Icon} n="arrow-counter-clockwise" s=${20} />${sure ? 'Tap to erase' : 'Start over'}</button></div></div>`;
}

/* ---------- Sheets ---------- */
function BranchForm({ s, close }) {
  const [ind, setInd] = useState(Object.keys(INDUSTRIES).find(k => k !== s.shops[0].ind)), [biz, setBiz] = useState('');
  return html`<div style=${{ textAlign: 'left' }}><h2 style=${{ marginTop: 0 }}>Open a second branch</h2><p className="mute" style=${{ marginBottom: 12 }}>It starts at level 1 with its own stock, prices and assistant. Without an assistant it closes while you are at the other shop.</p>
    <div className="two">${Object.entries(INDUSTRIES).map(([k, d]) => html`<button key=${k} className="card pickcard" style=${{ flexDirection: 'row', alignItems: 'center' }} aria-pressed=${ind === k} onClick=${() => { setInd(k); setBiz(''); }}><span style=${{ color: 'var(--tint)' }}><${Icon} n=${d.icon} s=${28} /></span><h3 style=${{ fontSize: 15 }}>${d.name}</h3></button>`)}</div>
    <label htmlFor="branchname">Branch name</label><input id="branchname" maxLength="20" autoComplete="off" placeholder="Name your place" value=${biz} onChange=${e => setBiz(e.target.value)} />
    <div className="names">${INDUSTRIES[ind].names.filter(n => n !== s.shops[0].biz).map(n => html`<button key=${n} onClick=${() => setBiz(n)}>${n}</button>`)}</div>
    <button className="btn big" disabled=${!biz.trim() || s.coins < BRANCH.cost} onClick=${() => act('branch', { ind, biz: biz.trim() })}><${Icon} n="coins" />${s.coins < BRANCH.cost ? `Save up ${fmt(BRANCH.cost)} coins` : `Open for ${fmt(BRANCH.cost)}`}</button><button className="btn big quiet" onClick=${close}>Not yet</button></div>`;
}
function Sheet({ s, go }) {
  const m = s.modal, close = () => act('close');
  useEffect(() => { const el = document.querySelector('.sheet .btn'); if (el) el.focus({ preventScroll: true }); }, []);
  const body = {
    level: () => html`${m.item !== null && picture(slot('item', INDUSTRIES[s.ind].items[m.item][1])) ? html`<img className="prize" src=${picture(slot('item', INDUSTRIES[s.ind].items[m.item][1]))} alt="" />` : html`<span className="medal"><${Icon} n="star" s=${52} /></span>`}<h2>Shop level ${s.level}</h2><p>${m.item !== null ? html`You can now make <b>${INDUSTRIES[s.ind].items[m.item][1]}</b>, which sells for ${salePrice(s, m.item)} coins.` : 'Everything you make now sells for 2% more.'} Rent is now ${m.rent} a day.</p><p className="tag" style=${{ marginTop: 8, fontSize: 16 }}><${Icon} n="gift" s=${20} />+${m.gift} coins</p><button className="btn big" onClick=${close}>Keep going</button>`,
    aim: () => html`<span className="medal"><${Icon} n=${m.done ? 'trophy' : AIMS[s.aim].icon} s=${52} /></span><h2>${m.done ? `${AIMS[s.aim].name}!` : 'Goal complete'}</h2><p>${m.done ? `${s.name}, you did it. The city is yours, so stay as long as you like.` : m.goal}</p><p className="tag" style=${{ marginTop: 8, fontSize: 16 }}><${Icon} n="gift" s=${20} />+${fmt(m.gift)} coins</p><button className="btn big" onClick=${close}>${m.done ? 'Keep playing' : 'Next goal'}</button>`,
    energy: () => html`<span className="medal"><${Icon} n="lightning" s=${52} /></span><h2>${s.energy} of ${maxEnergy(s)} energy</h2><p>Crafting uses energy. Eat something, or end the day and wake up with ${wakeEnergy(s)}.</p><button className="btn big" onClick=${() => { close(); go('market', 'food'); }}>Buy a snack</button><button className="btn big quiet" onClick=${() => act('sleep')}><${Icon} n="moon-stars" />End day ${s.day}</button><button className="btn big quiet" onClick=${close}>Not yet</button>`,
    day: () => { const b = m.books, T = trendOf(s), N = TRENDS.find(x => x.id === s.nextTrend), line = (k, n) => n !== 0 && html`<div key=${k}><span>${k}</span><b className="num">${signed(n)}</b></div>`;
      return html`<span className=${'verdict ' + (m.profit < 0 ? 'neg' : 'pos')}>${m.profit < 0 ? 'Loss' : 'Profit'} on day ${s.day - 1}</span><h2 className="big">${fmt(Math.abs(m.profit))}</h2>
        <p className="mute">${b.served} served, ${b.missed} missed, +${b.fans} followers${m.record ? '. Your best day yet!' : s.streak > 1 ? `. ${s.streak} good days in a row` : ''}</p>
        <div className="card ledger" style=${{ marginTop: 14 }}>${line('Shop sales', b.sales)}${line('Tips', b.tips)}${line('Market sales', b.market)}${line('Materials', -b.materials)}${line('Rent', -b.rent)}${line('Wages', -b.wages)}${line('Snacks', -b.snacks)}${line('Ads', -b.ads)}
          <div className="sum"><span>${m.profit < 0 ? 'Loss' : 'Profit'}</span><b className=${'num ' + (m.profit < 0 ? 'neg' : 'pos')}>${signed(m.profit)}</b></div>
          ${line('Rewards and gifts', b.rewards)}${line('Invested in growth', -b.invest)}<div><span>Coins at close</span><b className="num">${fmt(m.closing)}</b></div></div>
        ${m.split.length > 1 && html`<p className="mute" style=${{ marginTop: 8 }}>${m.split.map(x => `${x.biz} ${fmt(x.sold)}`).join(', ')}</p>`}
        ${m.owed > 0 && html`<p style=${{ marginTop: 10 }}>You were ${m.owed} coins short, so it moves to today's rent.</p>`}${m.gift > 0 && html`<p style=${{ marginTop: 10 }}>Your neighbour lent a hand with ${m.gift} coins for materials.</p>`}
        <div className="card row" style=${{ marginTop: 12, textAlign: 'left' }}><span className="tile"><${Icon} n=${T.icon} s=${30} /></span><div className="grow"><h3>Today: ${T.name}</h3><div className="tag">${T.text}</div><div className="small mute">Tomorrow: ${N.name.toLowerCase()}</div></div></div>
        <button className="btn big" onClick=${() => { close(); go('shop'); }}>Open for day ${s.day}</button>`; },
    branch: () => html`<${BranchForm} s=${s} close=${close} />`,
  }[m.k];
  return html`<div className="veil"><div className="sheet" role="dialog" aria-modal="true">${body()}</div></div>`;
}

const TABS = [['shop', 'My Shop', 'storefront'], ['market', 'City Market', 'shopping-bag'], ['feed', 'CityBuzz', 'heart'], ['life', 'My Life', 'house-line']];
function Game({ s }) {
  const [tab, setTab] = useState(store.tab || 'shop'), [cat, setCat] = useState('food');
  store.tab = tab;
  const go = (t, c) => { setTab(t); if (c) setCat(c); };
  const ready = goalNow(s)[1](s) >= goalNow(s)[2], grand = Object.values(s.ups).reduce((a, b) => a + b, 0) >= 8;
  const back = { shop: [...(grand ? [`shop-${s.ind}-luxe`] : []), 'shop-' + s.ind], market: ['bg-market'], feed: ['bg-citybuzz'], life: [slot('home', HOMES[s.home].name)] }[tab];
  return html`<div className=${'stage ' + s.ind}><main className=${'app on-' + tab}><${Backdrop} names=${back} ind=${s.ind} />
    <header className="top"><${Face} look=${s.look} name=${s.name} s=${46} />
      <div className="grow"><h1>${s.biz}</h1><div className="row" style=${{ gap: 7, marginTop: 4 }}><span className="lv">Lv ${s.level}</span><div className="grow"><${Bar} v=${s.xp / xpNeed(s.level)} fill="linear-gradient(90deg,#F08FA8,#FFC48F)" label="Shop level progress" /></div></div></div>
      <div className="pill" aria-label=${s.coins + ' coins'}><${Coin} n=${s.coins} /></div>
      <button className=${'pill' + (s.energy < 15 ? ' low' : '')} aria-label=${s.energy + ' energy. Open energy options'} onClick=${() => act('energy')}><i className="bolt"><${Icon} n="lightning" s=${19} /></i>${s.energy}</button></header>
    ${net.offline && html`<div className="signal" role="status">${net.frozen() ? 'Paused until you are back online' : 'Reconnecting. Keep playing'}</div>`}
    ${tab === 'shop' && html`<${ShopTab} s=${s} go=${go} />`}${tab === 'market' && html`<${MarketTab} s=${s} cat=${cat} setCat=${setCat} go=${go} />`}${tab === 'feed' && html`<${FeedTab} s=${s} />`}${tab === 'life' && html`<${LifeTab} s=${s} />`}
    <nav aria-label="Main">${TABS.map(([k, l, i]) => html`<button key=${k} aria-current=${tab === k ? 'page' : null} onClick=${() => go(k)}><${Icon} n=${i} s=${28} />${l}${k === 'feed' && tab !== 'feed' && s.unread > 0 && html`<b>${s.unread > 9 ? '9+' : s.unread}</b>`}${k === 'life' && ready && html`<b>!</b>`}</button>`)}</nav>
    <div aria-live="polite">${s.toast && html`<div key=${s.toast.id} className="toast"><${Icon} n=${s.toast.icon} s=${22} />${s.toast.text}</div>`}</div>
    ${s.modal && html`<${Sheet} key=${s.modal.k} s=${s} go=${go} />`}
  </main></div>`;
}
const useNet = () => useSyncExternalStore(f => { net.subs.add(f); return () => net.subs.delete(f); }, () => net.v || 0);
const App = () => {
  const s = useGame(); useNet();
  if (net.on && net.stage !== 'play') return net.stage === 'login' || net.stage === 'newpass' ? html`<${Login} key=${net.stage} />` : net.stage === 'new' ? html`<${Intro} />` : html`<${Wait} />`;
  return s ? html`<${Game} key=${s.id} s=${view(s)} />` : html`<${Intro} />`;
};

const start = data => {
  let g = data && data.s;
  if (data) { store.tab = data.tab; store.draft = data.draft; store.mute = !!data.mute; }
  market.start(() => store.s, act);
  if (net.on) net.boot();
  else {
    if (!g && !store.draft) { try { g = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} }
    store.s = migrate(g);
  }
  ReactDOM.createRoot(document.getElementById('root')).render(html`<${App} />`);
  let last = performance.now(), owed = 0, beat = 0;
  setInterval(() => {
    const now = performance.now(); owed = Math.min(1, owed + (now - last) / 1000); last = now;
    if (!store.s || document.hidden || (net.on && (net.stage !== 'play' || net.frozen()))) { owed = 0; return; }
    for (; owed >= TICK; owed -= TICK) { act('tick', { dt: TICK, inShop: (store.tab || 'shop') === 'shop' }); if (market.tick && !store.s.modal) market.tick(TICK); }
    if (++beat % 24 === 0) store.save();
    if (net.on && beat % 48 === 0 && !net.offline) net.sync();
  }, 250);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { store.save(); if (net.on && store.s && !net.offline) net.sync(); } });
};
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ s: store.s, tab: store.tab, draft: store.draft, mute: store.mute }));
if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
