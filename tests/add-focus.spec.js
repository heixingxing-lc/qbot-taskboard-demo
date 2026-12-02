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
const titleInput = page => page.locator('#task-title');

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('点击添加成功后清空标题、保持优先级并重新聚焦', async ({ page }) => {
  await titleInput(page).fill('写周报');
  await page.locator('#priority').selectOption('高');
  await page.locator('.add').click();

  await expect(titleInput(page)).toHaveValue('');
  await expect(titleInput(page)).toBeFocused();
  await expect(page.locator('#priority')).toHaveValue('高');
  await expect(rows(page)).toHaveCount(7);
  await expect(rows(page).last().locator('.title')).toHaveText('写周报');
  await expect(rows(page).last().locator('.priority')).toHaveText('高优先级');
});

test('焦点恢复后直接按 Enter 新增下一条且不重复提交', async ({ page }) => {
  await titleInput(page).fill('第一项');
  await titleInput(page).press('Enter');

  await expect(titleInput(page)).toBeFocused();
  await expect(titleInput(page)).toHaveValue('');
  await expect(rows(page)).toHaveCount(7);

  await titleInput(page).fill('第二项');
  await titleInput(page).press('Enter');

  await expect(rows(page)).toHaveCount(8);
  await expect(rows(page).filter({ hasText: '第一项' })).toHaveCount(1);
  await expect(rows(page).filter({ hasText: '第二项' })).toHaveCount(1);
  await expect(titleInput(page)).toBeFocused();
});

const invalidTitles = [
  { name: '空字符串', value: '', retained: '' },
  { name: '半角空格', value: '   ', retained: '   ' },
  { name: '全角空格', value: '\u3000\u3000', retained: '\u3000\u3000' },
  { name: '制表符', value: '\t', retained: '\t' },
  { name: '换行（清洗为空串）', value: '\n', retained: '' }
];

for (const { name, value, retained } of invalidTitles) {
  test(`未成功新增（${name}）时保留输入且不创建空任务`, async ({ page }) => {
    await titleInput(page).fill(value);
    await page.locator('.add').click();

    await expect(titleInput(page)).toHaveValue(retained);
    await expect(rows(page)).toHaveCount(6);
    await expect(titles(page)).toHaveText(initialTitles);
  });
}
