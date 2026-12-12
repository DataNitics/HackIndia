import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createTaskStore } from '../src/store.js';

test('task store supports create, list, toggle, and remove', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'task-tracker-'));
  const file = path.join(dir, 'tasks.json');
  const store = createTaskStore(file);

  try {
    assert.deepEqual(await store.list(), []);

    const created = await store.create('Build Node app');
    assert.equal(created.title, 'Build Node app');
    assert.equal(created.done, false);

    const toggled = await store.toggle(created.id);
    assert.equal(toggled.done, true);

    assert.equal(await store.toggle('missing-id'), null);
    assert.equal(await store.remove(created.id), true);
    assert.equal(await store.remove(created.id), false);
    assert.deepEqual(await store.list(), []);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('task store rejects blank titles', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'task-tracker-'));
  const file = path.join(dir, 'tasks.json');
  const store = createTaskStore(file);

  try {
    await assert.rejects(() => store.create('   '), /title is required/i);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
