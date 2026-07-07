const STORAGE_KEY = 'kainos-todo:todos';

const state = {
  todos: [],
  filter: 'all',
  aiLoading: false,
};

function getStorage() {
  return globalThis.chrome?.storage?.local ?? null;
}

// ── Persistence ────────────────────────────────────────────────

function loadState() {
  const storage = getStorage();
  if (!storage) {
    render();
    return;
  }

  storage.get([STORAGE_KEY], (result) => {
    if (globalThis.chrome?.runtime?.lastError) {
      console.warn('Failed to load todos:', globalThis.chrome.runtime.lastError.message);
      render();
      return;
    }

    state.todos = Array.isArray(result[STORAGE_KEY]) ? result[STORAGE_KEY] : [];

    render();
  });
}

function saveState() {
  const storage = getStorage();
  if (!storage) {
    return;
  }

  storage.set({ [STORAGE_KEY]: state.todos }, () => {
    if (globalThis.chrome?.runtime?.lastError) {
      console.warn('Failed to save todos:', globalThis.chrome.runtime.lastError.message);
    }
  });
}

// ── Business logic ─────────────────────────────────────────────

function addTodo(text) {
  const trimmedText = text.trim();
  if (!trimmedText) {
    return false;
  }

  state.todos.push({
    id: crypto.randomUUID ? crypto.randomUUID() : Date.now(),
    text: trimmedText,
    done: false,
    createdAt: new Date().toISOString(),
    priority: null,
  });

  saveState();
  render();
  return true;
}

function toggleTodo(id) {
  const normalizedId = String(id);
  const todo = state.todos.find((item) => String(item.id) === normalizedId);
  if (!todo) {
    return;
  }

  todo.done = !todo.done;
  saveState();
  render();
}

function deleteTodo(id) {
  const normalizedId = String(id);
  const initialLength = state.todos.length;
  state.todos = state.todos.filter((item) => String(item.id) !== normalizedId);

  if (state.todos.length === initialLength) {
    return;
  }

  saveState();
  render();
}

function setFilter(filter) {
}

function getVisibleTodos() {
  return state.todos;
}

function setPriority(id, priority) {
}

// ── Render ─────────────────────────────────────────────────────

function renderList() {
  const list = document.getElementById('todo-list');
  const visible = getVisibleTodos();
  list.innerHTML = visible.map(todo => `
    <li class="todo-item${todo.done ? ' done' : ''}" data-id="${todo.id}">
      <input class="todo-checkbox" type="checkbox" ${todo.done ? 'checked' : ''} aria-label="Mark task as done" />
      <span class="todo-text">${todo.text}</span>
      ${todo.priority ? `<span class="priority-badge priority-${todo.priority}">${todo.priority}</span>` : ''}
      <button class="btn-delete" title="Delete" aria-label="Delete task">✕</button>
    </li>
  `).join('');
}

function renderEmptyState() {
  const empty = document.getElementById('empty-state');
  empty.style.display = getVisibleTodos().length === 0 ? 'block' : 'none';
}

function renderFilterBar() {
}

function renderStats() {
  const total  = state.todos.length;
  const done   = state.todos.filter(t => t.done).length;
  const active = total - done;

  document.getElementById('stats').textContent = `${active} task${active !== 1 ? 's' : ''} left`;

  const bar = document.getElementById('progress-bar');
  if (bar) bar.style.width = (total === 0 ? 0 : Math.round((done / total) * 100)) + '%';

  const countEl = document.getElementById('task-count');
  if (countEl) countEl.textContent = total === 0 ? '' : `${done} / ${total} done`;
}

function render() {
  renderList();
  renderEmptyState();
  renderFilterBar();
  renderStats();
}

// ── Event wiring ───────────────────────────────────────────────

function initHandlers() {
  const addForm = document.getElementById('add-form');
  const todoInput = document.getElementById('todo-input');
  const todoList = document.getElementById('todo-list');

  addForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const added = addTodo(todoInput.value);
    if (added) {
      todoInput.value = '';
    }
  });

  // Event delegation keeps a single listener for all current and future list items.
  todoList.addEventListener('click', (e) => {
    const target = e.target;
    if (!(target instanceof HTMLElement)) {
      return;
    }

    const item = target.closest('.todo-item');
    if (!item) {
      return;
    }

    const id = item.dataset.id;
    if (!id) {
      return;
    }

    if (target.classList.contains('btn-delete')) {
      deleteTodo(id);
    }
  });

  todoList.addEventListener('change', (e) => {
    const target = e.target;
    if (!(target instanceof HTMLInputElement) || !target.classList.contains('todo-checkbox')) {
      return;
    }

    const item = target.closest('.todo-item');
    const id = item?.dataset.id;
    if (!id) {
      return;
    }

    toggleTodo(id);
  });

  // Options link
  document.getElementById('options-link').addEventListener('click', (e) => {
    e.preventDefault();
    window.open('options.html');
  });
}

// ── AI Feature (Task 5) ────────────────────────────────────────

async function suggestPriority(id) {
}

// ── Boot ───────────────────────────────────────────────────────

initHandlers();
loadState();
