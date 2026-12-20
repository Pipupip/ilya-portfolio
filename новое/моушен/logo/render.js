const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const FPS = 30;
const OUT = path.join(__dirname, 'frames');
const [W, H] = (process.env.SIZE || '1080x1080').split('x').map(Number);

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of fs.readdirSync(OUT)) fs.unlinkSync(path.join(OUT, f));

  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: 'new',
    args: ['--hide-scrollbars', '--force-device-scale-factor=1', '--disable-lcd-text', '--font-render-hinting=none'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  await page.goto('file:///' + path.join(__dirname, 'index.html').replace(/\\/g, '/'), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);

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
