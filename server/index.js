/* Starts the game. Reads the three secrets from Replit > Secrets. */
const { createClient } = require('@supabase/supabase-js');
const { createApp } = require('./app.js');

const env = k => (process.env[k] || '').trim();
const url = env('SUPABASE_URL').replace(/\/+$/, '').replace(/\/rest\/v1$/, ''), open = env('SUPABASE_PUBLISHABLE_KEY'), secret = env('SUPABASE_SECRET_KEY');
const missing = [!url && 'SUPABASE_URL', !open && 'SUPABASE_PUBLISHABLE_KEY', !secret && 'SUPABASE_SECRET_KEY'].filter(Boolean);
// The secret key must never be sent to phones. Refuse to start online play if the two were swapped.
const roleOf = k => { try { return JSON.parse(Buffer.from(k.split('.')[1], 'base64url')).role; } catch { return ''; } };
if (open.startsWith('sb_secret_') || roleOf(open) === 'service_role') missing.push('SUPABASE_PUBLISHABLE_KEY (you pasted the secret key here by mistake)');

const db = missing.length ? null : createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
const app = createApp({
  missing,
  publicConfig: { url, key: open },
  rpc: async (name, args) => { const { data, error } = await db.rpc(name, args); if (error) throw new Error(error.message); return data; },
  whoIs: async token => { const { data, error } = await db.auth.getUser(token); return error || !data.user ? null : data.user.id; },
  forget: async id => { const { error } = await db.auth.admin.deleteUser(id); if (error) throw new Error(error.message); },
});
const port = process.env.PORT || 5000;
app.listen(port, '0.0.0.0', () => console.log(missing.length ? `Running in solo mode. Still needed: ${missing.join(', ')}` : `Cozy city life is online on port ${port}`));
