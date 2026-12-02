const { test, expect } = require('@playwright/test');

const rows = page => page.locator('#task-list .task');
const titleInput = page => page.locator('#task-title');
const titleCount = page => page.locator('#title-count');

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('初始空输入显示已输入 0 字且有可访问名称', async ({ page }) => {
  await expect(titleCount(page)).toHaveText('已输入 0 字');
  await expect(page.getByRole('status', { name: '标题字数统计' })).toHaveText('已输入 0 字');
  await expect(titleInput(page)).toHaveAttribute('aria-describedby', 'title-count');
});

test('输入、粘贴与删除时字数同步更新', async ({ page }) => {
  await titleInput(page).fill('整理资料');
  await expect(titleCount(page)).toHaveText('已输入 4 字');

  await titleInput(page).fill('');
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.evaluate(() => navigator.clipboard.writeText('Review'));
  await titleInput(page).focus();
  await page.keyboard.press('Control+V');
  await expect(titleInput(page)).toHaveValue('Review');
  await expect(titleCount(page)).toHaveText('已输入 6 字');

  await titleInput(page).press('Backspace');
  await expect(titleCount(page)).toHaveText('已输入 5 字');

  await titleInput(page).fill('');
  await expect(titleCount(page)).toHaveText('已输入 0 字');
});

test('成功新增并清空标题后字数回到 0', async ({ page }) => {
  await titleInput(page).fill('写周报');
  await expect(titleCount(page)).toHaveText('已输入 3 字');

  await page.locator('.add').click();

  await expect(titleInput(page)).toHaveValue('');
  await expect(titleCount(page)).toHaveText('已输入 0 字');
  await expect(rows(page)).toHaveCount(7);
});

test('新增失败且输入保留时字数保持对应值', async ({ page }) => {
  await titleInput(page).fill('   ');
  await expect(titleCount(page)).toHaveText('已输入 3 字');

  await page.locator('.add').click();

  await expect(titleInput(page)).toHaveValue('   ');
  await expect(titleCount(page)).toHaveText('已输入 3 字');
  await expect(rows(page)).toHaveCount(6);
});

test('不增加长度限制，长标题可正常输入和新增', async ({ page }) => {
  const longTitle = '任'.repeat(120);
  await titleInput(page).fill(longTitle);

  await expect(titleCount(page)).toHaveText('已输入 120 字');
  expect(await titleInput(page).getAttribute('maxlength')).toBeNull();

  await page.locator('.add').click();
  await expect(titleCount(page)).toHaveText('已输入 0 字');
  await expect(rows(page)).toHaveCount(7);
});

test('字数提示不遮挡输入框和添加按钮', async ({ page }) => {
  const inputBox = await titleInput(page).boundingBox();
  const countBox = await titleCount(page).boundingBox();
  const buttonBox = await page.locator('.add').boundingBox();

  const intersects = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

  expect(intersects(inputBox, countBox)).toBe(false);
  expect(intersects(buttonBox, countBox)).toBe(false);
});
