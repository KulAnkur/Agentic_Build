# Agentic Build

A small build-pipeline dashboard used to demonstrate a fully working Cloud Agent
development environment end to end. It is a self-contained Node.js + TypeScript
application with an Express JSON API and a modern single-page dashboard — no
databases or external services required.

## Stack

- **Runtime:** Node.js 20+ (developed on Node 22)
- **Backend:** Express 4 (TypeScript, ESM)
- **Frontend:** static SPA (vanilla JS + modern CSS) served by Express
- **Tests:** Vitest + Supertest
- **Lint:** ESLint 9 (flat config) + typescript-eslint

## Getting started

```bash
npm ci        # install dependencies (uses the committed lockfile)
npm run dev   # start the dev server with hot reload on http://localhost:3000
```

Then open http://localhost:3000 to use the dashboard: queue a pipeline, run it,
and watch the stages (Checkout → Install → Build → Test → Deploy) progress.

> Tip: include the word `fail` in a pipeline name to watch it fail at the Test
> stage — handy for exercising the failure path.

## Scripts

| Command             | Description                                    |
| ------------------- | ---------------------------------------------- |
| `npm run dev`       | Dev server with hot reload (`tsx watch`)       |
| `npm run build`     | Type-check and compile TypeScript to `dist/`   |
| `npm start`         | Run the compiled server from `dist/`           |
| `npm run typecheck` | Type-check without emitting                     |
| `npm run lint`      | Lint the project with ESLint                    |
| `npm test`          | Run the Vitest suite once                       |

## API

| Method | Path                  | Description                          |
| ------ | --------------------- | ------------------------------------ |
| GET    | `/api/health`         | Liveness + uptime                    |
| GET    | `/api/builds`         | List all pipelines                   |
| POST   | `/api/builds`         | Create a pipeline (`{ name, branch }`) |
| GET    | `/api/builds/:id`     | Fetch a single pipeline              |
| POST   | `/api/builds/:id/run` | Start a queued pipeline              |

## Configuration

| Env var         | Default   | Description                          |
| --------------- | --------- | ------------------------------------ |
| `PORT`          | `3000`    | HTTP port                            |
| `HOST`          | `0.0.0.0` | Bind address                         |
| `BUILD_TICK_MS` | `900`     | How often running pipelines advance  |

## Cloud Agent environment

The Cloud Agent development environment is configured in
[`.cursor/environment.json`](.cursor/environment.json): `install` runs `npm ci`
and the dev server runs as a persistent terminal on port 3000.
