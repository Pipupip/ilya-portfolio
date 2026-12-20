const fs = require('fs');
const puppeteer = require('D:/motion/neon-guillotine-v2/node_modules/puppeteer-core');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
(async () => {
  const W = +(process.argv[2] || 1440), H = +(process.argv[3] || 900);
  const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--hide-scrollbars', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--force-device-scale-factor=1'] });
  const p = await b.newPage();
  await p.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.log('ERR', e.message));
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('CONSOLE', m.type(), m.text().slice(0, 300)); });
  await p.goto('http://127.0.0.1:8123/cola-site/index.html', { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  fs.mkdirSync('shots', { recursive: true });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  await sleep(3000);
  const tag = process.argv[4] || 'd';
  await p.screenshot({ path: `shots/${tag}_0_hero.png` });
  for (let i = 1; i < 5; i++) {
    await p.evaluate((k) => { document.documentElement.style.scrollBehavior = 'auto'; window.scrollTo(0, k * innerHeight); }, i);
    await sleep(2200);
    await p.screenshot({ path: `shots/${tag}_${i}.png` });
  }
  // extra: cold section at full frost
  await p.evaluate(() => { window.scrollTo(0, 3 * innerHeight); if (window.__noir) window.__noir.setTemp(0.92); });
  await sleep(2600);
  await p.screenshot({ path: `shots/${tag}_3_frozen.png` });
  console.log('shots done');
  await b.close();
})();
