/**
 * ═══════════════════════════════════════════════
 *  TO-DO LIST APP — script.js
 *  Features: Add/Delete/Complete tasks, Filters,
 *  Sorting, LocalStorage, Dark Mode, Drag & Drop
 * ═══════════════════════════════════════════════
 */

// ──────────────────────────────────────────────
// STATE
// ──────────────────────────────────────────────

/** @type {Task[]} */
let tasks = [];

/** @type {'all'|'pending'|'completed'} */
let activeFilter = 'all';

/** @type {'default'|'priority'|'deadline'} */
let activeSort = 'default';

/** Drag & Drop tracking */
let dragSrcIndex = null;

// Priority order for sorting (high → medium → low)
const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 };

// ──────────────────────────────────────────────
// DOM REFERENCES
// ──────────────────────────────────────────────
const taskTitleInput  = document.getElementById('taskTitle');
const taskPriority    = document.getElementById('taskPriority');
const taskDeadline    = document.getElementById('taskDeadline');
const addTaskBtn      = document.getElementById('addTaskBtn');
const taskList        = document.getElementById('taskList');
const emptyState      = document.getElementById('emptyState');
const filterTabs      = document.querySelectorAll('.filter-tab');
const sortSelect      = document.getElementById('sortSelect');
const darkToggle      = document.getElementById('darkToggle');

// Stats
const totalCountEl     = document.getElementById('totalCount');
const completedCountEl = document.getElementById('completedCount');
const pendingCountEl   = document.getElementById('pendingCount');
const overdueCountEl   = document.getElementById('overdueCount');

// ──────────────────────────────────────────────
// LOCALSTORAGE HELPERS
// ──────────────────────────────────────────────

/** Load tasks from LocalStorage */
function loadTasks() {
  const stored = localStorage.getItem('todo_tasks');
  tasks = stored ? JSON.parse(stored) : [];
}

/** Save tasks to LocalStorage */
function saveTasks() {
  localStorage.setItem('todo_tasks', JSON.stringify(tasks));
}

/** Load dark mode preference */
function loadTheme() {
  const theme = localStorage.getItem('todo_theme') || 'light';
  document.documentElement.setAttribute('data-theme', theme);
  darkToggle.querySelector('.toggle-icon').textContent = theme === 'dark' ? '☀️' : '🌙';
}

/** Save dark mode preference */
function saveTheme(theme) {
  localStorage.setItem('todo_theme', theme);
}

// ──────────────────────────────────────────────
// TASK CREATION
// ──────────────────────────────────────────────

/**
 * Create a new task object
 * @param {string} title
 * @param {'low'|'medium'|'high'} priority
 * @param {string} deadline  (ISO date string or '')
 * @returns {Task}
 */
function createTask(title, priority, deadline) {
  return {
    id:        Date.now().toString(36) + Math.random().toString(36).slice(2),
    title:     title.trim(),
    priority,
    deadline,
    completed: false,
    createdAt: Date.now(),
  };
}

/** Handle "Add Task" button click */
function handleAddTask() {
  const title    = taskTitleInput.value.trim();
  const priority = taskPriority.value;
  const deadline = taskDeadline.value;

  // Validation: title required
  if (!title) {
    shakeInput(taskTitleInput);
    return;
  }

  const task = createTask(title, priority, deadline);
  tasks.unshift(task);   // Add to beginning
  saveTasks();

  // Reset inputs
  taskTitleInput.value = '';
  taskDeadline.value   = '';
  taskPriority.value   = 'medium';

  renderAll();
  taskTitleInput.focus();
}

/** Visual shake for empty input */
function shakeInput(el) {
  el.style.borderColor = 'var(--red)';
  el.style.animation   = 'none';
  // Trigger reflow for re-animation
  void el.offsetWidth;
  el.style.animation = 'shake 0.4s ease';
  setTimeout(() => {
    el.style.borderColor = '';
    el.style.animation   = '';
  }, 500);
}

// Inject shake keyframes dynamically
const shakeStyle = document.createElement('style');
shakeStyle.textContent = `
  @keyframes shake {
    0%,100% { transform: translateX(0); }
    20%      { transform: translateX(-6px); }
    40%      { transform: translateX(6px); }
    60%      { transform: translateX(-4px); }
    80%      { transform: translateX(4px); }
  }
`;
document.head.appendChild(shakeStyle);

// ──────────────────────────────────────────────
// TASK OPERATIONS
// ──────────────────────────────────────────────

/** Toggle a task's completed state */
function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (task) {
    task.completed = !task.completed;
    saveTasks();
    renderAll();
  }
}

/** Delete a task by id */
function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  saveTasks();
  renderAll();
}

// ──────────────────────────────────────────────
// FILTERING & SORTING
// ──────────────────────────────────────────────

/** Get today's date string YYYY-MM-DD */
function todayStr() {
  return new Date().toISOString().split('T')[0];
}

/** Check if a task is overdue */
function isOverdue(task) {
  return !task.completed && task.deadline && task.deadline < todayStr();
}

/** Filter tasks based on activeFilter */
function getFilteredTasks() {
  let filtered = [...tasks];

  if (activeFilter === 'completed') {
    filtered = filtered.filter(t => t.completed);
  } else if (activeFilter === 'pending') {
    filtered = filtered.filter(t => !t.completed);
  }

  return sortTasks(filtered);
}

/** Sort tasks based on activeSort */
function sortTasks(list) {
  if (activeSort === 'priority') {
    return [...list].sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);
  }
  if (activeSort === 'deadline') {
    return [...list].sort((a, b) => {
      // Tasks without deadlines go to bottom
      if (!a.deadline && !b.deadline) return 0;
      if (!a.deadline) return 1;
      if (!b.deadline) return -1;
      return a.deadline.localeCompare(b.deadline);
    });
  }
  // Default: keep insertion order (newest first)
  return list;
}

// ──────────────────────────────────────────────
// RENDERING
// ──────────────────────────────────────────────

/** Render everything: stats + task list */
function renderAll() {
  renderStats();
  renderTaskList();
}

/** Update stats bar */
function renderStats() {
  const total     = tasks.length;
  const completed = tasks.filter(t => t.completed).length;
  const pending   = total - completed;
  const overdue   = tasks.filter(t => isOverdue(t)).length;

  totalCountEl.textContent     = total;
  completedCountEl.textContent = completed;
  pendingCountEl.textContent   = pending;
  overdueCountEl.textContent   = overdue;
}

/** Render the task list */
function renderTaskList() {
  const filtered = getFilteredTasks();

  // Show/hide empty state
  if (filtered.length === 0) {
    taskList.innerHTML = '';
    emptyState.classList.add('visible');
    return;
  }
  emptyState.classList.remove('visible');

  // Build task items using <template>
  const template = document.getElementById('taskTemplate');
  const fragment = document.createDocumentFragment();

  filtered.forEach((task, visualIndex) => {
    const clone = template.content.cloneNode(true);
    const li    = clone.querySelector('.task-item');

    // Data attribute for lookup
    li.dataset.id = task.id;
    li.dataset.index = tasks.indexOf(task); // real index in tasks[]

    // Completed / overdue classes
    if (task.completed) li.classList.add('completed');
    if (isOverdue(task)) li.classList.add('overdue');

    // Title
    li.querySelector('.task-title').textContent = task.title;

    // Priority badge
    const badge = li.querySelector('.task-priority-badge');
    badge.textContent = capitalize(task.priority);
    badge.classList.add(`priority-${task.priority}`);

    // Deadline
    const deadlineEl = li.querySelector('.task-deadline');
    if (task.deadline) {
      deadlineEl.textContent = formatDate(task.deadline);
      if (isOverdue(task)) {
        deadlineEl.textContent += ' ⚠ Overdue';
        deadlineEl.classList.add('is-overdue');
      }
    } else {
      deadlineEl.textContent = 'No deadline';
    }

    // Event listeners
    li.querySelector('.task-check').addEventListener('click', () => toggleTask(task.id));
    li.querySelector('.task-delete').addEventListener('click', () => deleteTask(task.id));

    // Drag & drop events
    li.addEventListener('dragstart', onDragStart);
    li.addEventListener('dragover',  onDragOver);
    li.addEventListener('dragleave', onDragLeave);
    li.addEventListener('drop',      onDrop);
    li.addEventListener('dragend',   onDragEnd);

    fragment.appendChild(clone);
  });

  taskList.innerHTML = '';
  taskList.appendChild(fragment);
}

/** Format YYYY-MM-DD → readable */
function formatDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

/** Capitalize first letter */
function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

// ──────────────────────────────────────────────
// DRAG & DROP
// ──────────────────────────────────────────────

function onDragStart(e) {
  dragSrcIndex = getTaskIndexFromEl(this);
  this.classList.add('dragging');
  e.dataTransfer.effectAllowed = 'move';
}

function onDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  document.querySelectorAll('.task-item').forEach(el => el.classList.remove('drag-over'));
  this.classList.add('drag-over');
}

function onDragLeave() {
  this.classList.remove('drag-over');
}

function onDrop(e) {
  e.stopPropagation();
  const destIndex = getTaskIndexFromEl(this);

  if (dragSrcIndex !== null && dragSrcIndex !== destIndex) {
    // Swap within tasks array
    const [moved] = tasks.splice(dragSrcIndex, 1);
    tasks.splice(destIndex, 0, moved);
    saveTasks();
    renderAll();
  }
}

function onDragEnd() {
  document.querySelectorAll('.task-item').forEach(el => {
    el.classList.remove('dragging', 'drag-over');
  });
  dragSrcIndex = null;
}

/** Get the real tasks[] index from a task-item element */
function getTaskIndexFromEl(el) {
  return parseInt(el.dataset.index, 10);
}

// ──────────────────────────────────────────────
// DARK MODE TOGGLE
// ──────────────────────────────────────────────

function toggleDarkMode() {
  const current = document.documentElement.getAttribute('data-theme');
  const next    = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  darkToggle.querySelector('.toggle-icon').textContent = next === 'dark' ? '☀️' : '🌙';
  saveTheme(next);
}

// ──────────────────────────────────────────────
// EVENT LISTENERS
// ──────────────────────────────────────────────

// Add task on button click
addTaskBtn.addEventListener('click', handleAddTask);

// Add task on Enter key in title input
taskTitleInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') handleAddTask();
});

// Filter tabs
filterTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    filterTabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    activeFilter = tab.dataset.filter;
    renderTaskList();
  });
});

// Sort select
sortSelect.addEventListener('change', () => {
  activeSort = sortSelect.value;
  renderTaskList();
});

// Dark mode
darkToggle.addEventListener('click', toggleDarkMode);

// ──────────────────────────────────────────────
// INIT
// ──────────────────────────────────────────────

/** Initialize the app */
function init() {
  loadTheme();
  loadTasks();
  renderAll();
}

init();
