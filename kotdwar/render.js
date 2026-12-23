// node render.js check 1,2,3   |   node render.js <worker> <workers>
const {chromium}=require('playwright'),fs=require('fs');
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:720,height:1280},deviceScaleFactor:1.5});
p.on('pageerror',e=>{console.log('ERR',e.message);process.exit(1)});
await p.goto('file://'+__dirname+'/kotdwar.html');await p.evaluate(()=>window.boot);
const grab=async(t,f)=>{const d=await p.evaluate(t=>{setT(t);return document.getElementById('v').toDataURL('image/jpeg',.95)},t);fs.writeFileSync(f,Buffer.from(d.slice(23),'base64'))};
if(process.argv[2]==='check'){fs.mkdirSync('checks',{recursive:true});for(const t of process.argv[3].split(','))await grab(+t,`checks/${(+t).toFixed(2).padStart(5,'0')}.jpg`)}
else{const[k,n]=process.argv.slice(2).map(Number),N=Math.round(await p.evaluate(()=>T)*30);fs.mkdirSync('frames',{recursive:true});for(let i=k;i<N;i+=n)await grab(i/30,`frames/f${String(i).padStart(4,'0')}.jpg`)}
await b.close()})();
