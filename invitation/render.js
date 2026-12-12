const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:720,height:1280}});
await p.goto('file://'+process.argv[2]);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(500);
const only=process.argv[3];const fps=30,T=18;
const list=only?only.split(',').map(Number):[...Array(fps*T).keys()].map(i=>i/fps);
const fs=require('fs');fs.mkdirSync('frames',{recursive:true});
for(let i=0;i<list.length;i++){await p.evaluate(t=>setT(t),list[i]);
 await p.screenshot({path:only?`check_${list[i]}.png`:`frames/f${String(i).padStart(4,'0')}.png`,clip:{x:0,y:0,width:720,height:1280}});}
await b.close()})();
