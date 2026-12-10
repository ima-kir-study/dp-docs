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

### API expected by the frontend
The frontend calls the backend through `/api` (the prefix is removed by the proxy). Errors are read from the standard FastAPI body `{"detail": "..."}`: a string `detail` in Russian is shown to the user as is, default English messages like `Not Found` are replaced with a generic text by status code.

`POST /documents/analyze` — `multipart/form-data` with `file` and `dictionary` (phrases separated by `\n`, may be empty):
```json
{
  "document_id": "8f3c2b1e-...",
  "filename": "contract.docx",
  "expires_at": "2026-12-10T19:00:00Z",
  "warnings": ["Обработан только доступный текст, изображения не проверялись"],
  "text": "Контактное лицо: Иванов Иван Иванович\nEmail: ivanov@example.com",
  "findings": [
    {
      "id": "finding_001",
      "category": "email",
      "value": "ivanov@example.com",
      "label": "[EMAIL]",
      "context": "Email: ivanov@example.com",
      "location": "Абзац 2",
      "start": 45,
      "end": 63
    }
  ]
}
```
- `category`: `email`, `phone`, `person`, `password`, `token`, `confidential`.
- `location` is a ready-to-show string: `Абзац 3`, `Таблица 1, ячейка 2:1`, `Страница 2`.
- `start` / `end` are offsets of the value in `text`. Optional: without them the text preview is shown without highlighting.
- `expires_at` and `warnings` are optional.

`POST /documents/{document_id}/mask`:
```json
{ "selected_finding_ids": ["finding_001", "finding_003"] }
```
Response:
```json
{
  "document_id": "8f3c2b1e-...",
  "filename": "contract_masked.docx",
  "total_findings": 5,
  "applied": 4,
  "by_category": { "email": 2, "password": 1, "confidential": 1 }
}
```

`GET /documents/{document_id}/download` — the processed file; the name is taken from `Content-Disposition` or from `filename` of the mask response.

`DELETE /documents/{document_id}` — any 2xx status. `404` and `410` are treated as "document expired".
