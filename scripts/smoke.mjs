// Optional end-to-end smoke test. See TESTING.md §5.
//   npm i -D playwright && npx playwright install chromium
//   npm run dev   (in another terminal)
//   node scripts/smoke.mjs http://localhost:5173/
import { chromium } from 'playwright';

const BASE = process.argv[2] || 'http://localhost:5173/';
const ALGOS = [
  'sorting/bubble-sort', 'sorting/selection-sort', 'sorting/insertion-sort', 'sorting/merge-sort', 'sorting/quick-sort',
  'sorting/heap-sort', 'sorting/counting-sort', 'searching/linear-search', 'searching/binary-search', 'searching/jump-search',
  'graphs/bfs', 'graphs/dfs', 'graphs/dijkstra', 'pathfinding/grid-bfs', 'pathfinding/a-star', 'error-detection/checksum', 'error-detection/crc',
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
let failed = 0;
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
const check = (cond, msg) => {
  if (!cond) failed++;
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${msg}`);
};
const go = async (hash) => {
  await page.goto(BASE + '#' + hash);
  await page.waitForTimeout(300);
};

// 1. Every algorithm: scrub, end, play, shuffle.
for (const a of ALGOS) {
  await go('/' + a);
  const tl = page.locator('.timeline');
  await tl.scrollIntoViewIfNeeded();
  const box = await tl.boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.keyboard.press('End');
  const atEnd = await page.locator('.step-count').innerText();
  const [, cur, total] = atEnd.match(/Step (\d+) of (\d+)/);
  check(cur === total, `${a}: reaches the last step (${total} steps)`);
  await page.keyboard.press('Home');
  await page.keyboard.press('Space');
  await page.waitForTimeout(600);
  await page.keyboard.press('Space');
  await page.keyboard.press('r');
}

// 2. Key interactions.
await go('/sorting/insertion-sort');
await page.getByRole('button', { name: 'Edit values' }).click();
await page.locator('.tb-edit input').fill('5, 3, x');
await page.getByRole('button', { name: 'Use these values' }).click();
check(await page.locator('.field-error').isVisible(), 'invalid custom value shows an inline error');

await go('/error-detection/checksum');
await page.locator('.cs-received button.bit').first().click();
await page.keyboard.press('End');
check((await page.locator('.verdict').innerText()).startsWith('Rejected'), 'checksum detects a flipped bit');

await go('/error-detection/crc');
await page.locator('.ch-row button.bit').first().click();
await page.keyboard.press('End');
check((await page.locator('.verdict').innerText()).startsWith('Rejected'), 'CRC detects a flipped bit');

await go('/');
await page.keyboard.press('Control+k');
await page.keyboard.type('a*');
await page.keyboard.press('Enter');
await page.waitForTimeout(300);
check(page.url().endsWith('#/pathfinding/a-star'), 'quick open navigates');

// 3. Phone width: nothing wider than the screen.
await page.setViewportSize({ width: 390, height: 844 });
for (const a of ['/', ...ALGOS.map((x) => '/' + x)]) {
  await go(a);
  const over = await page.evaluate(() => {
    let max = 0;
    for (const el of document.querySelectorAll('main *')) {
      if (el.closest('.stage-net, .stage-search, .seg')) continue; // these scroll inside their own box
      max = Math.max(max, el.getBoundingClientRect().right);
    }
    return Math.round(max - window.innerWidth);
  });
  check(over <= 1, `${a}: fits 390 px`);
}

check(errors.length === 0, `no console errors${errors.length ? ':\n  ' + errors.join('\n  ') : ''}`);
await browser.close();
process.exit(failed ? 1 : 0);
