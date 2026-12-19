(function () {
  const STORAGE_KEY = 'taskflow_kanban_tasks_v1';

  // Default realistic sample tasks
  const DEFAULT_TASKS = [
    {
      id: 't-101',
      title: 'Design responsive dashboard header',
      description: 'Refine glassmorphic top bar with search input, priority pills, and mobile layout.',
      tag: 'UI',
      priority: 'High',
      dueDate: '2026-12-22',
      column: 'todo'
    },
    {
      id: 't-102',
      title: 'Define REST API task schema',
      description: 'Document JSON payload fields for id, title, priority, due date, and column status.',
      tag: 'API',
      priority: 'Medium',
      dueDate: '2026-12-24',
      column: 'todo'
    },
    {
      id: 't-103',
      title: 'Write onboarding guide & README',
      description: 'Add setup instructions, architecture diagram notes, and keyboard shortcut tips.',
      tag: 'Docs',
      priority: 'Low',
      dueDate: '2026-12-29',
      column: 'todo'
    },
    {
      id: 't-104',
      title: 'Implement HTML5 drag-and-drop',
      description: 'Support smooth card dragging between columns with dashed drop-zone highlights.',
      tag: 'Frontend',
      priority: 'High',
      dueDate: '2026-12-20',
      column: 'in-progress'
    },
    {
      id: 't-105',
      title: 'Wire real-time KPI metric counters',
      description: 'Ensure stat cards and completion progress bar stay synced after every mutation.',
      tag: 'Frontend',
      priority: 'Medium',
      dueDate: '2026-12-21',
      column: 'in-progress'
    },
    {
      id: 't-106',
      title: 'Initialize project workspace',
      description: 'Set up repository, linting rules, color tokens, and dark-mode base styles.',
      tag: 'Setup',
      priority: 'Low',
      dueDate: '2026-12-18',
      column: 'done'
    },
    {
      id: 't-107',
      title: 'Approve glassmorphic color palette',
      description: 'Finalize obsidian radial background with indigo, violet, and emerald accents.',
      tag: 'UI',
      priority: 'Medium',
      dueDate: '2026-12-19',
      column: 'done'
    }
  ];

  // Visual badge maps
  const TAG_STYLES = {
    UI: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-400/25',
    API: 'bg-sky-500/15 text-sky-300 border-sky-400/25',
    Frontend: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/25',
    Docs: 'bg-slate-500/20 text-slate-300 border-slate-400/25',
    Setup: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25'
  };

  const PRIORITY_STYLES = {
    High: 'text-rose-300 bg-rose-500/10 border-rose-400/25',
    Medium: 'text-amber-300 bg-amber-500/10 border-amber-400/25',
    Low: 'text-emerald-300 bg-emerald-500/10 border-emerald-400/25'
  };

  // Application state
  let tasks = loadTasks();
  let searchQuery = '';
  let activePriority = 'all';
  let draggedTaskId = null;

  // DOM elements
  const searchInput = document.getElementById('searchInput');
  const priorityFilters = document.getElementById('priorityFilters');
  const modal = document.getElementById('taskModal');
  const modalTitle = document.getElementById('modalTitle');
  const taskForm = document.getElementById('taskForm');
  const closeModalBtn = document.getElementById('closeModalBtn');
  const cancelModalBtn = document.getElementById('cancelModalBtn');
  const resetDemoBtn = document.getElementById('resetDemoBtn');
  const toastContainer = document.getElementById('toastContainer');

  // Load from localStorage with safe fallback
  function loadTasks() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (err) {
      console.warn('Could not read from localStorage:', err);
    }
    return JSON.parse(JSON.stringify(DEFAULT_TASKS));
  }

  // Save to localStorage
  function saveTasks() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (err) {
      console.warn('Could not save to localStorage:', err);
    }
  }

  // Toast notification
  function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast-animate glass-panel px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-100 border border-indigo-400/30 shadow-xl flex items-center gap-2';
    toast.innerHTML = `<span class="w-2 h-2 rounded-full bg-indigo-400"></span><span>${escapeHtml(message)}</span>`;
    toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.25s ease';
      setTimeout(() => toast.remove(), 260);
    }, 2200);
  }

  // Escape HTML to prevent XSS
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Format YYYY-MM-DD into readable short date
  function formatDate(dateStr) {
    if (!dateStr) return 'No due date';
    const d = new Date(dateStr + 'T00:00:00');
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  // Update KPI cards & completion progress bar
  function updateMetrics() {
    const total = tasks.length;
    const inProgress = tasks.filter(t => t.column === 'in-progress').length;
    const completed = tasks.filter(t => t.column === 'done').length;
    const highPriority = tasks.filter(t => t.priority === 'High' && t.column !== 'done').length;
    const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

    document.getElementById('statTotal').textContent = total;
    document.getElementById('statInProgress').textContent = inProgress;
    document.getElementById('statCompleted').textContent = completed;
    document.getElementById('statHigh').textContent = highPriority;

    document.getElementById('progressPercent').textContent = `${percent}%`;
    document.getElementById('progressBar').style.width = `${percent}%`;
    document.getElementById('progressCaption').textContent = `${completed} of ${total} tasks completed`;
  }

  // Render a single task card element
  function createCardElement(task) {
    const card = document.createElement('article');
    card.className = 'task-card glass-card rounded-xl p-4 cursor-grab active:cursor-grabbing group';
    card.setAttribute('draggable', 'true');
    card.dataset.id = task.id;

    const tagClass = TAG_STYLES[task.tag] || TAG_STYLES.Setup;
    const prioClass = PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.Medium;

    card.innerHTML = `
      <div class="flex items-center justify-between gap-2 mb-2.5">
        <div class="flex items-center gap-1.5 flex-wrap">
          <span class="text-[11px] font-semibold px-2 py-0.5 rounded-md border ${tagClass}">
            ${escapeHtml(task.tag)}
          </span>
          <span class="text-[11px] font-semibold px-2 py-0.5 rounded-md border ${prioClass}">
            ${escapeHtml(task.priority)}
          </span>
        </div>
        <div class="flex items-center gap-1 opacity-75 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
          <button type="button" data-action="edit" data-id="${task.id}" title="Edit task" class="p-1.5 rounded-lg text-slate-400 hover:text-indigo-300 hover:bg-white/10 transition cursor-pointer">
            <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
            </svg>
          </button>
          <button type="button" data-action="delete" data-id="${task.id}" title="Delete task" class="p-1.5 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-white/10 transition cursor-pointer">
            <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      </div>

      <h3 class="text-sm font-semibold text-slate-100 leading-snug mb-1.5">${escapeHtml(task.title)}</h3>
      ${task.description ? `<p class="text-xs text-slate-400 leading-relaxed mb-3">${escapeHtml(task.description)}</p>` : '<div class="mb-2"></div>'}

      <div class="flex items-center justify-between pt-2.5 border-t border-white/5 text-[11px] text-slate-400">
        <span class="flex items-center gap-1.5">
          <svg class="w-3.5 h-3.5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          ${escapeHtml(formatDate(task.dueDate))}
        </span>
        <span class="text-slate-500 font-medium">#${escapeHtml(task.id.slice(-3))}</span>
      </div>
    `;

    // Drag events
    card.addEventListener('dragstart', (e) => {
      draggedTaskId = task.id;
      card.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', task.id);
    });

    card.addEventListener('dragend', () => {
      draggedTaskId = null;
      card.classList.remove('dragging');
      document.querySelectorAll('.task-list').forEach(list => list.classList.remove('drag-over'));
    });

    return card;
  }

  // Render all columns with active search & priority filters
  function renderBoard() {
    const columns = {
      todo: document.getElementById('col-todo'),
      'in-progress': document.getElementById('col-in-progress'),
      done: document.getElementById('col-done')
    };

    const counts = { todo: 0, 'in-progress': 0, done: 0 };

    Object.values(columns).forEach(col => {
      col.innerHTML = '';
    });

    const q = searchQuery.trim().toLowerCase();

    const filtered = tasks.filter(task => {
      const matchesPriority = activePriority === 'all' || task.priority === activePriority;
      const matchesSearch =
        !q ||
        task.title.toLowerCase().includes(q) ||
        (task.description && task.description.toLowerCase().includes(q)) ||
        task.tag.toLowerCase().includes(q);
      return matchesPriority && matchesSearch;
    });

    filtered.forEach(task => {
      if (columns[task.column]) {
        columns[task.column].appendChild(createCardElement(task));
        counts[task.column]++;
      }
    });

    // Empty state helper
    Object.entries(columns).forEach(([colKey, el]) => {
      if (counts[colKey] === 0) {
        const empty = document.createElement('div');
        empty.className = 'flex flex-col items-center justify-center py-10 px-4 text-center rounded-xl border border-dashed border-white/10 text-slate-500 text-xs';
        empty.textContent = q || activePriority !== 'all'
          ? 'No matching tasks'
          : 'Drop a task card here';
        el.appendChild(empty);
      }
      document.getElementById(`count-${colKey}`).textContent = counts[colKey];
    });

    updateMetrics();
  }

  // Open modal for New or Edit task
  function openModal(mode, task = null) {
    if (mode === 'edit' && task) {
      modalTitle.textContent = 'Edit Task';
      document.getElementById('taskId').value = task.id;
      document.getElementById('taskTitle').value = task.title;
      document.getElementById('taskDesc').value = task.description || '';
      document.getElementById('taskTag').value = task.tag;
      document.getElementById('taskPriority').value = task.priority;
      document.getElementById('taskDue').value = task.dueDate || '';
      document.getElementById('taskColumn').value = task.column;
    } else {
      modalTitle.textContent = 'Create New Task';
      taskForm.reset();
      document.getElementById('taskId').value = '';
      document.getElementById('taskPriority').value = 'Medium';
      document.getElementById('taskColumn').value = 'todo';
    }
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    document.getElementById('taskTitle').focus();
  }

  function closeModal() {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }

  // Setup Drag & Drop zones
  document.querySelectorAll('.task-list').forEach(list => {
    list.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      list.classList.add('drag-over');
    });

    list.addEventListener('dragleave', (e) => {
      if (!list.contains(e.relatedTarget)) {
        list.classList.remove('drag-over');
      }
    });

    list.addEventListener('drop', (e) => {
      e.preventDefault();
      list.classList.remove('drag-over');
      const targetCol = list.dataset.column;
      const id = draggedTaskId || e.dataTransfer.getData('text/plain');
      if (!id || !targetCol) return;

      const task = tasks.find(t => t.id === id);
      if (task && task.column !== targetCol) {
        task.column = targetCol;
        saveTasks();
        renderBoard();
        const label = targetCol === 'in-progress' ? 'In Progress' : targetCol === 'done' ? 'Done' : 'To Do';
        showToast(`Moved to ${label}`);
      }
    });
  });

  // Delegated clicks for Edit / Delete on task cards
  document.querySelector('main').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const id = btn.dataset.id;
    const action = btn.dataset.action;

    if (action === 'edit') {
      const task = tasks.find(t => t.id === id);
      if (task) openModal('edit', task);
    } else if (action === 'delete') {
      tasks = tasks.filter(t => t.id !== id);
      saveTasks();
      renderBoard();
      showToast('Task deleted');
    }
  });

  // Open New Task modal buttons
  document.querySelectorAll('[data-open-modal="new"]').forEach(btn => {
    btn.addEventListener('click', () => openModal('new'));
  });

  closeModalBtn.addEventListener('click', closeModal);
  cancelModalBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.classList.contains('hidden')) closeModal();
  });

  // Handle form submit (create or update)
  taskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('taskId').value;
    const title = document.getElementById('taskTitle').value.trim();
    if (!title) return;

    const payload = {
      title,
      description: document.getElementById('taskDesc').value.trim(),
      tag: document.getElementById('taskTag').value,
      priority: document.getElementById('taskPriority').value,
      dueDate: document.getElementById('taskDue').value,
      column: document.getElementById('taskColumn').value
    };

    if (id) {
      const idx = tasks.findIndex(t => t.id === id);
      if (idx !== -1) {
        tasks[idx] = { ...tasks[idx], ...payload };
        showToast('Task updated');
      }
    } else {
      const newId = 't-' + Math.floor(100 + Math.random() * 900) + Date.now().toString().slice(-2);
      tasks.unshift({ id: newId, ...payload });
      showToast('New task created');
    }

    saveTasks();
    renderBoard();
    closeModal();
  });

  // Real-time search
  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderBoard();
  });

  // Priority filter pills
  priorityFilters.addEventListener('click', (e) => {
    const pill = e.target.closest('.filter-pill');
    if (!pill) return;
    activePriority = pill.dataset.priority;

    document.querySelectorAll('.filter-pill').forEach(p => {
      p.className = 'filter-pill px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer text-slate-400 hover:text-white border border-transparent whitespace-nowrap';
    });
    pill.className = 'filter-pill px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer bg-indigo-500/25 text-indigo-200 border border-indigo-400/40 whitespace-nowrap';

    renderBoard();
  });

  // Reset sample data
  resetDemoBtn.addEventListener('click', () => {
    tasks = JSON.parse(JSON.stringify(DEFAULT_TASKS));
    searchQuery = '';
    activePriority = 'all';
    searchInput.value = '';
    saveTasks();
    renderBoard();
    showToast('Sample tasks restored');
  });

  // Initial render
  renderBoard();
})();