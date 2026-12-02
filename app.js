const STORAGE_KEY = 'qbot-taskboard.tasks.v1';
const PRIORITIES = ['高', '中', '低'];
const ZERO_WIDTH_PATTERN = /[\u200B-\u200D\uFEFF]/g;
const initialTasks = [
  { id: 1, title: '整理选题资料', priority: '高', completed: false },
  { id: 2, title: '修改文章开头', priority: '高', completed: false },
  { id: 3, title: '检查录屏字幕', priority: '中', completed: true },
  { id: 4, title: '补拍手机操作画面', priority: '中', completed: false },
  { id: 5, title: '整理文件命名', priority: '低', completed: true },
  { id: 6, title: '准备发布配图', priority: '低', completed: false }
];

const list = document.querySelector('#task-list');
const titleInput = document.querySelector('#task-title');
const prioritySelect = document.querySelector('#priority');
const formError = document.querySelector('#form-error');
let activeStatus = 'all';
let query = '';
const tasks = loadTasks();
let nextId = tasks.reduce((max, task) => Math.max(max, task.id), 0) + 1;

function loadTasks() {
  let raw;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    return initialTasks.map(task => ({ ...task }));
  }
  if (raw === null) return initialTasks.map(task => ({ ...task }));

  try {
    const saved = JSON.parse(raw);
    if (!Array.isArray(saved)) return initialTasks.map(task => ({ ...task }));
    return saved
      .filter(task => task && typeof task.title === 'string' && typeof task.completed === 'boolean')
      .map((task, index) => ({
        id: Number.isInteger(task.id) ? task.id : index + 1,
        title: task.title,
        priority: PRIORITIES.includes(task.priority) ? task.priority : '中',
        completed: task.completed
      }));
  } catch {
    return initialTasks.map(task => ({ ...task }));
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // Storage may be unavailable; keep the in-memory board working.
  }
}

function matchesStatus(task) {
  return activeStatus === 'all' || (activeStatus === 'completed' ? task.completed : !task.completed);
}

function matchesQuery(task) {
  return !query || task.title.toLowerCase().includes(query.toLowerCase());
}

function renderTasks() {
  const visible = tasks.filter(task => matchesStatus(task) && matchesQuery(task));
  list.replaceChildren();
  visible.forEach(task => {
    const row = document.createElement('li');
    row.className = 'task' + (task.completed ? ' done' : '');
    row.dataset.id = task.id;
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = task.completed;
    check.setAttribute('aria-label', (task.completed ? '恢复待完成：' : '标记完成：') + (task.title || '空标题任务'));
    check.addEventListener('change', () => {
      task.completed = check.checked;
      saveTasks();
      renderTasks();
      renderSummary();
    });
    const title = document.createElement('span');
    title.className = 'title';
    title.textContent = task.title;
    const priority = document.createElement('span');
    priority.className = 'priority ' + ({ '高': 'high', '中': 'medium', '低': 'low' }[task.priority]);
    priority.textContent = task.priority + '优先级';
    const status = document.createElement('span');
    status.className = 'status';
    status.textContent = task.completed ? '已完成' : '待完成';
    row.append(check, title, priority, status);
    list.append(row);
  });
}

function renderSummary() {
  document.querySelector('#total-count').textContent = tasks.length;
  document.querySelector('#pending-count').textContent = tasks.filter(task => !task.completed).length;
  document.querySelector('#completed-count').textContent = tasks.filter(task => task.completed).length;
}

function showError(message) {
  formError.hidden = false;
  formError.textContent = message;
}

function clearError() {
  formError.textContent = '';
  formError.hidden = true;
}

function normalizeTitle(value) {
  const title = value.trim();
  if (!title) return '';
  return title.replace(ZERO_WIDTH_PATTERN, '').trim() ? title : '';
}

document.querySelector('#add-form').addEventListener('submit', event => {
  event.preventDefault();
  const title = normalizeTitle(titleInput.value);
  if (!title) {
    showError('任务标题不能为空，请输入有效标题。');
    titleInput.focus();
    return;
  }
  tasks.push({ id: nextId++, title, priority: prioritySelect.value, completed: false });
  saveTasks();
  titleInput.value = '';
  clearError();
  renderTasks();
  renderSummary();
});

titleInput.addEventListener('input', clearError);

document.querySelectorAll('[data-status]').forEach(button => {
  button.addEventListener('click', () => {
    activeStatus = button.dataset.status;
    document.querySelectorAll('[data-status]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    renderTasks();
  });
});

document.querySelector('#search').addEventListener('input', event => {
  query = event.target.value;
  renderTasks();
});

renderSummary();
renderTasks();
