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

```bash
docker build -t hackindia-frontapp:latest .
docker run -d --name hackindia-frontapp -p 3000:3000 -v frontapp_data:/app/data hackindia-frontapp:latest
```

Or using Docker Compose:

```bash
docker compose up -d --build
```

## API Endpoints

- `GET /api/health` — Health check
- `GET /api/tasks` — List all tasks
- `POST /api/tasks` — Create a task (`{ "title": "..." }`)
- `PATCH /api/tasks/:id/toggle` — Toggle a task's completion state
- `DELETE /api/tasks/:id` — Delete a task
