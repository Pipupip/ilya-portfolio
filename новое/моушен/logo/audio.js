const fs = require('fs');
const path = require('path');
const SR = 44100;
const cues = JSON.parse(fs.readFileSync(path.join(__dirname, 'cues.json'), 'utf8'));
const DUR = Number(process.env.DUR || 7.0);
const N = Math.ceil(DUR * SR);
const L = new Float32Array(N), R = new Float32Array(N);
function rand(seed){let a=seed>>>0;return()=>{a|=0;a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}
function biquad(type,f0,Q){const w0=2*Math.PI*f0/SR,c=Math.cos(w0),s=Math.sin(w0),al=s/(2*Q);let b0,b1,b2,a0,a1,a2;
  if(type==='bp'){b0=al;b1=0;b2=-al;a0=1+al;a1=-2*c;a2=1-al;}else if(type==='lp'){b0=(1-c)/2;b1=1-c;b2=(1-c)/2;a0=1+al;a1=-2*c;a2=1-al;}else{b0=(1+c)/2;b1=-(1+c);b2=(1+c)/2;a0=1+al;a1=-2*c;a2=1-al;}
  return{b0:b0/a0,b1:b1/a0,b2:b2/a0,a1:a1/a0,a2:a2/a0,x1:0,x2:0,y1:0,y2:0,run(x){const y=this.b0*x+this.b1*this.x1+this.b2*this.x2-this.a1*this.y1-this.a2*this.y2;this.x2=this.x1;this.x1=x;this.y2=this.y1;this.y1=y;return y;}};}
function addAt(start,fn,gain=1,pan=0){const s0=Math.max(0,Math.floor(start*SR));const gl=gain*(pan<=0?1:1-pan*0.6),gr=gain*(pan>=0?1:1+pan*0.6);
  for(let i=s0;i<N;i++){const v=fn((i-s0)/SR);if(v===0)break;L[i]+=v*gl;R[i]+=v*gr;}}
function whoosh(t,dur=0.8,gain=0.5,pan=0){const rnd=rand(Math.floor(t*1000)+7);addAt(t,tt=>{if(tt>dur)return 0;const k=tt/dur;const env=Math.pow(Math.sin(Math.PI*Math.pow(k,0.7)),1.6);
  const b=biquad('bp',280+2600*Math.pow(Math.sin(Math.PI*k),2),1.1);return b.run(rnd()*2-1)*2.4*env;},gain,pan);}
function impact(t,gain=0.85){const rnd=rand(Math.floor(t*1000)+31);const lp=biquad('lp',200,0.9);addAt(t,tt=>{if(tt>1.3)return 0;const env=Math.exp(-tt*4.6);
  return Math.sin(2*Math.PI*(55-15*Math.min(1,tt*2))*tt)*env*0.9+lp.run(rnd()*2-1)*Math.exp(-tt*18)*1.4;},gain);}
function riser(t,dur=1.5,gain=0.45){const rnd=rand(Math.floor(t*1000)+77);addAt(t,tt=>{if(tt>dur)return 0;const k=tt/dur;const env=Math.pow(k,2.2);const f=110+800*Math.pow(k,2);
  return (Math.sin(2*Math.PI*f*tt)*0.35+(rnd()*2-1)*0.5)*env;},gain);}
function tick(t,gain=0.3){const rnd=rand(Math.floor(t*1000)+3);addAt(t,tt=>{if(tt>0.06)return 0;const env=Math.exp(-tt*120);
  return (Math.sin(2*Math.PI*2400*tt)*0.7+(rnd()*2-1)*0.3)*env;},gain);}
// bed: soft pad
(function(){const rnd=rand(123);let lp1=0,lp2=0;for(let i=0;i<N;i++){const t=i/SR;const fade=Math.min(1,t/0.8)*Math.min(1,(DUR-t)/1.0);
  const d=Math.sin(2*Math.PI*110*t)*0.12+Math.sin(2*Math.PI*165*t+0.5)*0.08+Math.sin(2*Math.PI*220*t+1.1)*0.04;
  lp1+=(rnd()*2-1-lp1)*0.002;lp2+=(lp1-lp2)*0.01;
  const v=d*fade*0.30+lp2*fade*0.12;L[i]+=v;R[i]+=v*(0.96+0.04*Math.sin(t*0.9));}})();
for(const c of cues){
  if(c.type==='whoosh')whoosh(c.t,0.8,0.45,(Math.random()*2-1)*0.35);
  else if(c.type==='impact')impact(c.t,0.8);
  else if(c.type==='riser')riser(c.t,1.5,0.4);
  else if(c.type==='tick')tick(c.t,0.28);
}
let peak=0;for(let i=0;i<N;i++){L[i]=Math.tanh(L[i]*1.15);R[i]=Math.tanh(R[i]*1.15);peak=Math.max(peak,Math.abs(L[i]),Math.abs(R[i]));}
const norm=0.92/(peak||1);
const buf=Buffer.alloc(44+N*4);
buf.write('RIFF',0);buf.writeUInt32LE(36+N*4,4);buf.write('WAVE',8);buf.write('fmt ',12);buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(2,22);
buf.writeUInt32LE(SR,24);buf.writeUInt32LE(SR*4,28);buf.writeUInt16LE(4,32);buf.writeUInt16LE(16,34);buf.write('data',36);buf.writeUInt32LE(N*4,40);
for(let i=0;i<N;i++){buf.writeInt16LE(Math.max(-32768,Math.min(32767,Math.round(L[i]*norm*32767))),44+i*4);buf.writeInt16LE(Math.max(-32768,Math.min(32767,Math.round(R[i]*norm*32767))),46+i*4);}
fs.writeFileSync(path.join(__dirname,'audio.wav'),buf);
console.log('audio.wav ok, peak',peak.toFixed(3));
