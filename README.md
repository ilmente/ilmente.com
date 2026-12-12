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
| `npm run dev`    | Dev server with hot reload, on http://localhost:5173                  |
| `npm run build`  | Production build in `dist/`: one HTML file per URL, sitemap, 404 page |
| `npm start`      | Serves `dist/` like production, on http://localhost:4173              |
| `npm run prod`   | `build` + `start` in one go                                           |
| `npm test`       | Unit tests (`npm run test:watch` to keep them running)                |
| `npm run check`  | TypeScript type check                                                 |
| `npm run lint`   | Biome lint and format check (`npm run format` fixes)                  |
| `npm run verify` | Everything CI runs: check, lint, test, build                          |

## How it is built

Decisions and their reasons are in [`docs/adr/`](docs/adr/README.md). Start there.
