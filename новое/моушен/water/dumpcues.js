// dumps window.CUES from the puppet page into cues.json without rendering frames
const fs = require('fs');
const puppeteer = require('D:/motion/neon-guillotine-v2/node_modules/puppeteer-core');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
(async () => {
  const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--hide-scrollbars', '--force-device-scale-factor=1'] });
  const p = await b.newPage();
  await p.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://127.0.0.1:8123/puppet-water-2d/index.html', { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForFunction('typeof window.CUES !== "undefined"', { timeout: 15000 });
  const data = await p.evaluate(() => ({ cues: window.CUES, dur: window.DURATION }));
  fs.writeFileSync('cues.json', JSON.stringify(data.cues, null, 1));
  console.log('cues', data.cues.length, 'dur', data.dur);
  const counts = {};
  for (const c of data.cues) counts[c.type] = (counts[c.type] || 0) + 1;
  console.log(JSON.stringify(counts));
  await b.close();
})();
