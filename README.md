# flowmind-reasoning-path

- `index.html`: reasoning-path demo
- `console.html`: AutoResearch console (campaign fleet, live drill-down, results, usage, access)

The console is a Vite front end plus one API function (`api/index.js` → `server/`) backed by Postgres.
People sign in with Google; the agent service fills it through a token-authenticated ingest API.
Design and wire format: [docs/DATA_CONTRACT.md](docs/DATA_CONTRACT.md).

## Run locally

Needs Node 20.12+ and a Postgres database.

```bash
docker run -d --name ar-pg -e POSTGRES_USER=ar -e POSTGRES_PASSWORD=ar -e POSTGRES_DB=ar -p 5432:5432 postgres:16
cp .env.example .env      # set SESSION_SECRET, OPERATOR_EMAILS=<you>, AUTH_DEV_LOGIN=1
npm install
npm run dev               # API on :8787, Vite on :5173 → open http://localhost:5173/console.html
```

With `AUTH_DEV_LOGIN=1` the sign-in page offers a development sign-in, so Google credentials are optional locally.
To see live data without a real agent: sign in, create an **agent** token under Access → Tokens, then

```bash
node cli/autoresearch.js login --url http://localhost:5173 --token art_… --profile agent
node cli/autoresearch.js agent simulate --profile agent
```

## Deploy to Vercel

1. Import the repository in Vercel (framework preset: Vite; `vercel.json` sets the rest).
2. Add a Postgres database (Vercel Marketplace → Neon, or any Postgres) and expose its pooled URL as `DATABASE_URL`.
3. In Google Cloud Console → APIs & Services → Credentials, create an OAuth client (Web application) with the
   authorised redirect URI `https://<your-domain>/api/auth/google/callback`.
4. Set environment variables: `DATABASE_URL`, `SESSION_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
   `APP_URL=https://<your-domain>`, `OPERATOR_EMAILS=<your Google email>`; optionally `ALLOWED_EMAIL_DOMAINS`, `LAB_NAME`, `LAB_SLOTS`.
5. Deploy. The schema is created on the first request. Until the variables are set, the console shows a checklist of what is missing.

Do not set `AUTH_DEV_LOGIN` in production; it is ignored there anyway.

## Static demo

A read-only copy of the console that runs from any static host, with no Postgres, no API and no sign-in. It shows a frozen snapshot of the campaigns in your database.

```bash
npm run demo:export    # reads DATABASE_URL from .env; writes public/demo/state.json, meta.json and campaigns/<id>.json
npm run build:demo     # builds dist-demo/ (index.html opens the console)
npx vite preview --outDir dist-demo      # or: cd dist-demo && python3 -m http.server
```

- **The snapshot publishes campaign content**: goals, papers, patches, agent messages, review and ledger text, spend. Committing `public/demo/` to a public repository or deploying `dist-demo/` makes all of it public. Export only from a database whose campaigns may be shown.
- The exporter builds the payloads with the same server modules as the API (as an operator sees them), then removes everything about people and access: one neutral identity (`demo`, a viewer), no tokens, sessions, audit rows, enrollments or command queue. It then scans every exported string for local paths, email addresses, tokens and keys and exits non-zero on any hit, listing file, JSON path and an excerpt. The files are still written so you can inspect them; do not commit a snapshot whose scan failed.
- In the demo build (`VITE_DEMO=1`, set by `vite.demo.config.js`) the store reads `./demo/*.json` by relative URL, does not poll, and refuses every write before any request is made. Write controls stay visible and disabled ("Disabled in the demo"). Replay works: it runs entirely in the browser.
- `dist-demo/` uses relative asset paths and hash routing, so it works under any sub-path. It loads nothing from another origin: the web-font link is dropped (system fonts are used) and the KaTeX fonts are bundled.
- The normal build (`npm run build`) does not include `public/` or the demo code paths.

## Onboarding and manual

The console teaches itself: a first-visit welcome, one guided tour per page (driver.js, themed in `console.css`), a Help menu in the navigation, and a user manual at `#manual`. Tours and manual exist in English and Simplified Chinese; the rest of the interface is English. What a person has seen, and their language, are kept in `localStorage` (`ar-tour-seen:<user id>:<page key>`, `ar-lang`); nothing is stored on the server.

- **Add a tour step.** Put `data-tour="name"` on the element, add `step('page_v1.name', { anchor: 'name' })` to the tour in `src/console/tours/registry.js`, and write `page_v1.name.title` and `.body` in `src/console/tours/copy.js` for every language. A step whose anchor is not on screen is skipped, so a panel that only some campaigns have is safe to point at. When a tour's content changes, bump its key (`result_v1` → `result_v2`) so people who saw the old one are offered the new one.
- **Add a tour.** Add an entry to `TOURS` (with the `sources` files that hold its anchors) and mount `<PageTour pageKey="…"/>` and `<TourButton pageKey="…"/>` on the page.
- **Add a manual page.** Write `docs/manual/<slug>.md` and `docs/manual/<slug>.zh-CN.md` (same headings, a single `# ` title, 150–450 words) and list the slug in a section of `docs/manual/meta.json`. Link between pages with `[text](other-slug)` or `[text](other-slug#heading-anchor)`. Formulas and tables work as in a delivered paper.
- **Link from the UI.** `<ManualLink to="slug" />` renders the small "?" that opens that page.
- **Add a language.** Add it to `LANGS` and `COPY` in `copy.js`, add `<slug>.<lang>.md` files, a title per section in `meta.json`, and a button in `LangSwitch`.

`npm test` checks that every copy key and manual page exists in every language, that every tour anchor is in the source of its page, that `meta.json` lists exactly the files present, and that no manual link points at a missing page or heading.
