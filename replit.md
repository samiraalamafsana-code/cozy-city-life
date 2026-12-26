# Cozy city life

A phone game: Node + Express server, plain JavaScript screens, Supabase for login and data. It is finished and tested.

**For Replit Agent**
- Do not rewrite, restructure or add a build step. Run `npm install`, then `npm start` (port 5000).
- Do not create a Replit database. The game uses the owner's own Supabase project.
- Secrets needed: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`. Without them the game runs in solo mode.
- Visit `/setup` to see what is missing.
- `public/game.js` holds the rules and is run by both the phone and the server. Never use `Math.random()` or the clock inside its rules, or the two will disagree.
- Never change coins anywhere except in `public/game.js`. Never send the secret key to the browser.
- Pictures go in `public/images`. `/images.html` lists every file name.
