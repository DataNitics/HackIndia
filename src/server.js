import http from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createTaskStore } from './store.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, '..', 'data', 'tasks.json');
const MESSAGES_FILE = process.env.MESSAGES_FILE || path.join(path.dirname(DATA_FILE), 'messages.json');
const PORT = Number(process.env.PORT) || 3000;

const store = createTaskStore(DATA_FILE);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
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

async function serveStatic(res, pathname) {
  const relPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const resolved = path.resolve(PUBLIC_DIR, relPath);
  if (!resolved.startsWith(PUBLIC_DIR + path.sep)) {
    sendJson(res, 403, { error: 'Forbidden' });
    return true;
  }

  try {
    const content = await readFile(resolved);
    const ext = path.extname(resolved).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(content);
    return true;
  } catch (err) {
    if (err.code === 'ENOENT' || err.code === 'EISDIR') return false;
    throw err;
  }
}

async function saveMessage({ name, email, message }, filePath = MESSAGES_FILE) {
  const cleanName = String(name ?? '').trim();
  const cleanEmail = String(email ?? '').trim();
  const cleanMessage = String(message ?? '').trim();
  if (!cleanName || !cleanEmail || !cleanMessage) {
    throw new Error('Name, email, and message are required');
  }
  let messages = [];
  try {
    const raw = await readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) messages = parsed;
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
  const entry = {
    id: randomUUID(),
    name: cleanName,
    email: cleanEmail,
    message: cleanMessage,
    createdAt: new Date().toISOString(),
  };
  messages.push(entry);
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, JSON.stringify(messages, null, 2), 'utf8');
  return entry;
}

export function createServer(taskStore = store) {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname;

    try {
      if (req.method === 'GET' && pathname === '/api/health') {
        sendJson(res, 200, {
          status: 'ok',
          env: process.env.NODE_ENV || 'development',
          databaseConfigured: Boolean(process.env.DATABASE_URL),
          uptime: process.uptime(),
        });
        return;
      }

      if (req.method === 'POST' && pathname === '/api/contact') {
        const body = await readJsonBody(req);
        const saved = await saveMessage(body);
        sendJson(res, 201, { ok: true, id: saved.id });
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
        const updated = await taskStore.toggle(decodeURIComponent(toggleMatch[1]));
        if (!updated) {
          sendJson(res, 404, { error: 'Task not found' });
          return;
        }
        sendJson(res, 200, updated);
        return;
      }

      const deleteMatch = pathname.match(/^\/api\/tasks\/([^/]+)$/);
      if (req.method === 'DELETE' && deleteMatch) {
        const removed = await taskStore.remove(decodeURIComponent(deleteMatch[1]));
        if (!removed) {
          sendJson(res, 404, { error: 'Task not found' });
          return;
        }
        res.writeHead(204);
        res.end();
        return;
      }

      if (req.method === 'GET' && (await serveStatic(res, pathname))) {
        return;
      }

      sendJson(res, 404, { error: 'Not found' });
    } catch (err) {
      const badRequest =
        err.message === 'Invalid JSON' ||
        err.message === 'Task title is required' ||
        err.message === 'Name, email, and message are required';
      sendJson(res, badRequest ? 400 : 500, { error: err.message });
    }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const server = createServer(store);
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`FrontApp running at http://localhost:${PORT}`);
  });

  const shutdown = () => {
    server.close(() => process.exit(0));
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}
