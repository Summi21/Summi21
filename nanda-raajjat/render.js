// usage: node render.js <abs path to html> [comma-separated check times]
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:720,height:1280}});
await p.goto('file://'+process.argv[2]);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(500);
const only=process.argv[3];const fps=30,T=await p.evaluate(()=>window.T);
const list=only?only.split(',').map(Number):[...Array(Math.ceil(fps*T)).keys()].map(i=>i/fps);
fs.mkdirSync(only?'checks':'frames',{recursive:true});
for(let i=0;i<list.length;i++){await p.evaluate(t=>setT(t),list[i]);
 await p.screenshot({path:only?`checks/c_${list[i]}.png`:`frames/f${String(i).padStart(4,'0')}.png`,clip:{x:0,y:0,width:720,height:1280}});}
await b.close()})();
