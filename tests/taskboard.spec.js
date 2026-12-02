const { test, expect } = require('@playwright/test');

const initialTitles = [
  '整理选题资料',
  '修改文章开头',
  '检查录屏字幕',
  '补拍手机操作画面',
  '整理文件命名',
  '准备发布配图'
];

const rows = page => page.locator('#task-list .task');
const titles = page => page.locator('#task-list .title');
const error = page => page.locator('#form-error');

async function expectCounts(page, total, pending, completed) {
  await expect(page.locator('#total-count')).toHaveText(String(total));
  await expect(page.locator('#pending-count')).toHaveText(String(pending));
  await expect(page.locator('#completed-count')).toHaveText(String(completed));
}

async function addTask(page, title, priority) {
  await page.locator('#task-title').fill(title);
  if (priority) await page.locator('#priority').selectOption(priority);
  await page.locator('.add').click();
}

async function setRawTitle(page, value) {
  await page.locator('#task-title').evaluate((element, raw) => {
    Object.getOwnPropertyDescriptor(globalThis.HTMLInputElement.prototype, 'value').set.call(element, raw);
    element.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('首次打开且无已保存数据时显示初始 6 条任务及一致计数', async ({ page }) => {
  await expect(rows(page)).toHaveCount(6);
  await expect(titles(page)).toHaveText(initialTitles);
  await expectCounts(page, 6, 4, 2);
});

test('新增任务、标题与优先级在刷新后保留，计数同步', async ({ page }) => {
  await addTask(page, '  写周报  ', '高');
  await expect(titles(page)).toHaveText([...initialTitles, '写周报']);
  await expect(rows(page).last().locator('.priority')).toHaveText('高优先级');
  await expectCounts(page, 7, 5, 2);

  await page.reload();

  await expect(rows(page)).toHaveCount(7);
  const added = rows(page).filter({ hasText: '写周报' });
  await expect(added).toHaveCount(1);
  await expect(added.locator('.title')).toHaveText('写周报');
  await expect(added.locator('.priority')).toHaveText('高优先级');
  await expectCounts(page, 7, 5, 2);
});

test('任务完成与恢复待完成状态在刷新后保留，计数一致', async ({ page }) => {
  const first = rows(page).filter({ hasText: '整理选题资料' });
  await first.locator('input[type="checkbox"]').check();
  await expectCounts(page, 6, 3, 3);

  await page.reload();

  const firstAfterReload = rows(page).filter({ hasText: '整理选题资料' });
  await expect(firstAfterReload.locator('input[type="checkbox"]')).toBeChecked();
  await expect(firstAfterReload).toHaveClass(/done/);
  await expect(firstAfterReload.locator('.status')).toHaveText('已完成');
  await expectCounts(page, 6, 3, 3);

  const completed = rows(page).filter({ hasText: '检查录屏字幕' });
  await completed.locator('input[type="checkbox"]').uncheck();
  await expectCounts(page, 6, 4, 2);

  await page.reload();

  const completedAfterReload = rows(page).filter({ hasText: '检查录屏字幕' });
  await expect(completedAfterReload.locator('input[type="checkbox"]')).not.toBeChecked();
  await expect(completedAfterReload.locator('.status')).toHaveText('待完成');
  await expectCounts(page, 6, 4, 2);
});

// input[type=text] 的 value sanitization 会移除 LF/CR，纯换行实际写入空串，
// 因此单独用例断言该等价关系；混合空白用例覆盖含换行的粘贴输入。
const whitespaceTitles = [
  { name: '半角空格', value: '   ' },
  { name: '全角空格', value: '\u3000\u3000' },
  { name: '制表符', value: '\t\t' },
  { name: '混合空白（含换行，清洗后仍为纯空白）', value: ' \u3000\t\n ' }
];

for (const { name, value } of whitespaceTitles) {
  test(`点击添加时拒绝仅含空白（${name}）的标题`, async ({ page }) => {
    await setRawTitle(page, value);
    await page.locator('.add').click();

    await expect(error(page)).toBeVisible();
    await expect(error(page)).toHaveText('任务标题不能为空，请输入有效标题。');
    await expect(rows(page)).toHaveCount(6);
    await expectCounts(page, 6, 4, 2);
  });

  test(`按 Enter 提交时拒绝仅含空白（${name}）的标题`, async ({ page }) => {
    await setRawTitle(page, value);
    await page.locator('#task-title').press('Enter');

    await expect(error(page)).toBeVisible();
    await expect(error(page)).toHaveText('任务标题不能为空，请输入有效标题。');
    await expect(rows(page)).toHaveCount(6);
    await expectCounts(page, 6, 4, 2);
  });
}

test('换行经单行 input 清洗为空串，等价空标题且按钮与 Enter 均拒绝', async ({ page }) => {
  await setRawTitle(page, '\n\n');
  await expect(page.locator('#task-title')).toHaveValue('');

  await page.locator('.add').click();
  await expect(error(page)).toBeVisible();
  await expect(rows(page)).toHaveCount(6);

  await setRawTitle(page, '\n');
  await expect(page.locator('#task-title')).toHaveValue('');
  await page.locator('#task-title').press('Enter');
  await expect(error(page)).toBeVisible();
  await expect(rows(page)).toHaveCount(6);
});

const zeroWidthTitles = [
  { name: '零宽空格 U+200B', value: '\u200B\u200B' },
  { name: '零宽非连接符 U+200C', value: '\u200C' },
  { name: '零宽连接符 U+200D', value: '\u200D' },
  { name: '零宽不换行空格 U+FEFF', value: '\uFEFF' },
  { name: '空白与零宽字符混合', value: ' \u200B\u3000\t ' }
];

for (const { name, value } of zeroWidthTitles) {
  test(`拒绝仅含零宽字符（${name}）的标题`, async ({ page }) => {
    await setRawTitle(page, value);
    await page.locator('.add').click();

    await expect(error(page)).toBeVisible();
    await expect(error(page)).toHaveText('任务标题不能为空，请输入有效标题。');
    await expect(rows(page)).toHaveCount(6);
    await expectCounts(page, 6, 4, 2);
  });
}

test('正常标题中的零宽连接符不会被误拒或移除', async ({ page }) => {
  const title = '👨‍👩‍👧 家庭';
  await addTask(page, title);

  await expect(rows(page)).toHaveCount(7);
  await expect(rows(page).last().locator('.title')).toHaveText(title);
});

test('正常标题去除首尾空白后保存，并清除错误提示', async ({ page }) => {
  await setRawTitle(page, ' \u3000写周报\t ');
  await page.locator('#task-title').press('Enter');

  await expect(rows(page)).toHaveCount(7);
  await expect(rows(page).last().locator('.title')).toHaveText('写周报');
  await expect(error(page)).toBeHidden();
  await expectCounts(page, 7, 5, 2);
});

test('已完成筛选与搜索同时生效，切换筛选和清空关键词均恢复预期', async ({ page }) => {
  await page.locator('.filter[data-status="completed"]').click();
  await page.locator('#search').fill('整理');

  await expect(rows(page)).toHaveCount(1);
  await expect(titles(page)).toHaveText(['整理文件命名']);
  await expect(rows(page).filter({ hasText: '整理选题资料' })).toHaveCount(0);

  await page.locator('#search').fill('');
  await expect(rows(page)).toHaveCount(2);
  await expect(titles(page)).toHaveText(['检查录屏字幕', '整理文件命名']);

  await page.locator('.filter[data-status="pending"]').click();
  await page.locator('#search').fill('整理');
  await expect(rows(page)).toHaveCount(1);
  await expect(titles(page)).toHaveText(['整理选题资料']);

  await page.locator('.filter[data-status="all"]').click();
  await expect(rows(page)).toHaveCount(2);
  await expect(titles(page)).toHaveText(['整理选题资料', '整理文件命名']);

  await page.locator('#search').fill('');
  await expect(rows(page)).toHaveCount(6);
  await expectCounts(page, 6, 4, 2);
});
