[![Netlify Status](https://api.netlify.com/api/v1/badges/e8efb34e-28f0-434a-a7ad-2c3beb3b9b45/deploy-status)](https://app.netlify.com/sites/ilmente/deploys)

# [ilmente.com](https://ilmente.com)

My personal website, pretending to be a 90s desktop. Every file on the desktop has its own URL.

## Run it

Needs Node 26 (see `.nvmrc`).

```bash
nvm use            # switch to Node 26
npm install
```

| Command          | What it does                                                          |
| ---------------- | --------------------------------------------------------------------- |
| `npm run dev`    | The one server to work with, on http://localhost:5173 (see below)     |
| `npm run build`  | Production build in `dist/`: one HTML file per URL, sitemap, 404 page |
| `npm test`       | Unit tests (`npm run test:watch` to keep them running)                |
| `npm run check`  | TypeScript type check                                                 |
| `npm run lint`   | Biome lint and format check (`npm run format` fixes)                  |
| `npm run verify` | All of the above before a push: check, lint, test, build              |
| `npm run host`   | Thrust Issues' room app, from source (needs Rust; docs/adr/0019)      |

### One server

`npm run dev` is the only server used while working on the site. It runs the source as it is and
rebuilds whatever changes, by itself.

The site that goes online is not a server of ours: the host runs `npm run build` and serves the
files in `dist/` as they are ([0011](docs/adr/0011-hosting.md)). `npm run preview` shows that same
`dist/` on http://localhost:4173, for the rare time the built pages themselves need a look (the
404 page, a prerendered page's HTML). It only mirrors the last build: it rebuilds nothing, so it
is never the place to check a change.

## How it is built

Decisions and their reasons are in [`docs/adr/`](docs/adr/README.md). Start there.
