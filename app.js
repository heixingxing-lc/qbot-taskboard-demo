const initialTasks = [
  { id: 1, title: '整理选题资料', priority: '高', completed: false },
  { id: 2, title: '修改文章开头', priority: '高', completed: false },
  { id: 3, title: '检查录屏字幕', priority: '中', completed: true },
  { id: 4, title: '补拍手机操作画面', priority: '中', completed: false },
  { id: 5, title: '整理文件命名', priority: '低', completed: true },
  { id: 6, title: '准备发布配图', priority: '低', completed: false }
];

const tasks = initialTasks.map(task => ({ ...task }));
const list = document.querySelector('#task-list');
const titleInput = document.querySelector('#task-title');
const prioritySelect = document.querySelector('#priority');
const titleCount = document.querySelector('#title-count');
let nextId = 7;
let activeStatus = 'all';
let query = '';

function renderTasks() {
  const visible = query
    ? tasks.filter(task => task.title.toLowerCase().includes(query.toLowerCase()))
    : tasks.filter(task => activeStatus === 'all' || (activeStatus === 'completed' ? task.completed : !task.completed));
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
      renderTasks();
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

function updateTitleCount() {
  titleCount.textContent = `已输入 ${Array.from(titleInput.value).length} 字`;
}

document.querySelector('#add-form').addEventListener('submit', event => {
  event.preventDefault();
  const title = titleInput.value.trim();
  if (!title) {
    titleInput.focus();
    return;
  }
  tasks.push({
    id: nextId++,
    title,
    priority: prioritySelect.value,
    completed: false
  });
  titleInput.value = '';
  updateTitleCount();
  renderTasks();
});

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

titleInput.addEventListener('input', updateTitleCount);

updateTitleCount();
renderSummary();
renderTasks();
