// Smoke test: every route renders, has no console page errors, does not scroll sideways on phones,
// and passes axe (WCAG A and AA) in light and dark. Run after `npm run build` and `npm run preview`.
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:4179';
const ROUTES = ['/', '/create', '/token', '/airdrop', '/snapshot', '/dashboard', '/evm', '/wallet-scan', '/lp-check', '/launch', '/nope'];
const axe = readFileSync(new URL('../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');

const failures = [];
const fail = (msg) => { failures.push(msg); console.log('FAIL', msg); };

const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined });
for (const scheme of ['light', 'dark']) {
  for (const [label, viewport] of [['desktop', { width: 1366, height: 850 }], ['phone', { width: 390, height: 844 }]]) {
    const ctx = await browser.newContext({ viewport, colorScheme: scheme });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    for (const route of ROUTES) {
      errors.length = 0;
      await page.goto(BASE + route);
      const tag = `${scheme}/${label} ${route}`;
      try {
        await page.waitForSelector('main', { timeout: 15000 });
      } catch {
        fail(`${tag} never rendered a main landmark`);
        continue;
      }
      await page.waitForTimeout(500);
      if (errors.length) fail(`${tag} page error: ${errors[0]}`);
      if (!(await page.locator('h1').count())) fail(`${tag} has no h1`);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (overflow > 1) fail(`${tag} scrolls sideways by ${overflow}px`);
      if (label === 'desktop') {
        await page.evaluate(axe);
        const res = await page.evaluate(() => axe.run({ runOnly: ['wcag2a', 'wcag2aa'] }));
        for (const v of res.violations) fail(`${tag} axe ${v.id} (${v.nodes.length}): ${v.nodes[0].target.join(' ')}`);
      }
    }
    if (label === 'desktop' && scheme === 'light') {
      await page.goto(BASE + '/');
      await page.keyboard.press('Control+k');
      if (!(await page.getByRole('dialog').isVisible())) fail('command palette did not open with Ctrl+K');
    }
    await ctx.close();
  }
}
await browser.close();
console.log(failures.length ? `${failures.length} failure(s)` : 'all smoke checks passed');
process.exit(failures.length ? 1 : 0);
