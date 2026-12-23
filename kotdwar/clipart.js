// Outlined isometric clipart kit. Tile-local units: x -> right/down, y -> left/down, z -> up.
const S=1.5,W=720,H=1280,TAU=Math.PI*2,KX=.866,KY=.5;
let c=null,ZS=1,NOW=0;
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),lerp=(a,b,v)=>a+(b-a)*v;
const eo=v=>1-Math.pow(1-cl(v),3),eio=v=>{v=cl(v);return v<.5?4*v*v*v:1-Math.pow(-2*v+2,3)/2};
const bk=v=>{v=cl(v);return 1+2.2*Math.pow(v-1,3)+1.2*Math.pow(v-1,2)};
const el=v=>v<=0?0:v>=1?1:1+Math.pow(2,-9*v)*Math.sin((v*8-.75)*2.094)*1.0; // springy
const hs=i=>{const x=Math.sin(i*91.7+47.3)*24634.6345;return x-Math.floor(x)};
const K={navy:'#14213d',cob:'#2563eb',cyan:'#5cc8f2',ice:'#dff2fb',yel:'#ffd23f',cor:'#ff6b4a',mag:'#d6146b',lime:'#9bd35a',grn:'#3fa34d',dgrn:'#1f7a4d',white:'#ffffff',sand:'#e9b872',grey:'#aab6c4',road:'#4a5568',brick:'#c8553d',cream:'#fff3d6'};
const mixc=(h,k,v)=>{const p=s=>[1,3,5].map(i=>parseInt(s.substr(i,2),16)),a=p(h),b=p(k);return'#'+a.map((x,i)=>Math.round(lerp(x,b[i],v)).toString(16).padStart(2,'0')).join('')};
const dk=(h,v)=>mixc(h,'#14213d',v),lt=(h,v)=>mixc(h,'#ffffff',v);
const iso=(x,y,z=0)=>[(x-y)*KX,(x+y)*KY-z*ZS];
const P=d=>new Path2D(d),circ=(x,y,r,q=r)=>{const p=new Path2D();p.ellipse(x,y,Math.max(0,r),Math.max(0,q),0,0,TAU);return p},rr=(x,y,w,h,r=0)=>{const p=new Path2D();p.roundRect(x,y,w,h,r);return p};
function poly(a){const p=new Path2D();a.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));p.closePath();return p}
function fs(p,f,lw=3,st=K.navy){if(f){c.fillStyle=f;c.fill(p)}if(lw){c.strokeStyle=st;c.lineWidth=lw;c.lineJoin='round';c.lineCap='round';c.stroke(p)}}
function at(x,y,s,r,f){c.save();c.translate(x,y);if(r)c.rotate(r);Array.isArray(s)?c.scale(...s):c.scale(s,s);f();c.restore()}
const on=(x,y,z,f)=>{const[a,b]=iso(x,y,z);c.save();c.translate(a,b);f();c.restore()}; // upright clipart standing at a spot
const q3=(pts,f,lw)=>fs(poly(pts.map(p=>iso(...p))),f,lw);
function box(x,y,z,w,d,h,col,o={}){const X=x+w,Y=y+d,Z=z+h,lw=o.lw??3;
  q3([[x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z]],o.l||col,lw);q3([[X,Y,z],[X,y,z],[X,y,Z],[X,Y,Z]],o.r||dk(col,.22),lw);q3([[x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z]],o.t||lt(col,.35),lw)}
// draw flat 2D artwork on a wall. L = front-left wall (plane y), R = front-right wall (plane x). origin = top-left, v goes down
function wallL(x,y,z,f){const[a,b]=iso(x,y,z);c.save();c.transform(KX,KY,0,ZS,a,b);f();c.restore()}
function wallR(x,y,z,f){const[a,b]=iso(x,y,z);c.save();c.transform(KX,-KY,0,ZS,a,b);f();c.restore()}
function floor(f){c.save();c.transform(KX,KY,-KX,KY,0,0);f();c.restore()}
function wins(u,v,nx,ny,w,h,gx,gy,col=K.cyan){for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const x=u+i*gx,y=v+j*gy;fs(rr(x,y,w,h,2),col,2);c.fillStyle='rgba(255,255,255,.55)';c.beginPath();c.moveTo(x+2,y+h*.7);c.lineTo(x+w*.6,y+2);c.lineTo(x+w*.85,y+2);c.lineTo(x+2,y+h-2);c.fill()}}
function txt(s,x,y,size,col,o={}){c.font=`${o.w||800} ${size}px ${o.f||'Anek'}`;c.textAlign=o.a||'center';c.textBaseline='alphabetic';const m=c.measureText(s).width;c.save();c.translate(x,y);if(o.max&&m>o.max)c.scale(o.max/m,o.max/m);if(o.st){c.lineJoin='round';c.strokeStyle=o.st;c.lineWidth=o.lw||size*.2;c.strokeText(s,0,0)}c.fillStyle=col;c.fillText(s,0,0);c.restore();return m}
function sign(s,u,v,w,h,bg,fg,size){fs(rr(u,v,w,h,4),bg,2.5);txt(s,u+w/2,v+h*.5+size*.33,size,fg,{max:w-8})}
function gable(x,y,z,w,d,h,col){const m=y+d/2,Z=z+h,X=x+w;q3([[x-6,y-6,z],[X+6,y-6,z],[X+6,m,Z],[x-6,m,Z]],dk(col,.2));q3([[X,y+d,z],[X,y,z],[X,m,Z-3]],K.cream);q3([[x-6,y+d+6,z-3],[X+6,y+d+6,z-3],[X+6,m,Z],[x-6,m,Z]],col);
  c.save();c.globalAlpha=.35;for(let i=1;i<w/16;i++){const u=x+i*16,a=iso(u,y+d+5,z-2),b=iso(u,m,Z);fs(P(`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`),null,1.6)}c.restore()}
function tank(x,y,z,r,h,col,water){const[a,b]=iso(x,y,z),R=r*1.2247,Q=r*.7071,p=new Path2D();p.ellipse(a,b,R,Q,0,0,Math.PI);p.lineTo(a-R,b-h*ZS);p.ellipse(a,b-h*ZS,R,Q,0,Math.PI,0,true);p.closePath();fs(p,col);fs(circ(a,b-h*ZS,R,Q),lt(col,.4));if(water){fs(circ(a,b-h*ZS+2,R*.84,Q*.84),water,2.5);
  c.save();c.translate(a,b-h*ZS+2);c.scale(1,Q/R);c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=4;for(let i=0;i<3;i++){c.beginPath();c.arc(0,0,R*(.25+.2*i),NOW*2+i*2,NOW*2+i*2+2.2);c.stroke()}c.rotate(NOW*1.2);c.strokeStyle=K.navy;c.lineWidth=6;c.beginPath();c.moveTo(-R*.8,0);c.lineTo(R*.8,0);c.stroke();c.restore();fs(circ(a,b-h*ZS+2,7,5),K.yel,2.5)}}

// ---------- props ----------
function tree(x,y,s=1,col=K.grn){on(x,y,0,()=>at(0,0,[s,s*cl(ZS,0,1.3)],Math.sin(NOW*1.6+x)*.025,()=>{fs(P('M-4 0 L-4 -26 L4 -26 L4 0Z'),'#8a5a34',2.5);fs(P('M0 -84 C22 -84 30 -66 25 -54 C36 -42 24 -22 6 -24 L-6 -24 C-24 -22 -36 -42 -25 -54 C-30 -66 -22 -84 0 -84Z'),col);fs(P('M-13 -62 Q-8 -72 2 -72'),null,3.5,'rgba(255,255,255,.6)')}))}
function sal(x,y,s=1){on(x,y,0,()=>at(0,0,[s,s*cl(ZS,0,1.3)],Math.sin(NOW*1.3+x)*.02,()=>{fs(P('M-4 0 L-3 -60 L3 -60 L4 0Z'),'#8a5a34',2.5);fs(circ(0,-78,20,38),K.dgrn);fs(P('M-8 -92 Q-6 -104 2 -106'),null,3.5,'rgba(255,255,255,.45)')}))}
function lemon(x,y,s=1){tree(x,y,s,'#6cbf4b');on(x,y,0,()=>at(0,0,[s,s*cl(ZS,0,1.3)],0,()=>[[-14,-44],[8,-62],[14,-40],[-4,-32]].forEach(([a,b])=>fs(circ(a,b,5.5,4.5),K.yel,2))))}
function person(x,y,s,o={}){on(x,y,0,()=>at(0,-Math.abs(Math.sin(NOW*5+x))*(o.hop??3),[s*(o.flip||1),s],0,()=>{const sk=o.skin||'#d99a6c';
  if(o.dress)fs(P('M-9 -38 L9 -38 L16 -8 L-16 -8Z'),o.col,2.5);else fs(rr(-9,-38,18,24,5),o.col,2.5);
  fs(P('M-5 -14 L-5 0 M5 -14 L5 0'),null,o.dress?4:6,o.dress?sk:K.navy);
  const w=o.wave?Math.sin(NOW*9+x)*.35:0;at(9,-34,1,o.wave?-2.4+w:-.35,()=>fs(P('M0 0 L0 17'),null,5,sk));at(-9,-34,1,o.cheer?2.4-w:.35,()=>fs(P('M0 0 L0 17'),null,5,sk));
  fs(circ(0,-50,10.5),sk,2.5);if(o.dress){fs(P('M-11 -48 C-14 -66 14 -66 11 -48 C8 -57 -8 -57 -11 -48Z'),K.navy,1.5);fs(P('M-10 -50 q-7 10 -3 18 M10 -50 q7 10 3 18'),null,4)}else fs(P('M-11 -51 C-12 -65 12 -65 11 -51 C6 -56 -6 -56 -11 -51Z'),K.navy,1.5);
  fs(circ(-3.6,-49,1.3),K.navy,0);fs(circ(3.6,-49,1.3),K.navy,0);fs(P('M-3 -44.5 Q0 -42 3 -44.5'),null,1.6);if(o.bag)fs(rr(-17,-36,9,17,3),o.bag,2)}))}
function vehicle(x,y,len,wid,h,col,o={}){ // drives along x
  const wl=(u)=>{const[a,b]=iso(x+u,y+wid,7);fs(circ(a,b,8,8.6),K.navy,2);fs(circ(a,b,3.2),K.grey,0)};
  box(x,y,8,len,wid,h,col);wl(len*.2);wl(len*.8);
  wallL(x,y+wid,8+h,()=>{if(o.bus){wins(6,6,Math.floor((len-12)/17),1,13,h*.36,17,0,'#cdefff');c.fillStyle=o.stripe||K.yel;c.fillRect(1.5,h*.58,len-3,h*.12)}else{fs(P(`M${len*.18} 4 H${len*.82} V${h*.5} H${len*.18}Z`),'#cdefff',2)}});
  wallR(x+len,y+wid,8+h,()=>{fs(rr(4,5,wid-8,h*.42,3),'#cdefff',2);fs(circ(6,h*.8,3),K.yel,1.5);fs(circ(wid-6,h*.8,3),K.yel,1.5)})}
function pole(x,y,h,f){const[a,b]=iso(x,y,0);fs(P(`M${a} ${b} L${a} ${b-h*ZS}`),null,6);fs(P(`M${a} ${b} L${a} ${b-h*ZS}`),null,2.5,K.grey);at(a,b-h*ZS,1,0,f)}
function tricolour(){ // national flag, waving
  const w=i=>Math.sin(NOW*6-i*.9)*3;['#ff9933','#ffffff','#138808'].forEach((col,k)=>{const p=new Path2D();for(let i=0;i<=8;i++)p.lineTo(i*6.5,k*11+w(i)*(i/8));for(let i=8;i>=0;i--)p.lineTo(i*6.5,k*11+11+w(i)*(i/8));p.closePath();fs(p,col,0)});fs(circ(26,16.5+w(4)*.5,4),null,1.6,'#000080');const o=new Path2D();for(let i=0;i<=8;i++)o.lineTo(i*6.5,w(i)*(i/8));for(let i=8;i>=0;i--)o.lineTo(i*6.5,33+w(i)*(i/8));o.closePath();fs(o,null,2.2)}
function cloud(x,y,s){at(x,y,s,0,()=>{fs(P('M-52 16 C-74 16 -72 -12 -48 -12 C-46 -40 -8 -46 4 -24 C20 -40 48 -28 44 -6 C66 -8 68 16 48 16Z'),K.white);fs(P('M-36 -6 Q-32 -24 -14 -24'),null,4,K.ice)})}
function elephant(x,y,s){on(x,y,0,()=>at(0,0,s,0,()=>{const g='#8fa0b5',e=Math.sin(NOW*3)*.12,k=Math.sin(NOW*2.4)*5;[[-30,0],[-12,1],[14,0],[30,1]].forEach(([a,b])=>fs(rr(a-7,-32,15,32,4),b?g:dk(g,.2)));fs(P('M-44 -34 C-50 -78 -14 -90 14 -82 C44 -76 48 -48 42 -26 L-40 -26Z'),g);fs(P('M-44 -56 q-12 12 -8 26'),null,4);
  fs(P(`M34 -88 C62 -94 76 -72 70 -52 C74 -34 ${70+k} -22 ${74+k} -8 L${64+k} -6 C${58+k*.6} -22 60 -34 54 -40 C36 -40 26 -52 28 -68Z`),g);at(38,-72,1,e,()=>fs(P('M0 -14 C-26 -20 -32 8 -16 24 C-6 24 4 10 4 -4Z'),lt(g,.25)));fs(P('M58 -42 q10 8 20 2'),null,6);fs(P('M58 -42 q10 8 20 2'),null,3,'#fff');fs(circ(56,-70,2.8),K.navy,0)}))}
function deer(x,y,s){on(x,y,0,()=>at(0,0,s,0,()=>{const g='#c98a4b';fs(P('M-16 -24 L-17 0 M-8 -24 L-8 0 M12 -24 L12 0 M19 -24 L20 0'),null,4.5);fs(P('M-22 -36 C-10 -44 12 -42 22 -40 L28 -62 L40 -66 L46 -58 L36 -52 L28 -24 L-18 -22Z'),g);[[-8,-34],[2,-30],[12,-34]].forEach(q=>fs(circ(q[0],q[1],2),'#fff',0));fs(P('M32 -64 l-4 -16 m2 8 l-8 -3 M37 -65 l3 -16 m-1 8 l8 -4'),null,2.8);fs(circ(39,-60,1.6),K.navy,0)}))}

// ---------- island ----------
function island(r=150,top=K.lime,th=26){const z=ZS;ZS=1;q3([[-r,r,-th],[r,r,-th],[r,r,0],[-r,r,0]],'#c98a4b',4);q3([[r,r,-th],[r,-r,-th],[r,-r,0],[r,r,0]],'#a66a38',4);q3([[-r,-r],[r,-r],[r,r],[-r,r]],top,4);
  floor(()=>{c.fillStyle='rgba(255,255,255,.22)';for(let i=0;i<14;i++)c.fillRect(-r+12+hs(i+r)*(2*r-40),-r+12+hs(i+30)*(2*r-30),14,4)});ZS=z}
const slab=(x,y,w,d,col,lw=2.5)=>q3([[x,y],[x+w,y],[x+w,y+d],[x,y+d]],col,lw);
function roadX(y,w,x0=-150,x1=150,grow=1){const X=lerp(x0,x1,grow);if(grow<=0)return;slab(x0,y,X-x0,w,K.road);const n=Math.floor((X-x0)/30);for(let i=0;i<n;i++)slab(x0+8+i*30,y+w/2-2,15,4,'#fff',0)}

// ================= PROJECT SITES (g = growth 0..1+, q = seconds since arrival) =================
const SITE=[];
SITE[0]=(g,q)=>{island();slab(-140,40,280,100,'#c3ccd6');roadX(66,48); // bus stand
  ZS=g;box(-120,-110,0,210,90,70,K.white);wallL(-120,-20,70,()=>{wins(10,26,6,1,24,30,33,0);sign('बस अड्डा',30,-52,150,44,K.cob,'#fff',30)});wallR(90,-20,70,()=>wins(12,24,2,1,26,30,36,0));
  box(-126,-26,60,222,44,8,K.yel);[-118,-14,84].forEach(x=>box(x,8,0,6,6,60,K.grey));ZS=1;tree(118,-118,.9);
  const d=eo(q/1.0);vehicle(lerp(-420,-96,d),70,104,38,44,K.cor,{bus:1});if(q>.25)vehicle(lerp(-420,30,eo((q-.2)/.9)),112,96,34,42,K.cob,{bus:1,stripe:'#fff'});person(-30,30,.8,{col:K.mag,dress:1});person(4,32,.8,{col:K.grn})};
SITE[1]=(g,q)=>{island(150,'#b9dc72'); // railway station: long gabled building, yellow name board
  slab(-150,48,300,64,'#a58a6d');for(let i=0;i<13;i++)slab(-146+i*23,54,9,52,'#6d4c35',1.5);[64,92].forEach(y=>q3([[-150,y,2],[150,y,2],[150,y+5,2],[-150,y+5,2]],K.grey,2));
  slab(-140,4,280,38,'#d9dee4');ZS=g;box(-112,-92,0,220,74,56,'#f6c667');wallL(-112,-18,56,()=>{for(let i=0;i<6;i++){fs(P(`M${12+i*35} 56 V24 A11 11 0 0 1 ${34+i*35} 24 V56Z`),i===2?'#7a3b1c':'#cdefff',2.5)}});wallR(108,-18,56,()=>wins(14,18,2,1,18,24,28,0));gable(-112,-92,56,220,74,40,K.brick);
  box(-30,-30,0,64,24,96,'#f6c667');wallL(-30,-6,96,()=>{fs(circ(32,20,13),'#fff',3);const a=NOW*1.5;fs(P(`M32 20 l${Math.sin(a)*9} ${-Math.cos(a)*9} M32 20 l${Math.sin(a/6)*6} ${-Math.cos(a/6)*6}`),null,2.5)});
  box(-128,24,0,5,5,58,K.grey);box(-36,24,0,5,5,58,K.grey);wallL(-134,30,66,()=>{fs(rr(0,0,112,40,3),K.yel,3);txt('कोटद्वार',56,29,29,K.navy)});ZS=1;
  const x=lerp(-560,-40,eo(q/1.1));for(let i=1;i>=0;i--)vehicle(x-i*0-(i?128:0),62,122,40,46,i?K.cob:'#1d4fc4',{bus:1,stripe:i?'#fff':K.cor});person(60,24,.8,{col:K.cor,wave:1})};
SITE[2]=(g,q)=>{island(150,'#a8dc8c');slab(-150,70,300,46,'#d9dee4');ZS=g; // passport office
  box(-100,-100,0,170,120,112,'#e8f1fb');wallL(-100,20,112,()=>{wins(12,14,5,2,24,24,31,34);sign('पासपोर्ट ऑफिस',8,74,154,34,'#1b2f6b',K.yel,22)});wallR(70,20,112,()=>wins(14,14,3,3,24,22,33,32));box(-106,-106,112,182,132,8,K.cob);ZS=1;
  const v=el((q-.3)/.9),[a,b]=iso(-10,-40,g*120);if(v>0)at(a,b-74+Math.sin(NOW*2.6)*6,v*1.05,-.1,()=>{fs(rr(-6,-66,96,132,8),'#fff');fs(rr(-48,-70,96,136,8),'#1b2f6b',4);fs(circ(0,-16,24),null,3.5,K.yel);fs(circ(0,-16,10,24),null,2.6,K.yel);fs(P('M-24 -16 H24 M-20 -29 H20 M-20 -3 H20'),null,2.4,K.yel);txt('PASSPORT',0,32,17,K.yel,{f:'Pop',w:700});fs(P('M-18 46 H18'),null,3.5,K.yel)});
  person(-60,92,.95,{col:K.cor,wave:1});person(-20,96,.95,{col:K.mag,dress:1});person(110,60,.95,{col:K.grn});tree(120,-110,.9)};
SITE[3]=(g,q)=>{island(150,'#b5e08a');slab(-140,-130,270,262,'#dfe5ec');ZS=g; // sewage treatment plant, still being built
  box(-128,-124,0,92,70,58,K.white);wallL(-128,-54,58,()=>{sign('STP',10,8,72,26,K.dgrn,'#fff',24);wins(12,38,3,1,18,14,24,0)});
  tank(58,-62,0,48,32,'#9fb3c8',K.cyan);tank(-62,56,0,52,30,'#9fb3c8','#4fb6e8');tank(66,66,0,36,26,'#9fb3c8','#7fdcc0');ZS=1;
  [[-10,-62,14,-62],[-6,58,26,62],[60,-10,64,28]].forEach(([a,b,d,e])=>{const p=iso(a,b,12),r=iso(d,e,12);fs(P(`M${p} L${r}`),null,15);fs(P(`M${p} L${r}`),null,9,K.grn)});
  if(g>.05){const[a,b]=iso(-128,20,0);at(a-4,b,[1,cl(g,0,1.1)],0,()=>{fs(P('M0 0 V-226'),null,13);fs(P('M0 0 V-226'),null,7,K.yel);for(let i=0;i<9;i++)fs(P(`M-4 ${-i*24-8} L4 ${-i*24-22}`),null,2);const sw=.75+.25*Math.sin(NOW*.9);fs(P(`M${-46*sw} -214 L0 -246 L${150*sw} -214`),null,2.6);fs(P(`M${-50*sw} -212 H${156*sw}`),null,12);fs(P(`M${-50*sw} -212 H${156*sw}`),null,6.5,K.yel);fs(rr(-50*sw-8,-212,20,20,2),K.grey);const hx=118*sw,hy=-150+12*Math.sin(NOW*1.3);fs(P(`M${hx} -208 V${hy}`),null,2.5);fs(rr(hx-17,hy,34,13,2),K.cor)})}
  person(0,122,.95,{col:K.yel})};
const school=(x,y,w,d,h,col,rf,name,ns)=>{box(x,y,0,w,d,h,col);wallL(x,y+d,h,()=>{const n=Math.floor(w/34);wins(8,h*.62,n,1,20,h*.28,(w-16)/n,0);if(name)sign(name,w*.05,h*.19,w*.9,h*.38,rf,'#fff',ns)});wallR(x+w,y+d,h,()=>wins(10,h*.4,Math.floor(d/36),1,20,h*.34,34,0));gable(x,y,h,w,d,26,rf)};
SITE[4]=(g,q)=>{island();slab(-140,30,280,100,'#e9cf9a');ZS=g; // kendriya vidyalaya
  box(-128,-116,0,232,104,92,'#fff1cf');wallL(-128,-12,92,()=>{wins(12,12,6,1,24,24,36,0,'#bfe9ff');wins(12,56,2,1,24,24,36,0,'#bfe9ff');wins(156,56,2,1,24,24,36,0,'#bfe9ff');fs(rr(94,50,42,42,[20,20,0,0]),'#7a3b1c')});wallR(104,-12,92,()=>wins(12,14,2,2,26,24,42,42,'#bfe9ff'));box(-134,-122,92,244,116,8,K.cor);
  box(-104,-24,92,184,8,34,K.cob);wallL(-104,-16,126,()=>txt('केंद्रीय विद्यालय',92,26,26,'#fff',{max:172}));ZS=1;
  if(g>.05)pole(106,56,150*cl(g),tricolour);[[-90,62,K.white,1],[-56,82,K.white,0],[-20,62,K.white,1],[16,84,K.white,0]].forEach(([x,y,col,dr],i)=>{if(q>.3+i*.07)person(x,y,.95,{col:dr?K.cob:K.white,dress:dr,wave:i%2===0,bag:K.cor,hop:7})});tree(-122,118,.8)};
SITE[5]=(g,q)=>{island(150,'#a5dba0');slab(-120,50,240,80,'#dfe5ec');ZS=g; // hi-tech library
  box(-110,-110,0,200,130,46,K.cob);box(-90,-110,46,180,110,46,K.white);wallL(-110,20,46,()=>{wins(10,10,5,1,30,28,37,0,'#bfe9ff')});wallL(-90,0,92,()=>{sign('हाइटेक लाइब्रेरी',8,7,164,32,K.mag,'#fff',25)});wallR(90,20,46,()=>wins(12,10,3,1,30,28,38,0,'#bfe9ff'));wallR(90,0,92,()=>wins(10,12,3,1,24,24,32,0,K.yel));
  [K.cor,K.yel,K.grn].forEach((col,i)=>{box(-52+i*6,-92+i*4,92+i*16,86,58,13,col);wallL(-52+i*6,-34+i*4,102+i*16,()=>{c.fillStyle='#fff';c.fillRect(4,1,78,7)})});ZS=1;
  const v=el((q-.35)/.8),[a,b]=iso(-10,-60,g*142);if(v>0)at(a,b-30,v,0,()=>{for(let i=0;i<3;i++){const p=new Path2D();p.arc(0,0,20+i*17,-Math.PI*.75,-Math.PI*.25);c.globalAlpha=.35+.65*(Math.floor(NOW*4)%4>i?1:0);fs(p,null,12);fs(p,null,7,K.cyan);c.globalAlpha=1}fs(circ(0,-2,8),K.cyan)});
  person(-60,84,.95,{col:K.yel,bag:K.cor});person(20,88,.95,{col:K.mag,dress:1,wave:1});tree(122,-20,.8)};
SITE[6]=(g,q)=>{island(150,'#bfe38c');slab(-130,40,260,90,'#f6d7e4');ZS=g; // girls hostel
  box(-90,-104,0,170,110,142,'#ffe3ee');wallL(-90,6,142,()=>{for(let j=0;j<3;j++)for(let i=0;i<4;i++){fs(rr(11+i*39,10+j*37,27,24,3),'#bfe9ff',2.5);fs(P(`M${8+i*39} ${31+j*37} h33`),null,4,K.mag)}fs(rr(68,118,34,24,[8,8,0,0]),K.mag,2.5)});wallR(80,6,142,()=>{wins(12,12,3,3,20,22,33,37)});box(-96,-110,142,182,122,8,K.mag);box(-76,-10,150,142,8,32,'#fff');wallL(-76,-2,182,()=>txt('गर्ल्स हॉस्टल',71,25,28,K.mag,{max:134}));ZS=1;
  [[-92,60,K.mag],[-54,84,K.cob],[-10,66,K.yel],[34,86,K.cor]].forEach(([x,y,col],i)=>{if(q>.2+i*.08)person(x,y,1.12,{col,dress:1,wave:1,cheer:i%2,hop:8,bag:i%2?0:K.cyan})});tree(122,-10,.9)};
function river(w,col=K.cyan){slab(-150,-w/2,300,w,col);floor(()=>{c.strokeStyle='#fff';c.lineWidth=4;c.lineCap='round';c.globalAlpha=.8;for(let i=0;i<12;i++){const x=((hs(i)*300+NOW*60)%290)-146,y=(hs(i+20)-.5)*(w-18);c.beginPath();c.moveTo(x,y);c.lineTo(Math.min(148,x+22),y);c.stroke()}c.globalAlpha=1})}
SITE[7]=(g,q)=>{island();river(128); // telisrot bridge: road along y over the river along x
  [[-120,-54],[104,50],[-70,58],[70,-52]].forEach(([x,y],i)=>on(x,y,0,()=>fs(P('M-14 4 L-10 -9 L4 -12 L14 -2 L12 5Z'),'#b9c3ce',2.5)));
  const L=300*cl(g);ZS=1;[-34,24].forEach(y=>{if(cl(g)*300-150>y)box(-26,y,-2,52,12,40,'#c3ccd6')});
  if(g>0){box(-34,-150,38,68,L,12,'#e3e8ee',{t:K.road});for(let y=-140;y<L-160;y+=30)q3([[-2,y,50],[2,y,50],[2,y+15,50],[-2,y+15,50]],'#fff',0);
    [-34,31].forEach(x=>{box(x,-150,50,3,L,13,K.yel,{lw:2.2});for(let y=-138;y<L-152;y+=36)box(x-1,y,50,5,5,20,K.cor,{lw:2})})}
  if(q>.35){const y=lerp(-200,60,((q-.35)*.55)%1.35);if(y<125){box(-22,y,54,26,44,17,K.mag);box(-20,y+9,71,22,24,13,'#cdefff')}}tree(-118,118,.8);tree(118,-120,.85)};
SITE[8]=(g,q)=>{island(150,'#c5e36f');[[-140,-140,110,90,'#e7c84c'],[30,-140,110,90,'#86c94c'],[-140,74,120,66,'#86c94c'],[10,80,130,60,'#e7c84c']].forEach(([x,y,w,d,col])=>{slab(x,y,w,d,col);for(let i=1;i<6;i++)q3([[x+i*w/6,y+5],[x+i*w/6+2,y+5],[x+i*w/6+2,y+d-5],[x+i*w/6,y+d-5]],dk(col,.2),0)});
  roadX(-28,66,-150,150,eo(q/.8));ZS=g;box(-126,-130,0,58,48,34,K.cream);wallL(-126,-82,34,()=>wins(8,9,2,1,14,14,24,0));gable(-126,-130,34,58,48,22,K.cor);ZS=1;
  [[-50,-62],[64,-70],[118,-60],[-110,60],[96,62]].forEach(([x,y],i)=>{const o=ZS;ZS=el((q-.1-i*.07)/.7);if(ZS>0)lemon(x,y,1.0);ZS=o});if(q>.4)vehicle(lerp(-300,150,((q-.4)*.55)%1.2),2,58,26,22,K.cob);
  if(g>.1){const v=bk((q-.3)/.4);if(v>0)on(-22,62,0,()=>at(0,0,v,0,()=>{fs(P('M0 0 V-46'),null,8);fs(P('M-62 -92 H58 L76 -69 L58 -46 H-62Z'),K.dgrn,3.5);txt('निम्बूचौड़',-2,-61,26,'#fff')}))}};
SITE[9]=(g,q)=>{island(150,'#7cc65a'); // laldhang - chillarkhal forest road, coming soon
  [[-130,-128],[-88,-118],[-40,-130],[8,-120],[56,-130],[104,-118],[-118,-84],[-60,-78],[84,-80],[130,-88]].forEach(([x,y],i)=>{ZS=el((q-.05*i)/.7);if(ZS>0)sal(x,y,1.05+hs(i)*.25)});ZS=1;
  slab(-150,-24,300,64,'#c9a06a');for(let i=0;i<22;i++){const[a,b]=iso(-145+hs(i)*285,-18+hs(i+9)*52);fs(circ(a,b,3.4,2.4),'#a67c48',0)}const p=cl((q-.3)/2.2)*.62;roadX(-24,64,-150,150,p);
  const x=lerp(-150,150,p);ZS=1;box(x-46,-12,16,44,40,24,K.yel);box(x-42,-9,40,22,34,24,'#cdefff');box(x-46,-12,64,30,40,5,K.cor);{const[a,b]=iso(x+6,28,16);fs(circ(a,b,20,22),K.grey,3.5);fs(circ(a,b,8,9),K.navy,0)}
  elephant(-28,104,.62);elephant(34,130,.95);deer(128,96,1.0);sal(-138,30,.8)};
SITE[10]=(g,q)=>{island(150,'#b7df78');slab(-140,-10,280,60,'#e9cf9a');const w=cl((q-1.55)/1.1); // government schools: dull -> bright
  const sc=(wash)=>{const a=wash?['#cfd3d6','#9aa3ab']:null;school(-132,-128,120,72,64,a?a[0]:'#ffe08a',a?a[1]:K.cor,'राजकीय विद्यालय',17);school(22,-128,112,72,64,a?a[0]:'#bfe9ff',a?a[1]:K.cob,'राजकीय विद्यालय',17);school(-66,46,140,66,66,a?a[0]:'#ffd0e2',a?a[1]:K.mag,'राजकीय विद्यालय',19);
    if(wash){c.strokeStyle='#5b6670';c.lineWidth=2.5;[[-110,-56,40],[60,-56,36],[-30,112,40]].forEach(([x,y,z])=>wallL(x,y,z,()=>{c.beginPath();c.moveTo(0,0);c.lineTo(8,10);c.lineTo(3,18);c.lineTo(12,30);c.stroke()}))}};
  ZS=g;const X=lerp(-300,300,w);if(w<1){c.save();c.beginPath();c.rect(X,-400,900,800);c.clip();sc(true);c.restore()}if(w>0){c.save();c.beginPath();c.rect(-900,-400,900+X,800);c.clip();sc(false);c.restore()}ZS=1;
  if(w>0&&w<1){c.save();fs(P(`M${X} -170 V190`),null,9,'#fff');for(let i=0;i<9;i++){const y=-160+i*42+((NOW*160)%42);at(X+(hs(i)-.5)*34,y,.7+hs(i+4)*.7,NOW*3+i,()=>fs(P('M0 -13 L3.5 -3.5 L13 0 L3.5 3.5 L0 13 L-3.5 3.5 L-13 0 L-3.5 -3.5Z'),K.yel,2))}c.restore()}
  [[-112,52,K.cob,1],[-104,96,K.cor,0],[100,28,K.mag,1],[108,66,K.grn,0],[102,106,K.cob,1]].forEach(([x,y,col,dr],i)=>{if(q>1.8+i*.12)person(x,y,.95,{col,dress:dr,wave:1,hop:9,bag:K.yel})})};

// ================= KOTDWAR LANDMARKS =================
function shikhara(x,y,z,s,col){on(x,y,z,()=>at(0,0,[s,s*cl(ZS,0,1.15)],0,()=>{fs(P('M-34 0 V-34 H34 V0Z'),K.white);fs(P('M-10 0 V-18 A10 10 0 0 1 10 -18 V0Z'),K.cor);fs(P('M-38 -34 H38 V-42 H-38Z'),K.yel);fs(P('M-30 -42 C-28 -86 -12 -112 0 -122 C12 -112 28 -86 30 -42Z'),col);fs(P('M-12 -42 C-10 -84 -4 -106 0 -120 C4 -106 10 -84 12 -42 M-27 -62 H27 M-22 -82 H22'),null,2.6);fs(circ(0,-126,8,6),K.yel);fs(P('M0 -132 V-164'),null,3.5);const w=Math.sin(NOW*6)*3;fs(P(`M0 -164 L34 ${-154+w} L0 -144Z`),K.cor)}))}
function hillock(x,y,w,h,col){if(ZS>.02)on(x,y,0,()=>{const H=h*cl(ZS,0,1.15);fs(P(`M${-w} 0 C${-w*.8} ${-H*.7} ${-w*.4} ${-H} 0 ${-H} C${w*.4} ${-H} ${w*.8} ${-H*.7} ${w} 0 C${w*.6} ${w*.2} ${-w*.6} ${w*.2} ${-w} 0Z`),col,3.5);fs(P(`M${-w*.55} ${-H*.62} Q${-w*.35} ${-H*.88} ${-w*.08} ${-H*.9}`),null,5,'rgba(255,255,255,.5)')})}
function sidhbali(g){if(g<.02)return;ZS=g;hillock(0,0,128,112,'#5fb256');on(0,0,0,()=>{const H=112*cl(g,0,1.15);for(let i=0;i<9;i++){const u=i/9,yy=lerp(20,-H+6,u),xx=lerp(74,8,u);fs(rr(xx-17,yy-9,34,10,2),i%2?'#fff':K.cream,2)}});ZS=g;const z=106;shikhara(-46,-46+0,z-46,.72,K.yel);shikhara(0,0,z,1.05,K.cor);ZS=1}
function kanvashram(g){ZS=g;on(0,0,0,()=>at(0,0,[1.15,1.15*cl(g,0,1.15)],0,()=>{fs(rr(-44,-40,88,40,3),K.sand);fs(rr(-12,-28,24,28,[10,10,0,0]),'#7a4a24');fs(P('M-60 -36 L0 -88 L60 -36Z'),'#d9a441');for(let i=-3;i<4;i++)fs(P(`M${i*4} -80 L${i*15} -39`),null,2);fs(P('M-52 0 h104'),null,4)}));ZS=1;tree(-74,20,1.1);tree(70,-30,1.0);deer(26,58,.95)}
function jhanda(g){ZS=g;box(-30,-30,0,60,60,12,'#fff');box(-20,-20,12,40,40,16,K.cor);ZS=1;if(g>.05)pole(0,0,150*cl(g,0,1.1),tricolour)}
function panorama(q){ // Kotdwar: gateway town between the Shivaliks and the Khoh
  const G=(a,d=.7)=>el((q-a)/d);
  [[-250,-90,150,190,'#7fb7d9'],[-70,-130,190,250,'#5fa0cc'],[160,-110,180,215,'#7fb7d9'],[300,-70,120,150,'#5fa0cc']].forEach(([x,y,w,h,col],i)=>{const v=cl(G(-1+i*.05),0,1.1);at(x,y+40,[1,v],0,()=>{fs(P(`M${-w} 0 L${-w*.45} ${-h*.62} L${-w*.3} ${-h*.5} L0 ${-h} L${w*.35} ${-h*.5} L${w*.5} ${-h*.62} L${w} 0Z`),col,4);fs(P(`M${-w*.13} ${-h*.79} L0 ${-h} L${w*.14} ${-h*.8} L${w*.04} ${-h*.72} L${-w*.05} ${-h*.79}Z`),'#fff',3)})});
  at(0,90,1,0,()=>{island(232,K.lime,34);
    // Khoh river sweeps through the tile
    floor(()=>{const p=P('M-232 40 C-120 20 -80 130 20 110 C110 92 150 160 232 140 L232 200 C150 220 110 156 20 172 C-90 190 -130 84 -232 104Z');fs(p,K.cyan,3);c.save();c.clip(p);c.strokeStyle='#fff';c.lineWidth=5;c.lineCap='round';for(let i=0;i<14;i++){const x=((hs(i)*464+NOW*70)%464)-232,y=60+hs(i+7)*110;c.beginPath();c.moveTo(x,y);c.lineTo(x+26,y+3);c.stroke()}c.restore()});
    c.save();c.translate(...iso(-112,-92));sidhbali(cl(G(-.75),0,1.2));c.restore();
    c.save();c.translate(...iso(120,-150));c.scale(.62,.62);const z=ZS;stationMini(cl(G(-.7),0,1.2));ZS=z;c.restore();
    [[30,-190],[-10,-160],[205,-60],[-205,-10],[190,30],[-40,10]].forEach(([x,y],i)=>{ZS=G(-.7+i*.05);if(ZS>0)tree(x,y,.85);ZS=1});
    c.save();c.translate(...iso(66,14));c.scale(.95,.95);jhanda(cl(G(.0),0,1.2));c.restore();
    c.save();c.translate(...iso(-130,176));c.scale(.92,.92);kanvashram(cl(G(.2),0,1.2));c.restore();
    [[120,60],[150,80],[20,60]].forEach(([x,y],i)=>person(x,y,.8,{col:[K.mag,K.cob,K.cor][i],dress:i===0,wave:1}));
    // little bridge over the Khoh
    ZS=1;if(q>.3){const v=cl(G(.3),0,1);box(150,90,16,30,130*v,8,'#e3e8ee',{t:K.road});}});}
function stationMini(g){ZS=g;box(-112,-46,0,220,74,56,'#f6c667');wallL(-112,28,56,()=>{for(let i=0;i<6;i++)fs(P(`M${12+i*35} 56 V24 A11 11 0 0 1 ${34+i*35} 24 V56Z`),'#cdefff',2.5)});gable(-112,-46,56,220,74,40,K.brick);box(-30,14,0,64,24,96,'#f6c667');wallL(-30,38,96,()=>fs(circ(32,20,13),'#fff',3));ZS=1}
function mandirTile(q){island(150,'#8fd06a');const g=cl(el(q/.7),0,1.2);sidhbali(g);[[-120,-110],[120,-100],[-118,110],[116,100]].forEach(([x,y])=>tree(x,y,.9))}
