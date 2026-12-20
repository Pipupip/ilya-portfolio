const path=require("path"),fs=require("fs");const puppeteer=require("puppeteer-core");
(async()=>{const b=await puppeteer.launch({executablePath:"C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",headless:"new",args:["--hide-scrollbars","--force-device-scale-factor=1","--allow-file-access-from-files"]});
const p=await b.newPage();await p.setViewport({width:1080,height:1920,deviceScaleFactor:1});
p.on("pageerror",e=>console.log("ERR",e.message));
await p.goto("file:///D:/motion/neon-guillotine-v2/index.html",{waitUntil:"load"});
await p.evaluate(()=>document.fonts.ready);
const ts=(process.argv[2]||"1.7,5.7,10.6,11.6,15.5,20.5,22.0,22.75,23.75,26.2").split(",").map(Number);
fs.mkdirSync("prev",{recursive:true});
for(const t of ts){await p.evaluate(tt=>window.renderFrame(tt),t);await p.screenshot({path:`prev/t_${t}.png`});}
await b.close();console.log("ok");})();
