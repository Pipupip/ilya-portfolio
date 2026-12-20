const fs = require('fs');
const path = require('path');
const puppeteer = require('D:/motion/neon-guillotine-v2/node_modules/puppeteer-core');

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const FPS = 30;
const OUT = path.join(__dirname, 'frames');
const URL = 'http://127.0.0.1:8123/puppet-water-2d/index.html';

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of fs.readdirSync(OUT)) fs.unlinkSync(path.join(OUT, f));

  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--hide-scrollbars', '--force-device-scale-factor=1'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.log('PAGE EXC:', e.message));
  await page.goto(URL, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction('typeof window.renderFrame === "function"', { timeout: 30000 });
  // one warm-up frame builds the static wall plate
  await page.evaluate(() => window.renderFrame(0));

  const duration = await page.evaluate(() => window.DURATION);
  const cues = await page.evaluate(() => window.CUES);
  fs.writeFileSync(path.join(__dirname, 'cues.json'), JSON.stringify(cues, null, 2));

  const total = Math.round(duration * FPS);
  const t0 = Date.now();
  for (let i = 0; i < total; i++) {
    await page.evaluate((tt) => window.renderFrame(tt), i / FPS);
    await page.screenshot({ path: path.join(OUT, String(i).padStart(5, '0') + '.png'), type: 'png', optimizeForSpeed: true });
    if (i % 60 === 0) console.log(`frame ${i}/${total} ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  }
  console.log(`done ${total} frames in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  await browser.close();
})();
