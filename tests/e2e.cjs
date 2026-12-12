// Simple Gestures — end-to-end smoke tests (v20261211-1521 PT)
// Loads the unpacked extension in Chromium via Playwright and drives real mouse input.
// Run: node tests/e2e.cjs   (needs `playwright` resolvable and a Chromium build that allows extensions)
'use strict';
const path = require('path');
const http = require('http');
const os = require('os');
const fs = require('fs');
const { chromium } = require('playwright');

const EXT = process.env.SG_EXT || path.resolve(__dirname, '..', 'simple-gestures');
const PAGE = `<!doctype html><meta charset="utf-8"><title>t</title>
<style>body{margin:0;padding:250px 0 0 300px;font:20px sans-serif} p{margin:40px} #tall{height:5000px}</style>
<p id="txt">hello world</p>
<p><a id="lnk" href="http://127.0.0.1:PORT/linked">a link</a></p>
<p><a id="js" href="javascript:alert(1)">js link</a></p>
<p><input id="field" style="width:300px"></p>
<div id="tall"></div>`;

let results = [], failed = 0;
function check(name, cond, extra) {
  results.push(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? '  — ' + extra : ''}`);
  if (!cond) failed++;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const server = http.createServer((req, res) => {
    res.writeHead(200, { 'content-type': 'text/html' });
    if (req.url === '/frame') return res.end('<!doctype html><body style="margin:0;height:100vh;background:#eee">frame</body>');
    if (req.url.startsWith('/withframe')) return res.end('<!doctype html><body style="margin:0"><iframe src="/frame" style="border:0;width:100vw;height:100vh"></iframe></body>');
    res.end(PAGE.replace('PORT', server.address().port));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;

  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sg-'));
  const ctx = await chromium.launchPersistentContext(userDir, {
    channel: 'chromium',
    headless: true,
    viewport: { width: 1200, height: 800 },
    permissions: ['clipboard-read', 'clipboard-write'],
    args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
  });
  try {
    let sw = ctx.serviceWorkers()[0] || (await ctx.waitForEvent('serviceworker', { timeout: 10000 }));
    const extId = sw.url().split('/')[2];
    check('service worker started', !!extId, extId);

    const tabs = () => sw.evaluate(() => chrome.tabs.query({}).then((t) =>
      t.sort((a, b) => a.index - b.index).map((x) => ({ id: x.id, index: x.index, url: x.pendingUrl || x.url, active: x.active }))));
    // Close every tab except the first one (the test page), from the extension side.
    const closeOthers = async () => {
      await sw.evaluate(async () => {
        const t = (await chrome.tabs.query({})).sort((a, b) => a.index - b.index);
        await chrome.tabs.remove(t.slice(1).map((x) => x.id));
      }).catch(() => {});
      await sleep(300);
    };
    const setSettings = (s) => sw.evaluate((s) => s ? chrome.storage.sync.set({ settings: s }) : chrome.storage.sync.remove('settings'), s);

    // ---- options page
    const opt = await ctx.newPage();
    await opt.goto(`chrome-extension://${extId}/options.html`);
    await opt.waitForSelector('#textDrag tbody tr');
    const up = await opt.$eval('#textDrag tbody tr[data-dir="U"] input.url', (i) => ({ v: i.value, ph: i.placeholder }));
    check('options: ↑ search URL empty by default', up.v === '', JSON.stringify(up.v));
    check('options: ↑ has placeholder hint', /Not set/.test(up.ph));
    const ver = await opt.textContent('#ver');
    check('options: version shown', /v\d{8}-\d{4} PT/.test(ver), ver);
    const rUrl = await opt.$eval('#textDrag tbody tr[data-dir="R"] input.url', (i) => i.value);
    check('options: → default is Baidu', /baidu\.com\/s\?wd=%s/.test(rUrl), rUrl);
    await opt.close();

    const page = (await ctx.pages())[0] || (await ctx.newPage());
    await page.goto(base + '/');
    await sleep(300);

    async function dragText(dx, dy) {
      await page.bringToFront();   // a background tab opened by the extension can take Playwright's input focus
      // Select "hello" with a Range (a dblclick right before mousedown would count as a triple-click and not start a drag).
      const b = await page.evaluate(() => {
        const n = document.getElementById('txt').firstChild, r = document.createRange();
        r.setStart(n, 0); r.setEnd(n, 5); getSelection().removeAllRanges(); getSelection().addRange(r);
        const q = r.getBoundingClientRect(); return { x: q.x + q.width / 2, y: q.y + q.height / 2 };
      });
      await page.mouse.move(b.x, b.y);
      await page.mouse.down();
      for (let i = 1; i <= 10; i++) { await page.mouse.move(b.x + dx * i / 10, b.y + dy * i / 10); await sleep(20); }
      await page.mouse.up();
      await sleep(800);
    }
    async function dragEl(sel, dx, dy) {
      await page.bringToFront();
      const r = await (await page.$(sel)).boundingBox();
      const x = r.x + r.width / 2, y = r.y + r.height / 2;
      await page.evaluate(() => getSelection().removeAllRanges());
      await page.mouse.move(x, y); await page.mouse.down();
      for (let i = 1; i <= 10; i++) { await page.mouse.move(x + dx * i / 10, y + dy * i / 10); await sleep(20); }
      await page.mouse.up(); await sleep(800);
    }
    async function gesture(dirs, at, pg) {
      pg = pg || page;
      const p = at || { x: 600, y: 400 };
      await pg.mouse.move(p.x, p.y);
      await pg.mouse.down({ button: 'right' });
      let x = p.x, y = p.y;
      for (const d of dirs) {
        const [dx, dy] = { U: [0, -80], D: [0, 80], L: [-80, 0], R: [80, 0] }[d];
        x += dx; y += dy; await pg.mouse.move(x, y, { steps: 8 });
      }
      await pg.mouse.up({ button: 'right' });
      await sleep(600);
    }

    // ---- super drag
    // Local search templates only: tests must not contact external sites.
    const local = (n) => ({ url: base + '/' + n + '?q=%s' });
    await setSettings({ textDrag: { R: local('right'), D: local('down'), L: local('left') } });
    await sleep(300);
    let before = (await tabs()).length;
    await page.evaluate(() => { window.__drops = 0; addEventListener('drop', () => window.__drops++, true); });
    await dragText(0, -120);
    let t = await tabs();
    const drops = await page.evaluate(() => window.__drops);
    check('drag text ↑ with empty template opens nothing', drops === 1 && t.length === before, 'drops=' + drops + ' ' + JSON.stringify(t.map((x) => x.url)));

    await dragText(120, 0);
    t = await tabs();
    check('drag text → opens search in background tab to the right',
      t.length === before + 1 && t[1].url === base + '/right?q=hello' && !t[1].active, JSON.stringify(t));
    await closeOthers();

    await setSettings({ textDrag: { U: local('up') } });
    await sleep(300);
    await dragText(0, -120);
    t = await tabs();
    check('drag text ↑ uses user-defined template', t.some((x) => x.url === base + '/up?q=hello'), JSON.stringify(t.map((x) => x.url)));
    await closeOthers();
    await setSettings(null); await sleep(200);

    await dragEl('#lnk', -120, 0);
    t = await tabs();
    check('drag link ← opens link in tab to the LEFT', t.length === 2 && /\/linked$/.test(t[0].url) && !t[0].active, JSON.stringify(t));
    await sw.evaluate(async () => { const [first] = (await chrome.tabs.query({})).sort((a, b) => a.index - b.index); await chrome.tabs.remove(first.id); });
    await sleep(300);

    await dragEl('#js', 120, 0);
    t = await tabs();
    check('drag javascript: link opens nothing', t.length === 1, JSON.stringify(t.map((x) => x.url)));
    await closeOthers();
    const guard = await sw.evaluate(() => typeof isSafeUrl === 'function' &&
      [isSafeUrl('https://a.test/'), isSafeUrl('file:///c:/x.txt'), isSafeUrl('data:image/png;base64,AA'),
       !isSafeUrl('javascript:alert(1)'), !isSafeUrl('chrome://settings'), !isSafeUrl('data:text/html,x')].every(Boolean));
    check('background only opens http(s)/ftp/file/data:image URLs', guard === true);

    // ---- right-button gestures
    await page.evaluate(() => scrollTo(0, 0));
    await gesture('D');
    const y1 = await page.evaluate(() => scrollY);
    check('gesture ↓ scrolls down', y1 > 300, 'scrollY=' + y1);
    await gesture('RU');
    await sleep(600);
    check('gesture →↑ scrolls to top', (await page.evaluate(() => scrollY)) === 0);

    await page.evaluate(() => { const r = document.createRange(); r.selectNodeContents(document.getElementById('txt')); getSelection().removeAllRanges(); getSelection().addRange(r); });
    await gesture('RL');
    let clip = await sw.evaluate(async () => {
      // read back through the extension's own offscreen helper
      return await chrome.runtime.sendMessage({ target: 'offscreen', op: 'read' });
    }).catch((e) => 'ERR ' + e.message);
    check('gesture →← copies selection', clip === 'hello world', JSON.stringify(clip));

    await page.evaluate(() => getSelection().removeAllRanges());
    const f = await (await page.$('#field')).boundingBox();
    await page.click('#field');
    await gesture('DU', { x: f.x + 20, y: f.y + f.height / 2 });
    const val = await page.inputValue('#field');
    check('gesture ↓↑ pastes into field under cursor', val === 'hello world', JSON.stringify(val));

    // ↓↑→ duplicates the current tab: same URL, background, right of current
    await page.goto(base + '/dup?x=1#h'); await sleep(400);
    await gesture('DUR');
    t = await tabs();
    check('gesture ↓↑→ duplicates tab in background to the right',
      t.length === 2 && t[0].url === base + '/dup?x=1#h' && t[0].active && t[1].url === base + '/dup?x=1#h' && !t[1].active, JSON.stringify(t));
    await closeOthers();

    // In an iframe, the top-level page URL is duplicated, not the frame URL
    await page.goto(base + '/withframe'); await sleep(600);
    await gesture('DUR');
    t = await tabs();
    check('gesture ↓↑→ inside an iframe duplicates the top-level page',
      t.length === 2 && t[1].url === base + '/withframe' && !t[1].active, JSON.stringify(t));
    await closeOthers();
    await page.goto(base + '/'); await sleep(400);

    const p2 = await ctx.newPage(); await p2.goto(base + '/second'); await sleep(300);
    before = (await tabs()).length;
    await page.bringToFront();
    await gesture('DR');
    t = await tabs();
    check('gesture ↓→ closes tab', t.length === before - 1 && !t.some((x) => x.url === base + '/'), JSON.stringify(t.map((x) => x.url)));
  } catch (e) {
    check('no exception', false, e.stack);
  } finally {
    await ctx.close();
    server.close();
    console.log(results.join('\n'));
    console.log(`\n${results.length - failed}/${results.length} passed`);
    process.exit(failed ? 1 : 0);
  }
})();
