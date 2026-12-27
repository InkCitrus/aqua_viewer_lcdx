import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const card = { id: 1, extId: 12345678, default: true };
  const user = { id: 1, name: 'Fixture', roles: [], cards: [card], defaultCard: card, games: ['maimai2'] };
  await page.addInitScript((user) => {
    localStorage.setItem('currentAccount', JSON.stringify({ tokenType: 'Bearer', accessToken: 'fixture' }));
    localStorage.setItem('currentUser', JSON.stringify(user));
    localStorage.setItem('lang', 'zh');
    localStorage.setItem('themeFamily', 'legacy');
    localStorage.setItem('dbVersion', '6');
  }, user);

  // Two attempts at the same chart must be distinguished by the selected playlog.
  const song = { musicId: 10002, name: 'Fixture Beta DX', details: [null, null, { levelDecimal: 110 }] };
  const play = {
    musicId: song.musicId, level: 2, trackNo: 2, playlogId: 102, placeName: 'Fixture Arcade',
    playDate: '2026-08-30T09:30:00+08:00', userPlayDate: '2026-08-30T09:30:00+08:00',
    playerNum: 1, isClear: true, comboStatus: 1, syncStatus: 0, achievement: 987_654, scoreRank: 9,
    deluxscore: 980, maxCombo: 341, totalCombo: 341, beforeRating: 14000, afterRating: 14003,
    isCriticalDisp: true, isFastLateDisp: true, fastCount: 12, lateCount: 18,
    isTap: true, tapCriticalPerfect: 205, tapPerfect: 10, tapGreat: 4, tapGood: 1, tapMiss: 0,
    isHold: true, holdCriticalPerfect: 37, holdPerfect: 2, holdGreat: 1, holdGood: 0, holdMiss: 0,
    isSlide: true, slideCriticalPerfect: 55, slidePerfect: 3, slideGreat: 2, slideGood: 0, slideMiss: 0,
    isTouch: true, touchCriticalPerfect: 13, touchPerfect: 1, touchGreat: 0, touchGood: 0, touchMiss: 0,
    isBreak: true, breakCriticalPerfect: 6, breakPerfect: 1, breakGreat: 0, breakGood: 0, breakMiss: 0,
  };
  const earlier = {
    ...play, playlogId: 101, trackNo: 1,
    playDate: '2026-08-30T09:26:00+08:00', userPlayDate: '2026-08-30T09:26:00+08:00',
    achievement: 970_005, scoreRank: 8, deluxscore: 960, tapCriticalPerfect: 185, tapPerfect: 30,
  };
  const unknown = {
    ...play, musicId: 110001, level: 9, playlogId: 99, isTouch: false, playerNum: 2, vsRank: 1,
    playedUserName1: 'Guest A', playedMusicLevel1: 9, maxSync: 201, totalSync: 554, syncStatus: 5,
    characterId1: 42, characterLevel1: 27, characterAwakening1: 2, afterRating: 13999,
  };
  const responses: Record<string, unknown> = {
    '/api/account/status': { data: { banned: false, eulaRequired: false } },
    '/api/user/me': { status: { code: 92001 }, data: user },
    '/api/static/dbVersion': { state: 'Success', version: { major: 6 } },
    '/api/game/maimai2/data/musicList': [song],
    '/api/game/maimai2/recent': { content: [play, earlier, unknown], totalElements: 3 },
  };
  await page.route('/api/**', (route) => route.fulfill({
    json: responses[new URL(route.request().url()).pathname] ?? [],
  }));
  // Exercise the offline labels without sending test results to an image host.
  await page.route('https://maimaidx-eng.com/**', (route) => route.abort());
  await page.route('**/assets/mai2/**', (route) => route.abort());
  await page.goto('/mai2/recent');
});

test('each recent play opens its own result and returns to the same list', async ({ page }) => {
  const cards = page.locator('.record > .panel');
  const details = cards.first().getByRole('button', { name: '详细信息' });
  await details.click();
  const dialog = page.getByRole('dialog');
  for (const [index, score, taps] of [[0, '98.7654', 205], [1, '97.0005', 185]] as const) {
    await cards.nth(index).getByRole('button', { name: '生成仿制界面' }).click();
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('Fixture Beta DX');
    await expect(dialog).toContainText(score);
    await expect(dialog).toContainText(index === 0 ? '980 / 1,023' : '960 / 1,023');
    await expect(dialog).toContainText(index === 0 ? 'TRACK 02' : 'TRACK 01');
    await expect(dialog.getByRole('row', { name: /TAP/ })).toContainText(String(taps));
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL('/mai2/recent');
    await expect(cards.nth(index).getByRole('button', { name: '生成仿制界面' })).toBeFocused();
    await expect(details).toHaveAttribute('aria-expanded', 'true');
  }
});

test('multiplayer preview works without catalog data or images', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.getByRole('button', { name: '生成仿制界面' }).nth(2).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('musicId:110001');
  await expect(dialog).toContainText('UTAGE');
  await expect(dialog).toContainText('Lv27');
  await expect(dialog).toContainText('201/554');
  await expect(dialog).toContainText('(-1)');
  await expect(dialog.getByRole('row', { name: /TOUCH/ }).getByRole('cell')).toHaveText(['', '', '', '', '']);
  const frame = dialog.locator('.log-frame');
  expect(await frame.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  const name = dialog.getByText('Guest A');
  await expect(name).toBeVisible();
  await dialog.getByRole('button', { name: 'マッチングプレイヤーの表示' }).click();
  await expect(name).toBeHidden();
  const venue = dialog.getByText('Fixture Arcade');
  await expect(venue).toBeVisible();
  await dialog.getByRole('button', { name: '店舗名の表示' }).click();
  await expect(venue).toBeHidden();
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();
});
