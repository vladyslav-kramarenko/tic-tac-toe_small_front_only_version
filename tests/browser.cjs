const { chromium } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const base = process.env.SITE || 'http://127.0.0.1:4173';
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const errors = [];
  page.on('pageerror', error => errors.push(error.stack || String(error)));

  try {
    let response = await page.goto(base + '/', { waitUntil: 'networkidle' });
    assert.equal(response.status(), 200);
    assert.match(await page.title(), /Tic Tac Toe/);
    assert.equal(await page.locator('#board button').count(), 9);
    assert.equal(await page.locator('button[data-difficulty]').count(), 3);
    assert.match(await page.locator('#arena-title').innerText(), /Your turn/);
    assert.equal(await page.locator('[data-difficulty="medium"]').getAttribute('aria-pressed'), 'true');

    // The bot delay must lock ALL empty squares synchronously.
    await page.locator('[data-cell="0"]').click();
    assert.equal(await page.locator('[data-cell="0"]').getAttribute('data-value'), 'human');
    assert.equal(await page.locator('[data-cell="1"]').isDisabled(), true);
    assert.match(await page.locator('#arena-title').innerText(), /Bot is thinking/);
    await page.waitForTimeout(620);
    assert.equal(await page.locator('[data-value="bot"]').count(), 1);
    assert.equal(await page.locator('[data-value="human"]').count(), 1);

    // Settings reset the board and the appropriate buttons stay accessible.
    await page.locator('button[data-difficulty="hard"]').click();
    assert.equal(await page.locator('button[data-difficulty="hard"]').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('[data-value="human"], [data-value="bot"]').count(), 0);
    await page.locator('input[name="mark"][value="O"]').check({ force: true });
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

    response = await page.goto(base + '/unlisted-route', { waitUntil: 'networkidle' });
    assert.equal(response.status(), 200); // SPA fallback returns HTML; UI shows not found.
    assert.equal(await page.locator('#not-found-screen').isVisible(), true);
    const iconResponse = await page.request.get(base + '/favicon.svg');
    const sitemapResponse = await page.request.get(base + '/sitemap.xml');
    assert.equal(iconResponse.status(), 200);
    assert.equal(sitemapResponse.status(), 200);
    assert.deepEqual(errors, []);
    console.log('PASS: mobile browser, turns, hard bot, symbol toggle, reset, deep links and static assets.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
