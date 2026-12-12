# FrontApp — 3D Portfolio & Dockerized Node.js App

A zero-dependency Node.js web application featuring an interactive **3D Portfolio** built with native HTML5 Canvas 3D & CSS 3D transforms, a lightweight REST API with persistent storage, unit tests via `node:test`, and a complete Docker + PostgreSQL Compose setup.

## Highlights

- **Interactive 3D Frontend (`public/`):** Native Canvas 3D hero stage with drag-to-orbit inertia, 3 switchable geometries (`Lattice`, `Torus Knot`, `Cube Matrix`), ambient starfield, CSS 3D tilt project cards, and reduced-motion accessibility support.
- **Zero-Dependency Backend (`src/`):** Built on Node.js 22 native modules (`http`, `fs/promises`, `crypto`, `path`) with safe static file serving, graceful `SIGTERM`/`SIGINT` shutdown, and health checks.
- **Production-Style Docker Setup:** Non-root `node:22-alpine` image, `.dockerignore`, named persistent volumes, and multi-service `docker-compose.yml` running **app + PostgreSQL** with health-gated startup.
- **Safe Environment Handling:** Template `.env.example` committed with placeholders only; `.env` is excluded from both Git (`.gitignore`) and Docker build context (`.dockerignore`).

## Project Structure

```text
.
├── public/
│   ├── index.html          # Portfolio layout and interactive sections
│   ├── styles.css          # Dark glassmorphic styling & CSS 3D transforms
│   ├── scene3d.js          # Native Canvas 3D engine & starfield
│   └── app.js              # Tilt cards, filters, health badge & contact form
├── src/
│   ├── server.js           # HTTP server, static file handler & REST API
│   └── store.js            # JSON-file-backed task store
├── test/
│   └── store.test.js       # Unit tests using Node's built-in test runner
├── Dockerfile              # Non-root Alpine container image with HEALTHCHECK
├── docker-compose.yml      # App + PostgreSQL with volumes & bridge network
├── .dockerignore           # Keeps secrets, git history, and runtime data out of images
├── .gitignore              # Keeps secrets, node_modules, and runtime data out of Git
├── .env.example            # Safe environment variable template
└── package.json            # Scripts: start, test (Node >= 20)
```

## Quick Start (Local)

Requires **Node.js 20+**.

```bash
npm start
```

Open `http://localhost:3000`.

### Run Tests

```bash
npm test
```

## Docker: Build & Run Single Container

Make sure Docker Desktop (or the Docker daemon) is running.

```bash
# Build the image
docker build -t hackindia-frontapp:latest .

# Run with a persistent named volume
docker run -d \
  --name hackindia-frontapp \
  -p 3000:3000 \
  -v app_data:/app/data \
  hackindia-frontapp:latest
```

Verify the container and health status:

```bash
docker ps
curl http://localhost:3000/api/health
```

### Keep Data With Volumes

Runtime files (`tasks.json` and `messages.json`) are stored inside `/app/data`. Mounting the named volume `app_data:/app/data` ensures data survives container restarts and rebuilds.

```bash
docker volume ls
docker volume inspect app_data
```

## Docker Compose: App + PostgreSQL

1. Copy the environment template to a local `.env` file and set strong values:

   ```bash
   cp .env.example .env
   ```

2. Build and start both services:

   ```bash
   docker compose up -d --build
   ```

3. Check running services and logs:

   ```bash
   docker compose ps
   docker compose logs -f
   ```

4. Stop services (preserves volumes and data):

   ```bash
   docker compose down
   ```

   To also remove named volumes (`app_data` and `postgres_data`):

   ```bash
   docker compose down -v
   ```

## Environment Variables & Secrets

- Copy `.env.example` to `.env` for local or Compose runs.
- **Never commit `.env`** or hardcode credentials in source files. `.env` is ignored in both `.gitignore` and `.dockerignore`.
- `/api/health` exposes only safe flags (`status`, `env`, `databaseConfigured`, `uptime`) — never connection strings or passwords.

| Variable | Default | Description |
| --- | --- | --- |
| `NODE_ENV` | `production` | Runtime environment name |
| `PORT` | `3000` | Host port mapped to container port `3000` |
| `DATA_FILE` | `/app/data/tasks.json` | Path for JSON task persistence |
| `POSTGRES_DB` | `frontapp` | PostgreSQL database name |
| `POSTGRES_USER` | `frontapp` | PostgreSQL username |
| `POSTGRES_PASSWORD` | `change_me_local_dev_only` | Replace in `.env` before deployment |
| `DATABASE_URL` | Constructed by Compose | PostgreSQL connection URL passed to the app |

## API Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check & safe runtime flags |
| `POST` | `/api/contact` | Save contact form submission (`name`, `email`, `message`) |
| `GET` | `/api/tasks` | List all tasks |
| `POST` | `/api/tasks` | Create a task (`{ "title": "..." }`) |
| `PATCH` | `/api/tasks/:id/toggle` | Toggle a task's completion status |
| `DELETE` | `/api/tasks/:id` | Delete a task |

## Container Design Details

- **Base image:** `node:22-alpine` (minimal footprint)
- **Least privilege:** runs as the built-in non-root `node` user
- **Health checks:** `app` polls `GET /api/health`; `db` runs `pg_isready`
- **Startup order:** `app` waits until `db` reports `service_healthy`
- **Isolation:** both services communicate over the dedicated `app_net` bridge network
