/* Every picture slot in the game. Drop a file with the right name into public/images and it appears.
   .jpg, .jpeg, .png and .webp all work. A missing picture falls back to a simple icon. */
const STYLE = 'Realistic soft 3D render, warm luxury lifestyle game art, golden evening light, soft shadows, cream, brass and walnut tones. No text, no logos.';
const ROOM = 'Tall portrait 1080 x 1920. Keep the interesting part between 15% and 50% from the top; the lower half is plain floor, because buttons sit there. Empty of people.';
const CUT = 'Single object, centred, transparent background, square 600 x 600.';
const SLOTS = [];
{
  const add = (group, must, name, ext, title, want) => SLOTS.push({ group, must, name, file: name + ext, title, prompt: want + ' ' + STYLE });
  const rooms = { cafe: 'cozy café interior with a marble counter, espresso machine, cake display and a big window onto a city at dusk', boutique: 'fashion boutique interior with a marble counter, brass clothes rails, a pink plaster wall and a big window onto a city at dusk', studio: 'interior design studio with fabric swatches, a large work table, sample chairs, lamps and a big window onto a city at dusk', agency: 'creative marketing agency office with a meeting table, screens, a sofa and a big window onto a city at dusk' };
  for (const k in rooms) add('Shops', true, 'shop-' + k, '.jpg', INDUSTRIES[k].name, `A ${rooms[k]}. ${ROOM}`);
  ['small sunny studio apartment with a neat bed and one window', 'one-bedroom apartment with a nicer bed, curtains and a wider window', 'garden loft bedroom with high ceilings, plants and tall arched windows', 'luxury skyline penthouse bedroom with floor-to-ceiling windows over a city at night'].forEach((d, i) => add('Homes', true, slot('home', HOMES[i].name), '.jpg', HOMES[i].name, `A ${d}. ${ROOM}`));
  for (const k in INDUSTRIES) INDUSTRIES[k].items.forEach(it => add(INDUSTRIES[k].name + ' items', true, slot('item', it[1]), '.png', it[1], `${{ 'Room makeover': 'A miniature styled living room', 'Social post': 'A phone showing a photo post with a heart', 'Logo pack': 'Embossed logo cards and a pen', 'Photo shoot': 'A camera on a tripod with a softbox', 'Video ad': 'A film clapperboard and a small camera', 'Brand launch': 'A small gift-wrapped rocket on a launch stand' }[it[1]] || it[1]}. ${CUT}`));
  ['a woman with long brown hair', 'a woman with natural curly black hair', 'a woman in a hijab', 'a man with short ginger hair', 'a woman with a dark hair bun', 'a man with a fade haircut and a beard'].forEach((p, i) => {
    add('Player portraits', false, 'avatar-' + (i + 1), '.jpg', 'Portrait ' + (i + 1), `Friendly smiling portrait of ${p}, head and shoulders, square 400 x 400.`);
    add('Customers', false, 'customer-' + (i + 1), '.png', 'Customer ' + (i + 1), `Full-body standing ${p.slice(2)}, casual smart clothes, facing slightly left, transparent background, 500 x 1000.`);
  });
  add('Customers', false, 'customer-vip', '.png', 'VIP customer', 'Full-body elegant VIP shopper in a dark coat with gold details, facing slightly left, transparent background, 500 x 1000.');
  for (const c in MARKET) MARKET[c].items.forEach(it => add('City Market', false, slot(SLOT_OF[c], it.name), '.png', it.name, `${it.name}. ${CUT}`));
  LIFE.forEach(it => add('Home extras', false, slot('life', it.name), '.png', it.name, `${it.name}. ${CUT}`));
  add('Backgrounds', false, 'bg-market', '.jpg', 'City Market background', `A warm evening street market with small stalls and string lights. ${ROOM}`);
  add('Backgrounds', false, 'bg-citybuzz', '.jpg', 'CityBuzz background', `A rooftop terrace over a glowing city at dusk. ${ROOM}`);
  for (const k in rooms) add('Fully upgraded shops', false, `shop-${k}-luxe`, '.jpg', INDUSTRIES[k].name + ', upgraded', `The same ${rooms[k]}, now grander, with chandeliers, flowers and gold trim. ${ROOM}`);
}
const FOUND = {};
for (const f of (window.COZY || {}).images || []) FOUND[f.replace(/\.[^.]+$/, '').toLowerCase()] = 'images/' + encodeURIComponent(f);
const picture = name => FOUND[name] || null;
