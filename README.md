# Node Task Tracker

A small zero-dependency Task Tracker web app and REST API built with Node.js.

## Run

```bash
npm start
```

Then open `http://localhost:3000`.

## Test

```bash
npm test
```

## API Endpoints

- `GET /api/tasks` — List all tasks
- `POST /api/tasks` — Create a task (`{ "title": "..." }`)
- `PATCH /api/tasks/:id/toggle` — Toggle a task's completion state
- `DELETE /api/tasks/:id` — Delete a task
