const { test, expect } = require('@playwright/test');

const rows = page => page.locator('#task-list .task');
const titles = page => page.locator('#task-list .title');
const statuses = page => page.locator('#task-list .status');
const search = page => page.locator('#search');

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('已完成筛选下按 Esc 清空搜索并只显示已完成任务', async ({ page }) => {
  await page.locator('.filter[data-status="completed"]').click();
  await search(page).fill('整理');
  await expect(search(page)).toBeFocused();
  await expect(rows(page)).toHaveCount(2);

  await search(page).press('Escape');

  await expect(search(page)).toHaveValue('');
  await expect(rows(page)).toHaveCount(2);
  await expect(titles(page)).toHaveText(['检查录屏字幕', '整理文件命名']);
  await expect(statuses(page)).toHaveText(['已完成', '已完成']);
  await expect(page.locator('.filter[data-status="completed"]')).toHaveAttribute('aria-pressed', 'true');
});

test('待完成筛选下按 Esc 恢复待完成列表', async ({ page }) => {
  await page.locator('.filter[data-status="pending"]').click();
  await search(page).fill('整理');
  await expect(rows(page)).toHaveCount(2);

  await search(page).press('Escape');

  await expect(search(page)).toHaveValue('');
  await expect(rows(page)).toHaveCount(4);
  await expect(titles(page)).toHaveText(['整理选题资料', '修改文章开头', '补拍手机操作画面', '准备发布配图']);
  await expect(statuses(page)).toHaveText(['待完成', '待完成', '待完成', '待完成']);
});

test('全部筛选下按 Esc 清空搜索恢复全部任务', async ({ page }) => {
  await search(page).fill('整理');
  await expect(rows(page)).toHaveCount(2);

  await search(page).press('Escape');

  await expect(search(page)).toHaveValue('');
  await expect(rows(page)).toHaveCount(6);
});

test('空搜索框按 Esc 不报错、不修改任务数据且保留当前筛选', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));

  await page.locator('.filter[data-status="completed"]').click();
  const before = await titles(page).allTextContents();
  await expect(rows(page)).toHaveCount(2);

  await search(page).focus();
  await search(page).press('Escape');

  await expect(search(page)).toHaveValue('');
  await expect(rows(page)).toHaveCount(2);
  expect(await titles(page).allTextContents()).toEqual(before);
  await expect(page.locator('.filter[data-status="completed"]')).toHaveAttribute('aria-pressed', 'true');
  expect(errors).toEqual([]);
});

test('原有输入搜索与切换筛选仍可用', async ({ page }) => {
  await search(page).fill('整理');
  await expect(rows(page)).toHaveCount(2);

  await search(page).fill('');
  await page.locator('.filter[data-status="completed"]').click();
  await expect(rows(page)).toHaveCount(2);

  await page.locator('.filter[data-status="pending"]').click();
  await expect(rows(page)).toHaveCount(4);

  await page.locator('.filter[data-status="all"]').click();
  await expect(rows(page)).toHaveCount(6);
});
