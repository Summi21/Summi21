// node render.js check 1,2,3 [quality]   |   node render.js <worker> <workers>
const {chromium}=require('playwright'),fs=require('fs');
(async()=>{const chk=process.argv[2]==='check',q=chk?process.argv[4]||1:1,b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:540,height:960}});
p.on('pageerror',e=>{console.log('ERR',e.stack);process.exit(1)});p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,900))});
await p.goto('file://'+__dirname+'/film.html?q='+q);await p.evaluate(()=>window.boot);
const grab=async(t,f)=>{const d=await p.evaluate(t=>{setT(t);return document.getElementById('v').toDataURL('image/jpeg',.95)},t);fs.writeFileSync(f+'.part',Buffer.from(d.slice(23),'base64'));fs.renameSync(f+'.part',f)};
if(chk){fs.mkdirSync('checks',{recursive:true});for(const t of process.argv[3].split(',')){const s=Date.now();await grab(+t,`checks/${(+t).toFixed(2).padStart(5,'0')}.jpg`);console.log(t,Date.now()-s,'ms')}}
else{const[k,n]=process.argv.slice(2).map(Number),N=Math.round(await p.evaluate(()=>T)*30);fs.mkdirSync('frames',{recursive:true});for(let i=k;i<N;i+=n){const f=`frames/f${String(i).padStart(4,'0')}.jpg`;if(!fs.existsSync(f))await grab(i/30,f)}}
await b.close()})();
