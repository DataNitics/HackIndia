# FrontApp — Node.js Task Tracker

A zero-dependency Node.js base frontend app (`public/`) with a REST API (`src/server.js`), JSON file persistence (`src/store.js`), and Docker container setup.

## Run locally

```bash
npm start
```

Open `http://localhost:3000`.

## Run tests

```bash
npm test
```

## Run with Docker

Make sure Docker Desktop (or the Docker daemon) is running before running these commands.

### Build and run manually

```bash
docker build -t hackindia-frontapp:latest .
docker run -d \
  --name hackindia-frontapp \
  -p 3000:3000 \
  -v frontapp_data:/app/data \
  hackindia-frontapp:latest
```

Then open `http://localhost:3000`.

### Run with Docker Compose

```bash
docker compose up -d --build
```

Stop and remove the container (keeping saved tasks in the volume):

```bash
docker compose down
```

To also delete the persisted task volume:

```bash
docker compose down -v
```

### Container details

- **Base image:** `node:22-alpine`
- **Non-root user:** runs as `node`
- **Exposed port:** `3000`
- **Data persistence:** stored at `/app/data/tasks.json` (mounted to the `frontapp_data` volume)
- **Health check:** polls `GET /api/health` every 30s

### Environment variables

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3000` | Port the HTTP server listens on |
| `DATA_FILE` | `/app/data/tasks.json` (in Docker) / `data/tasks.json` (local) | Path to the JSON task storage file |

### Useful Docker commands

```bash
docker ps                                  # Check running container and health status
docker logs -f hackindia-frontapp          # Stream container logs
docker stop hackindia-frontapp             # Stop the container
docker start hackindia-frontapp            # Start it again
docker rm -f hackindia-frontapp            # Remove the container
```

## API Endpoints

- `GET /api/health` — Health check
- `GET /api/tasks` — List all tasks
- `POST /api/tasks` — Create a task (`{ "title": "..." }`)
- `PATCH /api/tasks/:id/toggle` — Toggle a task's completion state
- `DELETE /api/tasks/:id` — Delete a task
