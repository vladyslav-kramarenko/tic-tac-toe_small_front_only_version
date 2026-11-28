const { chromium } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const base = process.env.SITE || 'http://127.0.0.1:4173';
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: 'dark' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.stack || String(error)));

  try {
    let response = await page.goto(base + '/', { waitUntil: 'networkidle' });
    assert.equal(response.status(), 200);
    assert.match(await page.title(), /Tic Tac Toe/);
    assert.equal(await page.locator('#board button').count(), 9);
    assert.equal(await page.locator('button[data-difficulty]').count(), 6);
    assert.match(await page.locator('#arena-title').innerText(), /Your turn/);
    assert.equal(await page.locator('.mobile-difficulties [data-difficulty="medium"]').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('.mobile-controls').isVisible(), true);
    assert.equal(await page.locator('.control-panel').isVisible(), false);
    assert.equal(await page.locator('.intro').isVisible(), false);
    const initialBoard = await page.locator('#board').boundingBox();
    assert.ok(initialBoard && initialBoard.y < 245,
      'Board begins too far down the mobile screen: ' + initialBoard?.y);
    assert.ok(initialBoard.y + initialBoard.height < 700,
      'Board not fully visible without scrolling: ' + JSON.stringify(initialBoard));
    assert.equal(await page.evaluate(() => scrollY), 0);

    // The header remains compact, even with two native selection controls.
    assert.equal(await page.locator('#language-select').count(), 1);
    assert.equal(await page.locator('#theme-select').count(), 1);
    assert.ok((await page.locator('.site-header').boundingBox()).height <= 61);
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');

    await page.locator('#theme-select').selectOption('light');
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'light');
    const lightColor = await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
    await page.locator('#theme-select').selectOption('dark');
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
    const darkColor = await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
    assert.notEqual(darkColor, lightColor, 'Dark and light backgrounds must differ');

    await page.locator('#language-select').selectOption('ru');
    assert.equal(await page.locator('#arena-title').innerText(), 'Ваш ход');
    assert.equal(await page.locator('.mobile-difficulties [data-difficulty="hard"]').innerText(), 'Сложно');
    assert.equal(await page.evaluate(() => document.documentElement.lang), 'ru');
    await page.reload({ waitUntil: 'networkidle' });
    assert.equal(await page.locator('#language-select').inputValue(), 'ru');
    assert.equal(await page.locator('#theme-select').inputValue(), 'dark');
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
    assert.equal(await page.locator('#arena-title').innerText(), 'Ваш ход');
    await page.locator('#language-select').selectOption('en');
    await page.locator('#theme-select').selectOption('system');
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
    await page.emulateMedia({ colorScheme: 'light' });
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'light');
    await page.emulateMedia({ colorScheme: 'dark' });
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
    await page.locator('#theme-select').selectOption('light');
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'light');

    // The bot delay must lock ALL empty squares synchronously.
    await page.locator('[data-cell="0"]').click();
    assert.equal(await page.locator('[data-cell="0"]').getAttribute('data-value'), 'human');
    assert.equal(await page.locator('[data-cell="1"]').isDisabled(), true);
    assert.match(await page.locator('#arena-title').innerText(), /Bot is thinking/);
    await page.locator('#language-select').selectOption('fr');
    assert.match(await page.locator('#arena-title').innerText(), /réfléchit/);
    assert.equal(await page.locator('[data-value="human"]').count(), 1);
    assert.equal(await page.locator('[data-value="bot"]').count(), 0);
    await page.locator('#language-select').selectOption('en');
    await page.waitForTimeout(620);
    assert.equal(await page.locator('[data-value="bot"]').count(), 1);
    assert.equal(await page.locator('[data-value="human"]').count(), 1);

    // Settings reset the board and the appropriate buttons stay accessible.
    await page.locator('.mobile-difficulties button[data-difficulty="hard"]').click();
    assert.equal(await page.locator('.mobile-difficulties [data-difficulty="hard"]').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('.control-panel [data-difficulty="hard"]').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('[data-value="human"], [data-value="bot"]').count(), 0);
    await page.locator('.mobile-marks button[data-mark="O"]').click();
    assert.equal(await page.locator('.mobile-marks button[data-mark="O"]').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('#player-symbol').innerText(), '○');
    await page.locator('[data-cell="0"]').click();
    await page.waitForTimeout(620);
    assert.equal(await page.locator('[data-value="human"]').count(), 1);
    assert.equal(await page.locator('[data-value="bot"]').count(), 1);
    assert.match(await page.locator('[data-cell="0"]').getAttribute('aria-label'), /your mark/);

    await page.locator('#reset-button').click();
    assert.equal(await page.locator('[data-value="human"], [data-value="bot"]').count(), 0);
    assert.equal(await page.locator('[data-cell="4"]').isDisabled(), false);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(overflow <= 1, 'Mobile layout overflows by ' + overflow + 'px');

    // Match smaller mobile browsers: the board remains visible without scrolling.
    await page.setViewportSize({ width: 360, height: 640 });
    const small = await page.locator('#board').boundingBox();
    assert.ok(small && small.y < 225 && small.y + small.height <= 625,
      'Small-phone fold failure: ' + JSON.stringify(small));
    const smallOverflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(smallOverflow <= 1, 'Small-phone overflow: ' + smallOverflow);

    // Preserve the existing desktop controls/layout.
    await page.setViewportSize({ width: 320, height: 700 });
    const narrowOverflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(narrowOverflow <= 1, 'Header or locale controls overflow a narrow phone: ' + narrowOverflow);
    await page.setViewportSize({ width: 1280, height: 850 });
    assert.equal(await page.locator('.mobile-controls').isVisible(), false);
    assert.equal(await page.locator('.control-panel').isVisible(), true);
    assert.equal(await page.locator('.intro').isVisible(), true);
    await page.setViewportSize({ width: 390, height: 844 });

    // Preserve old Angular deep links with HTML fallback.
    response = await page.goto(base + '/game_room/bot_confrontation', { waitUntil: 'networkidle' });
    assert.equal(response.status(), 200);
    assert.equal(await page.locator('#board button').count(), 9);
    response = await page.goto(base + '/game_room/start', { waitUntil: 'networkidle' });
    assert.equal(response.status(), 200);
    assert.equal(await page.locator('#board button').count(), 9);
    response = await page.goto(base + '/terms_and_conditions', { waitUntil: 'networkidle' });
    assert.equal(response.status(), 200);
    assert.equal(await page.locator('#about-screen').isVisible(), true);
    await page.locator('#language-select').selectOption('de');
    assert.match(await page.locator('#about-screen h1').innerText(), /ganz einfach/);
    assert.match(await page.title(), /Datenschutz/);
    await page.goto(base + '/game_room/bot_confrontation', { waitUntil: 'networkidle' });
    assert.equal(await page.locator('#language-select').inputValue(), 'de');
    assert.match(await page.locator('#arena-title').innerText(), /Du bist dran/);

    response = await page.goto(base + '/unlisted-route', { waitUntil: 'networkidle' });
    assert.equal(response.status(), 200); // SPA fallback returns HTML; UI shows not found.
    assert.equal(await page.locator('#not-found-screen').isVisible(), true);
    assert.match(await page.locator('#not-found-screen h1').innerText(), /Falsches Feld/);
    await page.locator('#language-select').selectOption('uk');
    assert.match(await page.locator('#not-found-screen h1').innerText(), /Не та клітинка/);
    await page.locator('#language-select').selectOption('en');
    const iconResponse = await page.request.get(base + '/favicon.svg');
    const sitemapResponse = await page.request.get(base + '/sitemap.xml');
    assert.equal(iconResponse.status(), 200);
    assert.equal(sitemapResponse.status(), 200);
    assert.deepEqual(errors, []);
    console.log('PASS: 5 languages, three themes, system updates, game state preservation, mobile fold, desktop and deep links.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
