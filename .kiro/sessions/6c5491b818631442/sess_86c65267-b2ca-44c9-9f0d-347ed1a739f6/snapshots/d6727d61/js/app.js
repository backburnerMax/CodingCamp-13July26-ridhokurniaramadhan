/* ═══════════════════════════════════════════════════════════
   LIFE DASHBOARD — app.js
   Features:
     ✅ Clock & Date display
     ✅ Greeting based on time of day
     ✅ Focus Timer (start / stop / reset + custom duration)
     ✅ To-Do List (add / edit / done / delete / localStorage)
     ✅ Quick Links (add / delete / localStorage)
   Bonus Challenges:
     ⭐ Light / Dark mode toggle
     ⭐ Custom name in greeting
     ⭐ Prevent duplicate tasks
     ⭐ Sort tasks (A→Z, Z→A, Done Last)
   ═══════════════════════════════════════════════════════════ */

'use strict';

/* ─────────────────────────────────────────
   STORAGE HELPERS
───────────────────────────────────────── */
const Storage = {
  get(key, fallback = null) {
    try {
      const val = localStorage.getItem(key);
      return val !== null ? JSON.parse(val) : fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      console.warn('localStorage unavailable');
    }
  }
};

/* ─────────────────────────────────────────
   TOAST
───────────────────────────────────────── */
const Toast = (() => {
  const el = document.getElementById('toast');
  let timer = null;

  function show(msg, type = 'info', duration = 2400) {
    if (!el) return;
    el.textContent = msg;
    el.className = `toast ${type}`;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      el.classList.add('hidden');
    }, duration);
  }

  return { show };
})();

/* ─────────────────────────────────────────
   THEME  ⭐ Bonus: Light / Dark mode
───────────────────────────────────────── */
const Theme = (() => {
  const html = document.documentElement;
  const btn  = document.getElementById('theme-toggle');
  const KEY  = 'dashboard_theme';

  function apply(theme) {
    html.setAttribute('data-theme', theme);
    if (btn) btn.textContent = theme === 'dark' ? '🌙' : '☀️';
    Storage.set(KEY, theme);
  }

  function toggle() {
    const current = html.getAttribute('data-theme') || 'dark';
    apply(current === 'dark' ? 'light' : 'dark');
  }

  function init() {
    const saved = Storage.get(KEY, 'dark');
    apply(saved);
    if (btn) btn.addEventListener('click', toggle);
  }

  return { init };
})();

/* ─────────────────────────────────────────
   CLOCK & GREETING
───────────────────────────────────────── */
const ClockGreeting = (() => {
  const clockEl    = document.getElementById('clock');
  const dateEl     = document.getElementById('date-display');
  const greetText  = document.getElementById('greeting-text');
  const greetName  = document.getElementById('greeting-name');
  const greetSub   = document.getElementById('greeting-sub');

  // ⭐ Bonus: Custom name
  const editBtn    = document.getElementById('edit-name-btn');
  const modal      = document.getElementById('name-modal');
  const nameInput  = document.getElementById('name-input');
  const saveBtn    = document.getElementById('save-name-btn');
  const cancelBtn  = document.getElementById('cancel-name-btn');
  const KEY_NAME   = 'dashboard_name';

  const DAYS   = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const MONTHS = ['January','February','March','April','May','June',
                  'July','August','September','October','November','December'];

  function getGreeting(hour) {
    if (hour >= 5  && hour < 12) return { text: 'Good Morning',   sub: 'Rise and shine! ☀️' };
    if (hour >= 12 && hour < 17) return { text: 'Good Afternoon', sub: 'Keep pushing forward! 💪' };
    if (hour >= 17 && hour < 21) return { text: 'Good Evening',   sub: 'You\'re doing great today! 🌆' };
    return                               { text: 'Good Night',     sub: 'Rest well, you earned it! 🌙' };
  }

  function pad(n) { return String(n).padStart(2, '0'); }

  function tick() {
    const now  = new Date();
    const h    = now.getHours();
    const m    = now.getMinutes();
    const s    = now.getSeconds();

    if (clockEl) clockEl.textContent = `${pad(h)}:${pad(m)}:${pad(s)}`;

    if (dateEl) {
      dateEl.textContent =
        `${DAYS[now.getDay()]}, ${MONTHS[now.getMonth()]} ${now.getDate()} ${now.getFullYear()}`;
    }

    const g = getGreeting(h);
    if (greetText) greetText.textContent = g.text;
    if (greetSub)  greetSub.textContent  = g.sub;
  }

  function loadName() {
    const name = Storage.get(KEY_NAME, 'Friend');
    if (greetName) greetName.textContent = name;
  }

  function openModal() {
    const current = Storage.get(KEY_NAME, '');
    if (nameInput) nameInput.value = current === 'Friend' ? '' : current;
    if (modal) modal.classList.remove('hidden');
    if (nameInput) nameInput.focus();
  }

  function closeModal() {
    if (modal) modal.classList.add('hidden');
  }

  function saveName() {
    const val = nameInput ? nameInput.value.trim() : '';
    const name = val || 'Friend';
    if (greetName) greetName.textContent = name;
    Storage.set(KEY_NAME, name);
    closeModal();
    Toast.show(`Name updated to "${name}" 👋`, 'success');
  }

  function init() {
    tick();
    setInterval(tick, 1000);
    loadName();

    if (editBtn)   editBtn.addEventListener('click', openModal);
    if (saveBtn)   saveBtn.addEventListener('click', saveName);
    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
    if (modal)     modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
    if (nameInput) nameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') saveName();
      if (e.key === 'Escape') closeModal();
    });
  }

  return { init };
})();

/* ─────────────────────────────────────────
   FOCUS TIMER  ⭐ Bonus: Change Pomodoro time
───────────────────────────────────────── */
const FocusTimer = (() => {
  const display       = document.getElementById('timer-display');
  const label         = document.getElementById('timer-label');
  const ringProgress  = document.getElementById('ring-progress');
  const startBtn      = document.getElementById('timer-start');
  const stopBtn       = document.getElementById('timer-stop');
  const resetBtn      = document.getElementById('timer-reset');
  const durationInput = document.getElementById('timer-duration-input');
  const applyBtn      = document.getElementById('apply-duration-btn');

  const CIRCUMFERENCE = 339.29; // 2π × 54
  const KEY_DURATION  = 'timer_duration';

  let totalSeconds  = 0;
  let remaining     = 0;
  let intervalId    = null;
  let isRunning     = false;

  function pad(n) { return String(n).padStart(2, '0'); }

  function setDisplay(secs) {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    if (display) display.textContent = `${pad(m)}:${pad(s)}`;
  }

  function setRing(secs) {
    if (!ringProgress || totalSeconds === 0) return;
    const fraction  = secs / totalSeconds;
    const offset    = CIRCUMFERENCE * (1 - fraction);
    ringProgress.style.strokeDashoffset = offset;

    // colour feedback
    const pct = (secs / totalSeconds) * 100;
    ringProgress.classList.remove('warning', 'danger');
    if (pct <= 20) ringProgress.classList.add('danger');
    else if (pct <= 40) ringProgress.classList.add('warning');
  }

  function tick() {
    if (remaining <= 0) {
      clearInterval(intervalId);
      isRunning = false;
      if (label) label.textContent = 'Done!';
      setDisplay(0);
      setRing(0);
      Toast.show('⏰ Focus session complete! Great work!', 'success', 4000);
      return;
    }
    remaining--;
    setDisplay(remaining);
    setRing(remaining);
  }

  function start() {
    if (isRunning) return;
    if (remaining === 0) reset();
    isRunning  = true;
    if (label) label.textContent = 'Focus';
    intervalId = setInterval(tick, 1000);
  }

  function stop() {
    clearInterval(intervalId);
    isRunning = false;
    if (label) label.textContent = 'Paused';
  }

  function reset() {
    clearInterval(intervalId);
    isRunning = false;
    remaining = totalSeconds;
    setDisplay(remaining);
    setRing(remaining);
    if (label) label.textContent = 'Focus';
  }

  function applyDuration() {
    const mins = parseInt(durationInput ? durationInput.value : 25, 10);
    if (isNaN(mins) || mins < 1 || mins > 99) {
      Toast.show('Enter a duration between 1 and 99 minutes.', 'error');
      return;
    }
    totalSeconds = mins * 60;
    remaining    = totalSeconds;
    Storage.set(KEY_DURATION, mins);
    reset();
    Toast.show(`Timer set to ${mins} minutes ✅`, 'success');
  }

  function init() {
    const saved = Storage.get(KEY_DURATION, 25);
    if (durationInput) durationInput.value = saved;
    totalSeconds = saved * 60;
    remaining    = totalSeconds;
    setDisplay(remaining);
    setRing(remaining);

    if (startBtn) startBtn.addEventListener('click', start);
    if (stopBtn)  stopBtn.addEventListener('click', stop);
    if (resetBtn) resetBtn.addEventListener('click', reset);
    if (applyBtn) applyBtn.addEventListener('click', applyDuration);
    if (durationInput) durationInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') applyDuration();
    });
  }

  return { init };
})();

/* ─────────────────────────────────────────
   TO-DO LIST
   ⭐ Bonus: Prevent duplicate tasks
   ⭐ Bonus: Sort tasks
───────────────────────────────────────── */
const TodoList = (() => {
  const inputEl  = document.getElementById('todo-input');
  const addBtn   = document.getElementById('todo-add-btn');
  const listEl   = document.getElementById('todo-list');
  const emptyEl  = document.getElementById('todo-empty');
  const countEl  = document.getElementById('todo-count');
  const sortSel  = document.getElementById('todo-sort');
  const KEY      = 'dashboard_todos';

  let tasks = [];

  /* ── helpers ── */
  function save() { Storage.set(KEY, tasks); }

  function genId() { return `t_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`; }

  function normalize(str) { return str.trim().toLowerCase(); }

  function isDuplicate(text, excludeId = null) {
    return tasks.some(t => t.id !== excludeId && normalize(t.text) === normalize(text));
  }

  function getSorted() {
    const mode  = sortSel ? sortSel.value : 'default';
    const copy  = [...tasks];
    if (mode === 'asc')  return copy.sort((a, b) => a.text.localeCompare(b.text));
    if (mode === 'desc') return copy.sort((a, b) => b.text.localeCompare(a.text));
    if (mode === 'done') return copy.sort((a, b) => Number(a.done) - Number(b.done));
    return copy; // default: insertion order
  }

  /* ── render ── */
  function updateCount() {
    const done  = tasks.filter(t => t.done).length;
    const total = tasks.length;
    if (countEl) countEl.textContent =
      total === 0 ? '0 tasks' : `${done}/${total} done`;
  }

  function render() {
    if (!listEl) return;
    listEl.innerHTML = '';

    const sorted = getSorted();

    if (sorted.length === 0) {
      if (emptyEl) emptyEl.style.display = 'block';
      updateCount();
      return;
    }
    if (emptyEl) emptyEl.style.display = 'none';

    sorted.forEach(task => {
      const li = document.createElement('li');
      li.className = `todo-item${task.done ? ' done' : ''}`;
      li.dataset.id = task.id;

      // checkbox
      const chk = document.createElement('input');
      chk.type      = 'checkbox';
      chk.className = 'todo-check';
      chk.checked   = task.done;
      chk.setAttribute('aria-label', 'Mark task as done');
      chk.addEventListener('change', () => toggleDone(task.id));

      // text span
      const span = document.createElement('span');
      span.className   = 'todo-text';
      span.textContent = task.text;

      // action buttons
      const actions = document.createElement('div');
      actions.className = 'todo-item-actions';

      const editBtn = document.createElement('button');
      editBtn.className = 'btn btn-edit btn-sm';
      editBtn.textContent = '✏️';
      editBtn.setAttribute('aria-label', 'Edit task');
      editBtn.addEventListener('click', () => startEdit(task.id, li, span));

      const delBtn = document.createElement('button');
      delBtn.className = 'btn btn-danger btn-sm';
      delBtn.textContent = '🗑️';
      delBtn.setAttribute('aria-label', 'Delete task');
      delBtn.addEventListener('click', () => deleteTask(task.id));

      actions.append(editBtn, delBtn);
      li.append(chk, span, actions);
      listEl.appendChild(li);
    });

    updateCount();
  }

  /* ── actions ── */
  function addTask() {
    const text = inputEl ? inputEl.value.trim() : '';
    if (!text) {
      Toast.show('Please enter a task.', 'error');
      return;
    }
    // ⭐ Prevent duplicate
    if (isDuplicate(text)) {
      Toast.show('Task already exists! No duplicates allowed. 🚫', 'error');
      return;
    }
    tasks.push({ id: genId(), text, done: false });
    save();
    render();
    if (inputEl) inputEl.value = '';
    Toast.show('Task added ✅', 'success');
  }

  function toggleDone(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
      task.done = !task.done;
      save();
      render();
    }
  }

  function deleteTask(id) {
    tasks = tasks.filter(t => t.id !== id);
    save();
    render();
    Toast.show('Task deleted 🗑️');
  }

  function startEdit(id, li, span) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    const editInput = document.createElement('input');
    editInput.className = 'todo-edit-input';
    editInput.value = task.text;
    editInput.setAttribute('aria-label', 'Edit task text');

    li.replaceChild(editInput, span);
    editInput.focus();
    editInput.select();

    function commitEdit() {
      const newText = editInput.value.trim();
      if (!newText) {
        Toast.show('Task cannot be empty.', 'error');
        render();
        return;
      }
      // ⭐ Prevent duplicate (exclude self)
      if (isDuplicate(newText, id)) {
        Toast.show('Another task with that name already exists. 🚫', 'error');
        render();
        return;
      }
      task.text = newText;
      save();
      render();
      Toast.show('Task updated ✅', 'success');
    }

    editInput.addEventListener('blur', commitEdit);
    editInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter')  { editInput.blur(); }
      if (e.key === 'Escape') { render(); }
    });
  }

  function init() {
    tasks = Storage.get(KEY, []);
    render();

    if (addBtn)   addBtn.addEventListener('click', addTask);
    if (inputEl)  inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') addTask();
    });
    if (sortSel)  sortSel.addEventListener('change', render);
  }

  return { init };
})();

/* ─────────────────────────────────────────
   QUICK LINKS
───────────────────────────────────────── */
const QuickLinks = (() => {
  const nameInput = document.getElementById('link-name-input');
  const urlInput  = document.getElementById('link-url-input');
  const addBtn    = document.getElementById('link-add-btn');
  const gridEl    = document.getElementById('links-grid');
  const emptyEl   = document.getElementById('links-empty');
  const KEY       = 'dashboard_links';

  let links = [];

  function save() { Storage.set(KEY, links); }

  function genId() { return `l_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`; }

  function getFavicon(url) {
    try {
      const origin = new URL(url).origin;
      return `https://www.google.com/s2/favicons?domain=${origin}&sz=32`;
    } catch {
      return null;
    }
  }

  function isValidUrl(str) {
    try { new URL(str); return true; } catch { return false; }
  }

  function render() {
    if (!gridEl) return;
    gridEl.innerHTML = '';

    if (links.length === 0) {
      if (emptyEl) emptyEl.style.display = 'block';
      return;
    }
    if (emptyEl) emptyEl.style.display = 'none';

    links.forEach(link => {
      const item = document.createElement('div');
      item.className = 'link-item';
      item.setAttribute('role', 'button');
      item.setAttribute('tabindex', '0');
      item.setAttribute('aria-label', `Open ${link.name}`);

      // favicon
      const favicon = document.createElement('img');
      favicon.className = 'link-favicon';
      const faviconSrc = getFavicon(link.url);
      if (faviconSrc) {
        favicon.src = faviconSrc;
        favicon.alt = '';
        favicon.onerror = () => { favicon.style.display = 'none'; };
      } else {
        favicon.style.display = 'none';
      }

      // label
      const label = document.createElement('span');
      label.textContent = link.name;

      // delete button
      const delBtn = document.createElement('button');
      delBtn.className = 'link-delete-btn';
      delBtn.textContent = '✕';
      delBtn.setAttribute('aria-label', `Delete ${link.name}`);
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteLink(link.id);
      });

      item.append(favicon, label, delBtn);

      // open link on click
      item.addEventListener('click', () => window.open(link.url, '_blank', 'noopener,noreferrer'));
      item.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') window.open(link.url, '_blank', 'noopener,noreferrer');
      });

      gridEl.appendChild(item);
    });
  }

  function addLink() {
    const name = nameInput ? nameInput.value.trim() : '';
    let   url  = urlInput  ? urlInput.value.trim()  : '';

    if (!name) {
      Toast.show('Please enter a label for the link.', 'error');
      return;
    }
    if (!url) {
      Toast.show('Please enter a URL.', 'error');
      return;
    }

    // auto-prepend https:// if missing
    if (!/^https?:\/\//i.test(url)) url = 'https://' + url;

    if (!isValidUrl(url)) {
      Toast.show('Invalid URL. Example: https://google.com', 'error');
      return;
    }

    links.push({ id: genId(), name, url });
    save();
    render();

    if (nameInput) nameInput.value = '';
    if (urlInput)  urlInput.value  = '';
    Toast.show(`Link "${name}" added 🔗`, 'success');
  }

  function deleteLink(id) {
    links = links.filter(l => l.id !== id);
    save();
    render();
    Toast.show('Link removed 🗑️');
  }

  function init() {
    links = Storage.get(KEY, []);
    render();

    if (addBtn) addBtn.addEventListener('click', addLink);
    if (urlInput) urlInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') addLink();
    });
  }

  return { init };
})();

/* ─────────────────────────────────────────
   BOOT
───────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  Theme.init();
  ClockGreeting.init();
  FocusTimer.init();
  TodoList.init();
  QuickLinks.init();
});
