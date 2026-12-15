# Setup Guide

This guide covers configuration and local operation of CEiVoice. For a project overview, see the [main README](../README.md).

## Prerequisites

- Git and a recent Docker Engine/Desktop installation using Linux containers, with Docker Compose v2 supporting `--wait`.
- Internet access for image/model downloads, MongoDB Atlas, Google sign-in, and Gmail.
- Enough disk space and memory for the application and both Ollama models. The model files alone take roughly 2.2 GB; CPU inference also needs available RAM. No GPU is required.
- An Atlas database, a Google web OAuth client, and a Gmail account that supports app passwords.
- For native development only: Node.js 24 or Node.js 22.15+ on the 22.x line, npm, and Ollama.

Use a separate development database and test recipients. The current setup is for local use; ticket operations can write data and send real emails.

## 1. Configure environment files

Clone the repository as shown in the README. From the repository root, copy these files if they do not already exist:

```powershell
Copy-Item .env.example .env
Copy-Item backend/.env.example backend/.env
```

Use `cp` on POSIX shells. Keep real credentials out of Git. Both templates are trackable; real `.env` variants are ignored and excluded from application images.

### Root `.env`: frontend build input

Set `VITE_GOOGLE_CLIENT_ID` to your Google web client ID, replacing the template placeholder. Compose requires this variable, and Vite embeds it into the frontend build. It is public configuration, not a client secret. Never put secrets in `VITE_` variables.

### Backend `.env`: runtime settings

Use [backend/.env.example](../backend/.env.example) as the complete template:

| Settings | Configuration |
| --- | --- |
| `MONGO_URI` | Atlas Drivers URI with the application database name. |
| `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET` | Two separate, long random signing secrets. |
| `ACCESS_TOKEN_EXPIRY`, `REFRESH_TOKEN_EXPIRY` | Keep the template values `15m` and `7d`, matching current cookie lifetimes. |
| `GOOGLE_CLIENT_ID` | The same Google client ID used in the root `.env`. |
| `EMAIL_USER`, `EMAIL_PASS` | Gmail sending address and app password. |
| `NODE_ENV`, `PORT`, `FRONTEND_URL` | Template values are `development`, `50001`, and `http://localhost:5173`; see native port requirements below. |
| `OLLAMA_HOST` | Native default `http://localhost:11434`. Compose overrides this to `http://ollama:11434`. |
| `OLLAMA_MODEL`, `OLLAMA_EMBEDDING_MODEL` | Defaults: `llama3.2` and `nomic-embed-text`. |
| `ATLAS_VECTOR_INDEX` | Default `ticket_vector_index`; must match the created index. |
| `RELATED_TICKETS_LIMIT`, `RELATED_TICKETS_THRESHOLD` | Defaults: `3` related tickets and Atlas score threshold `0.8`. |
| `DISABLE_RATE_LIMIT` | Leave `false` normally. Bypass works only in explicit development/test mode. |

Generate each signing secret independently with a cryptographic generator. If Node is installed, run this command twice and put each result into the appropriate secret setting:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Compose deliberately overrides `NODE_ENV=development`, `PORT=50001`, `FRONTEND_URL=http://localhost:5173`, and `OLLAMA_HOST=http://ollama:11434`. Other backend values come from `backend/.env`. A service's `env_file` does not supply the frontend build argument; that comes from the root environment.

## 2. Configure MongoDB Atlas

1. Create or select a running cluster and a dedicated development database.
2. Create a database user with access to that database.
3. Add your machine's public egress IP to Atlas Network Access. Update it after a network/VPN change rather than allowing every IP by default.
4. Copy the connection string from **Connect ? Drivers** into `MONGO_URI`. Include the database name and URL-encode reserved characters in credentials.

Atlas is external to Docker Compose. A plain local MongoDB instance can store documents, but it does not replace the configured Atlas Vector Search setup.

### Vector Search index

Create the `tickets` collection in the intended database if it does not exist. Create a **Vector Search** index named `ticket_vector_index`:

```json
{
  "fields": [
    {
      "type": "vector",
      "path": "embedding",
      "numDimensions": 768,
      "similarity": "cosine"
    },
    {
      "type": "filter",
      "path": "status"
    }
  ]
}
```

Wait until it is queryable. The `status` filter is needed because only drafts are searched. The 768 dimensions match the default embedding model; changing models requires a compatible index and rebuilding stored embeddings. The threshold uses an Atlas score, not a raw cosine percentage. See the [existing vector-search guide](../backend/docs/atlas-vector-search.md#2-create-the-atlas-vector-search-index) for index setup details.

## 3. Configure Google sign-in and Gmail

### Google sign-in

Create an OAuth client of type **Web application** in Google Cloud and configure consent/test-user access as needed. Add `http://localhost` and `http://localhost:5173` as authorized JavaScript origins. Add the exact origin separately if using another hostname or port.

Set its ID in both root `VITE_GOOGLE_CLIENT_ID` and backend `GOOGLE_CLIENT_ID`. The app uses Google's browser credential callback, not a backend redirect callback. Follow [Google's client setup guide](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid) if needed.

### Gmail

The existing Nodemailer service uses Gmail account credentials. Set `EMAIL_USER` to the sending account and `EMAIL_PASS` to an app password. App passwords require 2-Step Verification and may be unavailable under some account policies; see [Google's app-password instructions](https://support.google.com/accounts/answer/185833).

Use a dedicated demo sender and test recipients. Confirmation and selected status updates send actual messages. If delivery fails after a database write, inspect the ticket before retrying to avoid duplicates.

## 4. Start with Docker Compose

Run from the repository root after configuring both environment files:

```sh
docker compose up -d --wait ollama
docker compose exec ollama ollama pull llama3.2
docker compose exec ollama ollama pull nomic-embed-text
docker compose up -d --build
```

The first command waits for Ollama health. Pulls initialize the models in the container's persistent volume; native host models are separate. Model downloads may take several minutes. If you select other model names in the backend configuration, pull those instead.

Root Google configuration must be present even when starting only Ollama because Compose resolves the complete file. Ollama health confirms that the service responds, not that required models are installed.

Open **http://localhost:5173**. Only the frontend is published, on loopback port 5173. Backend port 50001 and Ollama port 11434 stay inside the Compose network. No native Node.js or Ollama installation is needed for this mode.

### Check status and logs

```sh
docker compose ps
docker compose logs --tail=100 backend
docker compose logs --tail=100 frontend
docker compose logs --tail=100 ollama
docker compose exec ollama ollama list
```

Backend startup waits for Ollama health, then connects to Atlas before listening. Frontend startup waits for backend health. The proxied health URL is http://localhost:5173/api/v1/health; it returns `{"status":"ok"}` and is a basic process check, not a complete external-service check.

To try CPU inference without creating a ticket or sending email:

```sh
docker compose exec ollama ollama run llama3.2 "Reply with only READY."
```

Redact credentials and personal data before sharing logs. Avoid posting full resolved Compose configuration, which may contain credentials.

### Rebuild, stop, and persistent storage

After changing application source, rebuild the affected service. After changing the Google client ID, rebuild the frontend; changing backend runtime settings cannot update a compiled browser bundle.

```sh
docker compose up -d --build frontend backend
docker compose stop
# Resume after stopping:
docker compose up -d
```

To remove this stack's containers/network while preserving downloaded models:

```sh
docker compose down
```

Compose creates and manages `ceivoice-ollama-models`, mounted at `/root/.ollama`. No manual volume creation is required. **Adding `--volumes` or `-v` to shutdown removes the model volume**, so only do that if you intend to download the models again. Atlas data is external; this volume does not contain or back up application records.

## 5. Provision an administrator and scopes

There is no default administrator password or automatic seed script. Once the app is running:

1. Sign up a dedicated account.
2. Have the database owner set that account's User `role` to `admin` in the development database. Signup itself always creates a `user` account.
3. Sign in again and open the staff-management page.
4. Create scopes, and promote existing registered accounts to assignees with appropriate scope membership.

Set up scopes and assignees before trying AI-assisted ticket intake so the model has useful category and staff context.

## Native development alternative

Stop the Compose frontend to free port 5173. Use the same Atlas, Google, and Gmail configuration, plus supported Node.js/npm and local Ollama.

### Configure ports and frontend input

Create `frontend/.env.local` with the same public `VITE_GOOGLE_CLIENT_ID` value as your configured root `.env`. Vite reads its own environment directory; it does not read the Compose root file automatically.

In `backend/.env`, set:

```dotenv
NODE_ENV=development
PORT=5001
FRONTEND_URL=http://localhost:5173
OLLAMA_HOST=http://localhost:11434
```

The `PORT=5001` override is important: [Vite's development proxy](../frontend/vite.config.js) targets 5001, while the backend defaults/template use 50001. Compose overrides its backend to 50001, so this native setting does not change Docker networking.

### Start Ollama and both applications

Start the native Ollama application, or run `ollama serve` if it is not already running. Then download the models:

```sh
ollama pull llama3.2
ollama pull nomic-embed-text
```

From the root, start the backend in one terminal:

```sh
cd backend
npm ci
npm run dev
```

From the root, start Vite in a second terminal:

```sh
cd frontend
npm ci
npm run dev -- --port 5173 --strictPort
```

Open http://localhost:5173. Native ports are Vite 5173, Express 5001, and Ollama 11434. The frontend and backend have separate package manifests; no root dependency installation is required. `npm run build` in `frontend/` produces static assets, but `vite preview` is not configured as the integrated API proxy.

## Troubleshooting

| Problem | What to check |
| --- | --- |
| Missing Google build variable | Configure the root `.env`; replace the template placeholder with a real client ID. Compose rejects an empty value. |
| Google sign-in fails | Match frontend/backend IDs, authorized browser origin, and consent/test users. Rebuild the frontend after changing the build input. |
| Atlas `querySrv ENOTFOUND` | Confirm the cluster exists and is running, copy its current Drivers URI, and check DNS/SRV resolution. This failure happens before authentication. |
| Atlas authentication failure or timeout | Check database-user credentials, URI encoding/database name, IP allowlist, outbound connectivity, and cluster status. |
| Missing models | Pull both models inside container Ollama for Docker mode; host Ollama has separate storage. |
| No related-ticket recommendations | Check embedding model, background logs, index name, queryable state, dimensions, and the `status` filter field. |
| Port 5173 already in use | Stop the other Vite/Compose frontend instance. Changing the browser port also requires matching Google origins and frontend configuration. |
| Backend unhealthy or frontend waiting | Inspect backend/Ollama logs. Backend must reach Atlas; Ollama health alone does not mean models are installed. |
| Nginx `502` | Check backend health and internal port 50001, network membership, and the `backend` service name. |
| Native API requests fail | Confirm the backend uses port 5001 to match the Vite proxy. |
| Slow CPU inference or proxy timeout | Check Docker memory/CPU allocation and Ollama logs. Nginx has no custom long-inference timeout; long requests may need timeout tuning. |
| Local login cookies missing | Use the intended development mode and consistent `localhost` origin; secure cookies outside development require HTTPS. |
| Email request fails after a ticket was saved | Check Gmail/app-password settings and inspect saved data before retrying. |
| Requests return `429` | Normal page requests and health polling share the global rate limit. Wait for the window to reset; bypass is available only for explicit local development/test mode. |
