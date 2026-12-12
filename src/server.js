import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createTaskStore } from './store.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, '..', 'data', 'tasks.json');
const PORT = Number(process.env.PORT) || 3000;

const store = createTaskStore(DATA_FILE);

const HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Node Task Tracker</title>
  <style>
    :root {
      color-scheme: light dark;
      font-family: system-ui, -apple-system, sans-serif;
    }
    body {
      max-width: 560px;
      margin: 3rem auto;
      padding: 0 1rem;
      line-height: 1.5;
    }
    h1 { margin-bottom: 0.25rem; }
    p.sub { margin-top: 0; opacity: 0.7; font-size: 0.9rem; }
    form {
      display: flex;
      gap: 0.5rem;
      margin: 1.5rem 0;
    }
    input[type="text"] {
      flex: 1;
      padding: 0.55rem 0.75rem;
      font-size: 1rem;
      border-radius: 6px;
      border: 1px solid #8886;
    }
    button {
      padding: 0.55rem 0.95rem;
      font-size: 0.95rem;
      border-radius: 6px;
      border: 1px solid #8886;
      cursor: pointer;
    }
    ul {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }
    li {
      display: flex;
      align-items: center;
      gap: 0.65rem;
      padding: 0.55rem 0.75rem;
      border: 1px solid #8884;
      border-radius: 6px;
    }
    li.done span {
      text-decoration: line-through;
      opacity: 0.6;
    }
    li span { flex: 1; }
    .del {
      background: transparent;
      border: none;
      color: #c44;
      font-size: 0.9rem;
      padding: 0.2rem 0.45rem;
    }
    .empty { opacity: 0.6; font-style: italic; }
  </style>
</head>
<body>
  <h1>Task Tracker</h1>
  <p class="sub">Zero-dependency Node.js server with JSON persistence</p>
  <form id="task-form">
    <input id="task-input" type="text" placeholder="Add a new task..." required />
    <button type="submit">Add</button>
  </form>
  <ul id="task-list"></ul>

  <script>
    const listEl = document.getElementById('task-list');
    const formEl = document.getElementById('task-form');
    const inputEl = document.getElementById('task-input');

    async function loadTasks() {
      const res = await fetch('/api/tasks');
      const tasks = await res.json();
      listEl.innerHTML = '';
      if (tasks.length === 0) {
        const li = document.createElement('li');
        li.className = 'empty';
        li.textContent = 'No tasks yet. Add one above.';
        listEl.appendChild(li);
        return;
      }
      for (const task of tasks) {
        const li = document.createElement('li');
        if (task.done) li.className = 'done';

        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = task.done;
        cb.addEventListener('change', async () => {
          await fetch('/api/tasks/' + task.id + '/toggle', { method: 'PATCH' });
          loadTasks();
        });

        const span = document.createElement('span');
        span.textContent = task.title;

        const del = document.createElement('button');
        del.className = 'del';
        del.textContent = 'Delete';
        del.addEventListener('click', async () => {
          await fetch('/api/tasks/' + task.id, { method: 'DELETE' });
          loadTasks();
        });

        li.append(cb, span, del);
        listEl.appendChild(li);
      }
    }

    formEl.addEventListener('submit', async (e) => {
      e.preventDefault();
      const title = inputEl.value.trim();
      if (!title) return;
      await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
      });
      inputEl.value = '';
      loadTasks();
    });

    loadTasks();
  </script>
</body>
</html>`;

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 1e6) {
        reject(new Error('Request body too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

export function createServer(taskStore = store) {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname;

    try {
      if (req.method === 'GET' && pathname === '/') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(HTML);
        return;
      }

      if (req.method === 'GET' && pathname === '/api/tasks') {
        sendJson(res, 200, await taskStore.list());
        return;
      }

      if (req.method === 'POST' && pathname === '/api/tasks') {
        const body = await readJsonBody(req);
        const task = await taskStore.create(body.title);
        sendJson(res, 201, task);
        return;
      }

      const toggleMatch = pathname.match(/^\/api\/tasks\/([^/]+)\/toggle$/);
      if (req.method === 'PATCH' && toggleMatch) {
        const updated = await taskStore.toggle(toggleMatch[1]);
        if (!updated) {
          sendJson(res, 404, { error: 'Task not found' });
          return;
        }
        sendJson(res, 200, updated);
        return;
      }

      const deleteMatch = pathname.match(/^\/api\/tasks\/([^/]+)$/);
      if (req.method === 'DELETE' && deleteMatch) {
        const removed = await taskStore.remove(deleteMatch[1]);
        if (!removed) {
          sendJson(res, 404, { error: 'Task not found' });
          return;
        }
        res.writeHead(204);
        res.end();
        return;
      }

      sendJson(res, 404, { error: 'Not found' });
    } catch (err) {
      const status = err.message === 'Invalid JSON' || err.message === 'Task title is required' ? 400 : 500;
      sendJson(res, status, { error: err.message });
    }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const server = createServer(store);
  server.listen(PORT, () => {
    console.log(`Task Tracker running at http://localhost:${PORT}`);
  });
}
