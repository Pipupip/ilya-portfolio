// per-second RMS / peak report: node rms.js [file.wav] [secondsPerBlock=1]
const fs = require('fs');
const file = process.argv[2] || 'audio.wav';
const step = parseFloat(process.argv[3] || '1');
const b = fs.readFileSync(file);
const SR = b.readUInt32LE(24), n = (b.length - 44) / 4;
const dur = n / SR;
const rows = [];
let all = 0;
for (let w = 0; w * step < dur; w++) {
  let s = 0, p = 0, cnt = 0;
  const a = Math.floor(w * step * SR), z = Math.min(n, Math.floor((w + 1) * step * SR));
  for (let i = a; i < z; i++) {
    const l = b.readInt16LE(44 + i * 4) / 32768, r = b.readInt16LE(46 + i * 4) / 32768;
    s += l * l + r * r; p = Math.max(p, Math.abs(l), Math.abs(r)); cnt += 2;
  }
  const db = 10 * Math.log10(s / (cnt || 1) + 1e-12);
  all += s;
  rows.push(`${(w * step).toFixed(1).padStart(5)}s  rms ${db.toFixed(1).padStart(6)} dB  pk ${p.toFixed(2)}`);
}
console.log(rows.join('\n'));
console.log('overall rms', (10 * Math.log10(all / (n * 2) + 1e-12)).toFixed(1), 'dB  dur', dur.toFixed(2), 's  sr', SR);
