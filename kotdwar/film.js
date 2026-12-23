// One continuous camera ride over an isometric clipart map of Kotdwar. Times = voice-over seconds.
const T=33;
const COL=640,ROW=500;
const POS=[[-1,0],[0,0],[1,0],[1,1],[0,1],[-1,1],[-1,2],[0,2],[1,2],[1,3],[0,3]].map(([a,b])=>[a*COL,b*ROW]);
const PAN=[0,-690],LM=[-COL,3*ROW];
const CUE=[9.16,9.81,10.77,11.96,12.79,13.95,15.06,16.07,17.13,19.34,21.93]; // spoken name of each work
const NAME=['बस अड्डा','रेलवे स्टेशन','पासपोर्ट ऑफिस','STP','केंद्रीय विद्यालय','हाइटेक लाइब्रेरी','गर्ल्स हॉस्टल','तेलीश्रोत पुल','निम्बूचौड़ चिल्लर मार्ग','लालढांग चिल्लर खाल मार्ग','सरकारी विद्यालयों की बदलती तस्वीर'];
const HUE=[K.cor,'#c8553d',K.cob,K.dgrn,K.cob,K.mag,K.mag,'#0e8fb8',K.dgrn,K.dgrn,K.cor];
const MOVE=.46; // camera travel time before each cue
const arr=i=>CUE[i]-(i?.24:.62); // site starts growing
const ZOUT=[0,320,.31];
const KEYS=[[-1,.1,PAN[0],PAN[1]-60,.98],[8.3,.1,POS[0][0],POS[0][1],1.16],...CUE.slice(1).map((t,i)=>[t-MOVE,MOVE,...POS[i+1],i+1===9?1.2:1.16]),[25.0,1.0,...ZOUT],[27.6,.6,...PAN,1.0]];
function camera(t){let p=KEYS[0],r=[p[2],p[3],p[4]];for(const k of KEYS){if(t<k[0])break;const u=eio((t-k[0])/k[1]),d=Math.hypot(k[2]-r[0],k[3]-r[1]);r=[lerp(r[0],k[2],u),lerp(r[1],k[3],u),lerp(r[2],k[4],u)-(d>50&&k[1]<.6?Math.sin(u*Math.PI)*.2:0)]}
  const i=CUE.findIndex((q,n)=>t>=q&&t<(CUE[n+1]??25)-MOVE);if(i>=0)r[2]*=1+.025*(t-CUE[i]);return r}

// curved clipart road between stops
const mid=(a,b)=>{const dx=b[0]-a[0];return dx?[(a[0]+b[0])/2,(a[1]+b[1])/2+(a[0]<b[0]?70:-70)*1]:[a[0]+(a[0]>0?230:-230),(a[1]+b[1])/2]};
const qp=(a,m,b,u)=>[lerp(lerp(a[0],m[0],u),lerp(m[0],b[0],u),u),lerp(lerp(a[1],m[1],u),lerp(m[1],b[1],u),u)];
function world(t,all){
  c.fillStyle='#d4edf8';c.fillRect(-2600,-2600,5200,6400);
  c.save();c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=2.5;for(let i=-40;i<44;i++){c.beginPath();c.moveTo(-1700,i*104-981);c.lineTo(1700,i*104+981);c.moveTo(-1700,i*104+981);c.lineTo(1700,i*104-981);c.stroke()}c.restore();
  const pts=[[0,-540],...POS,LM];
  for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];if(i===1)continue;const m=mid(a,b),d=`M${a[0]} ${a[1]} Q${m[0]} ${m[1]} ${b[0]} ${b[1]}`;fs(P(d),null,50);fs(P(d),null,42,K.road);c.save();c.setLineDash([22,20]);fs(P(d),null,4,'#fff');c.restore()}
  for(let i=0;i<46;i++){const x=(hs(i)-.5)*2300,y=-380+hs(i+77)*2300;if(pts.some(p=>Math.abs(p[0]-x)<300&&Math.abs(p[1]-y)<200))continue;at(x,y,1,0,()=>tree(0,0,.9,i%3?K.grn:'#6cbf4b'))}
  const vis=(p,r=420)=>{const[x,y,z]=CAM;return Math.abs(p[0]-x)<360/z+r&&Math.abs(p[1]-y)<680/z+r};
  if(vis(PAN,560))at(PAN[0],PAN[1],1,0,()=>{NOW=t;panorama(t>20?9:t)});
  POS.forEach((p,i)=>{if(!vis(p))return;const q=t-arr(i);at(p[0],p[1],1,0,()=>{c.save();c.globalAlpha=.14;fs(poly([iso(-150,190),iso(190,190),iso(190,-150),iso(150,-150),iso(150,150),iso(-150,150)]),K.navy,0);c.restore();SITE[i](cl(el(q/.75),0,1.2),Math.max(0,q));
      if(q>0&&q<.6){const u=q/.6;for(let k=0;k<12;k++){const a=k/12*TAU,r=110+u*150;fs(P(`M${Math.cos(a)*r} ${Math.sin(a)*r*.58} L${Math.cos(a)*(r+44*(1-u))} ${Math.sin(a)*(r+44*(1-u))*.58}`),null,9*(1-u),k%2?K.yel:K.mag)}}})});
  if(vis(LM))at(LM[0],LM[1],1,0,()=>mandirTile(Math.max(0,t-25.1)));
  // the little guide bus that leads the camera
  for(let i=1;i<POS.length;i++){const u=eio((t-(CUE[i]-MOVE-.05))/(MOVE+.1));if(u>.2&&u<.8){const a=POS[i-1],b=POS[i],m=mid(a,b),[x,y]=qp(a,m,b,u),dir=b[0]===a[0]?1:Math.sign(b[0]-a[0]);at(x,y,[dir*1.15,1.15],0,()=>{fs(rr(-52,-58,104,48,10),K.yel,3.5);for(let k=0;k<4;k++)fs(rr(-44+k*23,-50,18,17,3),'#cdefff',2.5);c.fillStyle=K.mag;c.fillRect(-50,-28,100,7);[-28,28].forEach(q=>{fs(circ(q,-9,11),K.navy);fs(circ(q,-9,4),K.grey,0)});for(let k=0;k<3;k++)fs(circ(-66-k*20,-12-k*5,(9-k*2)*(1+.2*Math.sin(NOW*30+k))),'#fff',2.5)})}}
}
let CAM=[0,0,1];
// ---------- type ----------
function pop(t,a,b,x,y,f,o={}){if(t<a||t>b+.2)return;const v=el((t-a)/.6),e=cl((t-b)/.2);c.save();c.globalAlpha=1-e;at(x,y-e*24,Math.max(.01,v)*(1-e*.2),(o.r||0),f);c.restore()}
function chip(s,x,y,size,bg,fg,o={}){c.font=`800 ${size}px Anek`;const w=Math.min(o.max||620,c.measureText(s).width)+size*.8,h=size*1.36;at(x,y,1,0,()=>{fs(rr(-w/2+6,-h/2+7,w,h,o.rad??14),K.navy,0);fs(rr(-w/2,-h/2,w,h,o.rad??14),bg,4);txt(s,0,size*.33,size,fg,{max:w-size*.6})})}
function lower(t){ // big name card for the current work, flips like a departure board
  let i=-1;CUE.forEach((q,n)=>{if(t>=q-.12)i=n});if(i<0||t>25.05)return;const a=CUE[i]-.12,last=i===10?25.05:CUE[i+1]-.12,v=bk((t-a)/.26),e=i===10?cl((t-24.85)/.2):0;
  const u=c.globalAlpha;c.save();c.translate(360,1030+e*300);const enter=i===0?eo((t-a)/.3):1;c.translate(0,(1-enter)*300);
  c.fillStyle=K.navy;c.fill(rr(-322,-66,652,148,24));fs(rr(-330,-76,660,148,24),'#fff',5);
  const num=i<10;c.save();c.beginPath();c.roundRect(-330,-76,660,148,24);c.clip();
  if(num){fs(P('M-332 -78 H-196 L-222 74 H-332Z'),HUE[i],5);at(-272,0,[1,Math.max(.02,v)],0,()=>txt(String(i+1).padStart(2,'0'),0,24,70,'#fff',{f:'Pop'}));}
  else fs(P('M-332 48 H332 V74 H-332Z'),HUE[i],0);
  at(num?58:0,num?0:-10,[1,Math.max(.02,v)],0,()=>{const s=NAME[i];if(i===8||i===9){const k=s.lastIndexOf(' '),p=i===8?['निम्बूचौड़','चिल्लर मार्ग']:['लालढांग','चिल्लर खाल मार्ग'];txt(p[0],0,-10,58,K.navy,{max:470});txt(p[1],0,48,52,HUE[i],{max:470})}else if(i===10){txt('सरकारी विद्यालयों की',0,-12,54,K.navy);txt('बदलती तस्वीर',0,46,62,K.cor)}else txt(s,0,26,78,K.navy,{max:480})});c.restore();
  if(i===9){pop(t,21.2,99,236,-94,()=>{fs(P('M-84 -40 L-70 -30 L-60 -50 L-44 -36 L-28 -54 L-12 -40 L8 -56 L20 -40 L40 -54 L50 -36 L70 -46 L76 -26 L94 -22 L84 0 L96 20 L76 24 L72 42 L52 34 L38 52 L22 38 L4 54 L-10 38 L-30 52 L-42 36 L-62 46 L-70 28 L-90 24 L-82 2 L-96 -18Z'),K.yel,4.5);txt('जल्द!',0,17,54,K.mag)},{r:.08})}
  c.restore();
  // route progress across the top
  const n=Math.min(i,9)+1;if(i<11){c.save();c.translate(360,150-(1-enter)*200-e*250);fs(rr(-290,-24,580,48,24),'#fff',4.5);const pr=lerp(Math.max(0,n-1),n,i>9?1:eio((t-a)/.3));fs(P('M-256 0 H256'),null,8,'#d5dee8');fs(P(`M-256 0 H${-256+512*cl((pr-1)/9)}`),null,8,K.mag);for(let k=0;k<10;k++){const o=k<n,z=k===n-1&&i<10?1+.45*Math.max(0,1-(t-a)/.35):1;fs(circ(-256+k*56.9,0,(o?13:9)*z),o?HUE[k]:'#fff',3.5)}c.restore()}}
function burst(x,y,r,rot,a,b){fs(circ(x,y,r),a,0);const p=new Path2D();for(let i=0;i<16;i++){const q=rot+i/16*TAU;p.moveTo(x,y);p.lineTo(x+1400*Math.cos(q),y+1400*Math.sin(q));p.lineTo(x+1400*Math.cos(q+TAU/32),y+1400*Math.sin(q+TAU/32));p.closePath()}c.fillStyle=b;c.fill(p)}
// ---------- 25 vs 5 ----------
function versus(t){const i=eo((t-2.05)/.38),o=eio((t-4.72)/.42),j=eo((t-2.2)/.4);if(t<2.05||o>=1)return;
  const side=(top,f)=>{const s=top?-1:1;c.save();c.translate(s*((1-(top?i:j))*760+o*800),s*(o*120));c.beginPath();if(top){c.moveTo(-60,-40);c.lineTo(780,-40);c.lineTo(780,470);c.lineTo(-60,770)}else{c.moveTo(-60,770);c.lineTo(780,470);c.lineTo(780,1320);c.lineTo(-60,1320)}c.closePath();c.clip();f();c.restore()};
  side(true,()=>{c.fillStyle='#8a99ad';c.fillRect(-60,-40,900,900);for(let k=0;k<25;k++){const n=(t-2.35)/.55*25;at(96+(k%9)*66,600+Math.floor(k/9)*-0+(k%9)*-20+Math.floor(k/9)*52-70,1,0,()=>{})}c.globalAlpha=.16;for(let k=-3;k<14;k++)fs(P(`M${k*90} -60 l-300 1000`),null,30,'#fff');c.globalAlpha=1;
    const n=Math.round(25*eo((t-2.35)/.55));txt(String(n),300,460,330,'#fff',{f:'Pop',st:K.navy,lw:30});pop(t,2.92,9,560,430,()=>chip('साल',0,0,84,'#fff',K.navy))});
  side(false,()=>{c.fillStyle=K.cob;c.fillRect(-60,400,900,950);c.globalAlpha=.18;for(let k=-3;k<14;k++)fs(P(`M${k*90} 1400 l300 -1000`),null,30,K.cyan);c.globalAlpha=1;const z=el((t-3.55)/.6);if(t>3.55)at(270,945,z,0,()=>txt('5',0,150,450,K.yel,{f:'Pop',st:K.navy,lw:34}));pop(t,4.08,9,530,1000,()=>chip('साल',0,0,100,K.yel,K.navy))});
  if(o<.5){c.save();c.globalAlpha=1-o*2;const g=eo((t-2.3)/.25);fs(P(`M-20 756 L${-20+780*g} ${756-278*g}`),null,20);fs(P(`M-20 756 L${-20+780*g} ${756-278*g}`),null,10,'#fff');c.restore();pop(t,3.1,4.75,360,620,()=>{const p=new Path2D();for(let k=0;k<24;k++){const a=k/24*TAU+t*.3,r=k%2?104:126;p.lineTo(Math.cos(a)*r,Math.sin(a)*r)}p.closePath();fs(p,K.mag,6);txt('बनाम',0,24,74,'#fff')},{r:-.08})}}
// ---------- portrait (photo untouched, only its backdrop is replaced) ----------
let PHOTO=null;
function portrait(t,a,cx,cy,R,ph){const v=el((t-a)/.8);if(v<=0)return;
  at(cx,cy,v,0,()=>{fs(circ(0,0,R+34),'#fff',6);c.save();c.rotate(t*.5);c.setLineDash([46,24]);fs(circ(0,0,R+18),null,13,K.mag);c.restore();fs(circ(0,0,R),K.yel,6);c.save();c.clip(circ(0,0,R-3));c.globalAlpha=.5;burst(0,0,1,t*.15,K.yel,'#ffe58a');c.restore()});
  const u=eo((t-a-.12)/.5),w=ph,h=w*PHOTO.height/PHOTO.width,y=cy+R-3;if(u>0){c.save();const p=new Path2D();p.moveTo(cx-R+3,cy);p.lineTo(cx-R+3,cy-R*2.2);p.lineTo(cx+R-3,cy-R*2.2);p.lineTo(cx+R-3,cy);p.arc(cx,cy,R-3,0,Math.PI);p.closePath();c.clip(p);c.globalAlpha=cl(u*2);c.imageSmoothingQuality='high';c.drawImage(PHOTO,cx-w*.55,y-h*.93+(1-u)*220,w,h);c.restore();
    c.save();const q=new Path2D();q.arc(cx,cy,R*v,.02,Math.PI-.02);fs(q,null,7);c.restore()}}
function skyline(y,t,a){[[90,0],[640,3]].forEach(([x,k])=>{});const v=cl(el((t-a)/.8),0,1.1);at(118,y,.74*1,0,()=>{NOW=t;sidhbali(v)});at(590,y-6,.6,0,()=>stationMini(v));at(356,y+30,.8,0,()=>{});ZS=1}
function hero(t){ // 4.75 - 8.7
  if(t<4.6||t>8.95)return;c.save();const o=eio((t-8.32)/.5);if(o>0){c.beginPath();c.rect(0,0,W,H);c.arc(360,600,o*900,0,TAU,true);c.clip('evenodd')}
  c.fillStyle='#bfe9f7';c.fillRect(0,0,W,H);c.globalAlpha=.55;burst(360,640,1,t*.08,'#fff','#d9f4fc');c.globalAlpha=1;cloud(110+t*7,360,.9);cloud(640-t*6,470,.8);
  fs(P('M-20 930 C120 850 240 900 360 868 C500 832 620 880 760 846 V1300 H-20Z'),'#8fd06a',5);skyline(985,t,5.0);
  portrait(t,4.8,360,742,232,545);
  pop(t,5.15,99,360,158,()=>chip('5 साल में',0,0,84,K.mag,'#fff'),{r:-.02});pop(t,5.9,99,360,276,()=>chip('एक महिला विधायक',0,0,64,'#fff',K.navy),{r:.012});
  pop(t,7.65,99,360,1062,()=>chip('ऐतिहासिक कार्य',0,0,82,K.yel,K.navy),{r:-.015});c.restore()}
function confetti(t,a){for(let i=0;i<80;i++){const q=t-a-hs(i+3)*.9;if(q<0)continue;const y=-40+q*(230+hs(i)*220);if(y>1320)continue;at(hs(i+9)*720+Math.sin(q*3+i)*30,y,[Math.cos(q*6+i),1],q*3+i,()=>fs(rr(-9,-6,18,12,2),[K.mag,K.yel,K.cob,K.cor,K.grn,K.cyan][i%6],2.4))}}
function finale(t){ // 27.95 ->
  if(t<27.85)return;const i=eio((t-27.85)/.45);c.save();c.beginPath();c.arc(360,620,i*920,0,TAU);c.clip();
  c.fillStyle='#bfe9f7';c.fillRect(0,0,W,H);c.globalAlpha=.6;burst(360,560,1,-t*.08,'#fff','#d9f4fc');c.globalAlpha=1;cloud(90+t*3,250,.8);cloud(720-t*3,330,.9);
  fs(P('M-20 900 C120 830 240 880 360 850 C500 820 620 860 760 830 V1300 H-20Z'),'#8fd06a',5);fs(P('M-20 1010 C160 960 260 1040 420 1000 C560 968 640 1010 760 984 V1070 C640 1090 560 1040 420 1078 C260 1116 160 1040 -20 1092Z'),K.cyan,4);skyline(960,t,28.0);
  confetti(t,28.3);portrait(t,27.95,360,560,250,590);
  pop(t,28.1,99,360,862,()=>chip('ऋतु खंडुडी',0,0,116,K.mag,'#fff'),{r:-.012});pop(t,28.75,99,360,972,()=>chip('विधायक, कोटद्वार',0,0,50,'#fff',K.navy));
  pop(t,29.4,99,360,1098,()=>chip('जनता का विश्वास, कोटद्वार का विकास',0,0,36,K.yel,K.navy));c.restore()}

window.setT=t=>{const o=OUT;c=o;NOW=t;ZS=1;o.setTransform(S,0,0,S,0,0);o.globalAlpha=1;
  const map=t<5.3||(t>8.2&&t<28.4);if(map){
    // accumulate a few sub-frames only while the camera is moving fast: real motion blur
    const v0=camera(t),v1=camera(t+1/60),sp=Math.hypot(v1[0]-v0[0],v1[1]-v0[1])*v0[2],n=sp>5?Math.min(14,Math.ceil(sp/3.5)):1;
    for(let k=0;k<n;k++){const tk=t+k/n/60;CAM=camera(tk);NOW=tk;o.save();o.globalAlpha=1;const g=n>1?SUB:o;c=g;g.save();g.setTransform(S,0,0,S,0,0);g.translate(360,(t<6||t>27.5)?640:610);g.scale(CAM[2],CAM[2]);g.translate(-CAM[0],-CAM[1]);world(tk);g.restore();if(n>1){o.globalAlpha=1/(k+1);o.drawImage(SUB.canvas,0,0,W,H)}o.restore()}
    c=o;NOW=t}
  // opening title + real Kotdwar spots
  if(t<2.6){const e=0;pop(t+.5,.0,2.7,360,196,()=>chip('कोटद्वार',0,0,132,K.mag,'#fff'),{r:-.02});pop(t,.72,2.2,360,340,()=>chip('की राजनीति',0,0,78,'#fff',K.navy),{r:.015});
    [['सिद्धबली मंदिर',205,622,.1],['रेलवे स्टेशन',562,622,.45],['झंडा चौक',520,790,.8],['कण्वाश्रम',150,968,1.05],['खोह नदी',520,985,1.25]].forEach(([s,x,y,a])=>pop(t,a,2.2,x,y,()=>chip(s,0,0,33,K.yel,K.navy,{rad:20})))}
  versus(t);hero(t);lower(t);
  if(t>25.2&&t<28.4){pop(t,25.31,27.75,360,128,()=>chip('जनता का विश्वास',0,0,70,K.mag,'#fff'),{r:-.015});pop(t,26.78,27.75,360,1110,()=>chip('कोटद्वार का विकास',0,0,70,K.yel,K.navy),{r:.012});
    if(t>25.9){const[x,y,z]=CAM;POS.forEach((p,i)=>pop(t,25.9+i*.05,27.55,360+(p[0]-x)*z,610+(p[1]-y)*z-74,()=>{fs(P('M0 26 C-20 2 -22 -8 -22 -16 A22 22 0 0 1 22 -16 C22 -8 20 2 0 26Z'),HUE[i],3.5);if(i<10)txt(String(i+1),0,-6,25,'#fff',{f:'Pop'});else fs(circ(0,-15,8),'#fff',0)}))}}
  finale(t)};
