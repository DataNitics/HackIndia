import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';

export function createTaskStore(filePath) {
  async function readAll() {
    try {
      const raw = await readFile(filePath, 'utf8');
      const data = JSON.parse(raw);
      return Array.isArray(data) ? data : [];
    } catch (err) {
      if (err.code === 'ENOENT') return [];
      throw err;
    }
  }

  async function writeAll(tasks) {
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, JSON.stringify(tasks, null, 2), 'utf8');
  }

  return {
    async list() {
      return readAll();
    },

    async create(title) {
      const trimmed = String(title ?? '').trim();
      if (!trimmed) {
        throw new Error('Task title is required');
      }
      const tasks = await readAll();
      const task = {
        id: randomUUID(),
        title: trimmed,
        done: false,
        createdAt: new Date().toISOString(),
      };
      tasks.push(task);
      await writeAll(tasks);
      return task;
    },

    async toggle(id) {
      const tasks = await readAll();
      const task = tasks.find((t) => t.id === id);
      if (!task) return null;
      task.done = !task.done;
      await writeAll(tasks);
      return task;
    },

    async remove(id) {
      const tasks = await readAll();
      const next = tasks.filter((t) => t.id !== id);
      if (next.length === tasks.length) return false;
      await writeAll(next);
      return true;
    },
  };
}
