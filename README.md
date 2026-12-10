# DPdocs
## Development
```sh
cp .env.example .env
make dev
```

## Frontend
Web interface: React + TypeScript + Vite. In Docker it is served by nginx on `FRONTEND_PORT` (default `46214`), requests to `/api/*` are proxied to the backend.

Open http://localhost:46214 after `make dev`.

### Local development
Requires Node.js 24+.
```sh
cd frontend
npm install
npm run dev        # http://localhost:5173, /api is proxied to http://localhost:49558
npm run dev:mock   # works without backend, uses built-in test data
```
In mock mode a file with `scan` in its name returns the "no text layer" error, and a file with `empty` in its name returns no findings.

Backend address for `npm run dev` can be changed with `BACKEND_URL=http://host:port npm run dev`.

### Checks
```sh
npm run lint
npm test
npm run build
```
