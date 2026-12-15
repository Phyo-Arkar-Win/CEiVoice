# CEiVoice backend

Use Node.js 24 LTS (recommended) or Node.js 22.15+ on the 22.x line, as declared
in `package.json`. No new dependencies are required for these fixes or tests.

Run commands from `backend/`: install with `npm ci`, copy `.env.example` to
`.env`, fill in credentials, then run `npm run dev` for development.

For production, supply the documented environment variables, set
`NODE_ENV=production`, and run `npm start`. Host environment variables take
precedence over `.env`. Database or HTTP binding failure exits unsuccessfully.

Configure MongoDB, separate JWT secrets and expiries, Google client ID, Gmail
credentials, and frontend origin. `JWT_SECRET` is unused. Production cookies
require HTTPS under the existing cookie policy; local HTTP uses development mode.

`OLLAMA_HOST` applies to generation and embeddings. `OLLAMA_MODEL` defaults to
`llama3.2`; `OLLAMA_EMBEDDING_MODEL` defaults to `nomic-embed-text`. Pull both
models on the Ollama server. `localhost` means the backend's own network namespace;
override the host when Ollama runs elsewhere. See [vector index setup](docs/atlas-vector-search.md).
Changing embedding models requires compatible index dimensions and rebuilding
existing vectors. Creation and editing embed the trimmed original issue.

Rate-limit bypass is honored only in explicit development/test mode. Production
and unspecified environments retain limits. Proxy trust and in-memory storage
are unchanged.

The unused `/api/v1/test` and `/api/v1/ai` HTTP routes were removed after checking
repository consumers. Functional AI services and ticket routes remain. External
scripts using the removed endpoints must switch to supported ticket routes.

`npm test` runs isolated regressions with mocked database, mail and OAuth calls
and local AI test servers. It never uses the real database or sends mail.
Startup failure tests run child processes with synthetic configuration.

Real `.env` variants, dependency directories, build output and coverage remain
ignored by Git; the example and nonsecret documentation are trackable.

Session lifecycle, Google linking, ticket permissions, tracking policy, avatar
storage, merge persistence and AI recovery remain separate audit work. No data
migration is required. Successful response fields are preserved except credentials.
