# CEiVoice

CEiVoice is an AI-assisted support ticket system built as a third-year university group project. It gives users a place to report issues and helps administrators organize requests, assign staff, and follow progress.

Users describe their issue in plain language. AI turns the report into a structured draft for administrative review, while semantic search identifies related requests. Staff manage assigned tickets and communicate through public replies and internal notes.

## Features

- **AI-assisted intake:** generate ticket titles, summaries, categories, resolution steps, and suggested assignees.
- **Ticket management:** review drafts, assign and reassign staff, set deadlines, and update ticket status.
- **Role-based dashboards:** separate views for users, assignees, and administrators, with ticket lists and reporting charts.
- **Authentication:** email/password accounts and Google sign-in, with JWT authentication.
- **Communication:** public comments, internal staff notes, confirmation emails, and status notifications.
- **Related requests:** semantic similarity search and AI-assisted merge previews for related drafts.
- **Profiles and interface:** name, avatar, and password settings; light/dark themes; searchable ticket views and keyboard navigation.

## Technology Stack

| Area | Technologies |
| --- | --- |
| Frontend | React 19, Vite, React Router, Tailwind CSS, DaisyUI, Recharts |
| Backend | Node.js 24, Express 5 |
| Database | MongoDB Atlas, Mongoose, Atlas Vector Search |
| AI | Ollama, `llama3.2`, `nomic-embed-text` |
| Authentication | JWT, bcryptjs, Google Identity Services |
| Infrastructure | Docker, Docker Compose, Nginx |
| External integrations | Google sign-in, Gmail via Nodemailer |

## System Architecture

```mermaid
flowchart LR
    Browser[Browser - React SPA]
    subgraph Compose[Docker Compose network]
        Nginx[Nginx frontend]
        Backend[Express backend]
        Ollama[Ollama - CPU inference]
        Models[(Persistent model volume)]
        Nginx -->|API requests| Backend
        Backend -->|ollama:11434| Ollama
        Ollama --- Models
    end
    Atlas[(MongoDB Atlas and Vector Search)]
    Google[Google Identity Services]
    Gmail[Gmail]
    Browser <-->|localhost:5173| Nginx
    Browser <-->|Sign-in| Google
    Backend -->|Token verification| Google
    Backend --> Atlas
    Backend -->|Email notifications| Gmail
```

Nginx serves the compiled React application and forwards `/api/` requests to Express. The backend stores application data in Atlas and calls Ollama over the Compose network. Model files persist independently of the Ollama container.

## Ticket Workflow

```mermaid
flowchart LR
    Request[User submits an issue] --> Draft[AI-generated draft]
    Draft --> Review[Administrator reviews and assigns]
    Review --> New[New ticket]
    New --> Solving[Staff work on the issue]
    Solving --> Solved[Solved]
    Solving --> Failed[Failed]
```

Administrators check generated content before submitting tickets to staff. Assignees can reply, add internal notes, reassign work, and record the outcome. The diagram shows the main application flow rather than every permitted status change.

## AI Integration

**Ticket generation:** `llama3.2` produces structured ticket drafts from issue descriptions, using available categories and assignees as context. Generated content is reviewed by an administrator.

**Related-ticket search:** `nomic-embed-text` creates an embedding of the original issue. Atlas Vector Search compares it with other drafts and stores related-ticket recommendations for administrative review.

```mermaid
flowchart LR
    Issue[Original issue] --> Embedding[nomic-embed-text embedding]
    Embedding --> Search[Atlas Vector Search]
    Search --> Related[Related drafts and merge previews]
```

## Dockerization

The application runs as three services defined in [compose.yaml](compose.yaml):

- **Frontend:** a multi-stage build compiles React with Vite, then serves the output from an Nginx runtime image.
- **Backend:** a Node.js container installs production dependencies with `npm ci --omit=dev` and runs as the non-root `node` user.
- **Ollama:** the official container runs both models using CPU inference for portability.

Nginx handles static files, React Router fallback, and API reverse proxying. Compose service discovery connects Nginx to `backend:50001` and the backend to `ollama:11434`, without publishing those services to the host.

Health-based startup dependencies bring up Ollama before the backend and the backend before the frontend. A named volume, `ceivoice-ollama-models`, preserves downloaded models across container recreation.

Frontend Google configuration is supplied at build time; backend credentials and settings are supplied at runtime. Environment files and local dependencies are excluded from image build contexts. The current configuration is intended for local use and publishes only `127.0.0.1:5173`.

## Getting Started

Install Docker with Compose v2, then clone the repository and copy the configuration templates:

```sh
git clone https://github.com/Phyo-Arkar-Win/CEiVoice.git
cd CEiVoice
cp .env.example .env
cp backend/.env.example backend/.env
```

On PowerShell, use `Copy-Item` instead of `cp`. **Before starting, replace the template values and configure Atlas, Google sign-in, and Gmail using [the setup guide](docs/SETUP.md).** An administrator account also needs initial provisioning.

Initialize the models on the first run, then build and start the application:

```sh
docker compose up -d --wait ollama
docker compose exec ollama ollama pull llama3.2
docker compose exec ollama ollama pull nomic-embed-text
docker compose up -d --build
```

Open **http://localhost:5173**. See [docs/SETUP.md](docs/SETUP.md) for configuration details, native development, service operations, and troubleshooting.

## Future Work

- Complete and refine ticket merging, tracking, and status workflows.
- Move avatar storage to a cloud image service.
- Improve AI output validation, recovery, and recommendation quality.
- Strengthen authentication, session management, and ticket authorization.
- Expand automated testing and automate container image builds with GitHub Actions CI/CD.
- Add monitoring, centralized logging, and observability.
- Prepare cloud deployment with HTTPS.
- Explore Kubernetes orchestration as a later infrastructure exercise.

These are planned improvements, not features included in the current deployment.

## About the Project

CEiVoice is a third-year university group project covering frontend development, backend APIs, database integration, AI-assisted features, and containerized application setup. Our team's work is recorded in the [repository history](https://github.com/Phyo-Arkar-Win/CEiVoice/commits/main/).
