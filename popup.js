const STORAGE_KEY = 'kainos-todo:todos';

const state = {
  todos: [],
  filter: 'all',
  aiLoading: false,
};

function getStorage() {
  return globalThis.chrome?.storage?.local ?? null;
}

function loadTodosFromLocalStorage() {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveTodosToLocalStorage(todos) {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(todos));
  } catch {
    // Ignore storage quota/access issues to avoid breaking UI interactions.
  }
}

function mergeTodos(loadedTodos, currentTodos) {
  const mergedById = new Map();

  loadedTodos.forEach((todo) => {
    mergedById.set(String(todo.id), todo);
  });

  currentTodos.forEach((todo) => {
    mergedById.set(String(todo.id), todo);
  });

  return [...mergedById.values()];
}

// ── Persistence ────────────────────────────────────────────────

function loadState() {
  const localTodos = loadTodosFromLocalStorage();
  if (localTodos.length > 0) {
    state.todos = localTodos;
    render();
    return;
  }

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

    const loadedTodos = Array.isArray(result[STORAGE_KEY]) ? result[STORAGE_KEY] : [];

    if (state.todos.length === 0) {
      state.todos = loadedTodos;
    } else {
      state.todos = mergeTodos(loadedTodos, state.todos);
    }

    saveTodosToLocalStorage(state.todos);

    render();
  });
}

function saveState() {
  saveTodosToLocalStorage(state.todos);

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
}

function deleteTodo(id) {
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
      <input class="todo-checkbox" type="checkbox" ${todo.done ? 'checked' : ''} />
      <span class="todo-text">${todo.text}</span>
      ${todo.priority ? `<span class="priority-badge priority-${todo.priority}">${todo.priority}</span>` : ''}
      <button class="btn-delete" title="Delete">✕</button>
    </li>
  `).join('');
  // TODO Task 2: wire checkbox and delete button via event delegation in initHandlers()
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

  addForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const added = addTodo(todoInput.value);
    if (added) {
      todoInput.value = '';
    }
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
