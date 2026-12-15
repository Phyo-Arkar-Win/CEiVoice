# Project Map — CEiVoice

## Overview

High-level description: CEiVoice is a two-part web application with a Node.js/Express backend and a React + Vite frontend. The backend provides REST APIs for ticketing, users, assignees, history logs, email notifications, and integrations (e.g., Ollama). The frontend is a React app using Vite and Tailwind for UI, with pages for Admin, Assignee, and User flows.

## Architecture

- Backend: `backend/` — Express server, MongoDB (Mongoose) models, controllers, routes, services, and middleware.
- Frontend: `frontend/` — Vite + React app, `src/` contains components, pages, context, and API wrappers.

## Key Areas (for an external AI to inspect)

- API surface: `backend/routes/` — route definitions (map endpoints to controllers).
- Business logic: `backend/controllers/` — request handling and orchestration.
- Data models: `backend/models/` — Mongoose schemas (ticket, user, scope, history-log, comment).
- Services & integrations: `backend/services/` and `backend/services/ollama.service.js` — external integrations and email helpers.
- Middleware: `backend/middlewares/` — auth and rate limiting logic.
- Frontend pages: `frontend/src/pages/` — Admin, Assignee, User pages and flows.
- Frontend components: `frontend/src/components/` — shared UI (Navbars, ProtectedRoute, etc.).
- Frontend API client: `frontend/src/api/axios.js` — configured axios wrapper used by the UI.

## Important Files & What They Do

- `backend/server.js` — backend entry (starts Express server; uses `config/db.js` to connect to MongoDB).
- `backend/app.js` — Express app setup (middleware, routes) if present.
- `backend/config/db.js` — database connection setup.
- `backend/routes/*.js` — routes grouped by feature (auth, ticket, user, assignee, history-log, ollama).
- `frontend/src/main.jsx` and `frontend/src/App.jsx` — frontend entry and route mount points.
- `frontend/index.html` & `vite.config.js` — Vite dev server config.

## Environment & Secrets

Typical environment variables (check `.env` / deployment config):

- `PORT` — backend port
- `MONGO_URI` — MongoDB connection string
- `JWT_SECRET` — JWT signing secret
- `OLLAMA_API_KEY` (or similar) — API key for Ollama integration

## Dev & Run Commands

From project root:

- Backend (development):
  - `cd backend && npm install && npm run dev` (uses `nodemon server.js`).
- Frontend (development):
  - `cd frontend && npm install && npm run dev` (Vite dev server).

## Where to Start for Common Tasks

- Generate API docs: parse `backend/routes/` and `backend/controllers/` to extract endpoints, parameters, and responses.
- Extract data model definitions: read `backend/models/*.js` for schema, types, and relationships.
- Add tests: create tests against `backend/controllers/` and `frontend/src/api/axios.js`.
- Build RAG / embeddings: inspect `backend/services/ollama.service.js` to see how Ollama is used, then add an indexing pipeline.

## Notes for an External AI

- Focus first on `backend/routes/` to learn the public API surface, then on `backend/models/` to learn data shapes.
- Use `frontend/src/api/axios.js` to understand how the frontend authenticates and calls the backend.
- Authentication flows live in `backend/controllers/auth.controller.js` and `backend/middlewares/auth.middleware.js`.

---

File created to help describe the project to external tools and humans.
