const fs = require('fs');
const puppeteer = require('D:/motion/neon-guillotine-v2/node_modules/puppeteer-core');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
(async () => {
  const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--hide-scrollbars', '--force-device-scale-factor=1'] });
  const p = await b.newPage();
  await p.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.log('ERR', e.message));
  p.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
  await p.goto('http://127.0.0.1:8123/puppet-water-2d/index.html', { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForFunction('typeof window.renderFrame === "function"', { timeout: 15000 });
  const ts = (process.argv[2] || '2.0,7.2,11.0,13.0,16.5,19.0').split(',').map(Number);
  fs.mkdirSync('prev', { recursive: true });
  const t0 = Date.now();
  for (const t of ts) {
    await p.evaluate(tt => window.renderFrame(tt), t);
    await p.screenshot({ path: `prev/t_${t}.png` });
  }
  console.log('previews ok in', ((Date.now() - t0) / 1000).toFixed(1) + 's');
  await b.close();
})();
