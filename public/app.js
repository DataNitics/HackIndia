const listEl = document.getElementById('task-list');
const formEl = document.getElementById('task-form');
const inputEl = document.getElementById('task-input');
const errorBanner = document.getElementById('error-banner');
const healthPill = document.getElementById('health-status');
const statTotal = document.getElementById('stat-total');
const statActive = document.getElementById('stat-active');
const statDone = document.getElementById('stat-done');
const filterButtons = document.querySelectorAll('.filter-btn');

let tasks = [];
let currentFilter = 'all';

function showError(message) {
  errorBanner.textContent = message;
  errorBanner.hidden = false;
}

function clearError() {
  errorBanner.hidden = true;
  errorBanner.textContent = '';
}

function render() {
  const total = tasks.length;
  const done = tasks.filter((t) => t.done).length;
  statTotal.textContent = String(total);
  statActive.textContent = String(total - done);
  statDone.textContent = String(done);

  const visible = tasks.filter((t) => {
    if (currentFilter === 'active') return !t.done;
    if (currentFilter === 'done') return t.done;
    return true;
  });

  listEl.innerHTML = '';

  if (visible.length === 0) {
    const li = document.createElement('li');
    li.className = 'empty-state';
    li.textContent =
      total === 0
        ? 'No tasks yet. Add your first task above.'
        : 'No tasks match this filter.';
    listEl.appendChild(li);
    return;
  }

  for (const task of visible) {
    const li = document.createElement('li');
    li.className = `task-item${task.done ? ' done' : ''}`;

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.done;
    checkbox.setAttribute('aria-label', `Mark "${task.title}" complete`);
    checkbox.addEventListener('change', () => toggleTask(task.id));

    const span = document.createElement('span');
    span.className = 'task-title';
    span.textContent = task.title;

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'btn-delete';
    del.textContent = 'Delete';
    del.addEventListener('click', () => deleteTask(task.id));

    li.append(checkbox, span, del);
    listEl.appendChild(li);
  }
}

async function checkHealth() {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) throw new Error('API unhealthy');
    healthPill.className = 'status-pill online';
    healthPill.lastElementChild.textContent = 'API Online';
  } catch {
    healthPill.className = 'status-pill offline';
    healthPill.lastElementChild.textContent = 'API Offline';
  }
}

async function loadTasks() {
  try {
    clearError();
    const res = await fetch('/api/tasks');
    if (!res.ok) throw new Error('Failed to load tasks');
    tasks = await res.json();
    render();
  } catch (err) {
    showError(err.message);
  }
}

async function toggleTask(id) {
  try {
    clearError();
    const res = await fetch(`/api/tasks/${encodeURIComponent(id)}/toggle`, {
      method: 'PATCH',
    });
    if (!res.ok) throw new Error('Failed to update task');
    await loadTasks();
  } catch (err) {
    showError(err.message);
  }
}

async function deleteTask(id) {
  try {
    clearError();
    const res = await fetch(`/api/tasks/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('Failed to delete task');
    await loadTasks();
  } catch (err) {
    showError(err.message);
  }
}

formEl.addEventListener('submit', async (e) => {
  e.preventDefault();
  const title = inputEl.value.trim();
  if (!title) return;

  try {
    clearError();
    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error || 'Failed to add task');
    }
    inputEl.value = '';
    await loadTasks();
  } catch (err) {
    showError(err.message);
  }
});

for (const btn of filterButtons) {
  btn.addEventListener('click', () => {
    currentFilter = btn.dataset.filter;
    for (const b of filterButtons) b.classList.toggle('active', b === btn);
    render();
  });
}

checkHealth();
loadTasks();
