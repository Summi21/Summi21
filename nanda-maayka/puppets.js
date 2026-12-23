// Paper-cut toolkit + jointed puppets. Everything is drawn on a 720x1280 stage scaled by S.
const S=1.5,W=720,H=1280,TAU=Math.PI*2;
let c=null; // current 2d context
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,v)=>a+(b-a)*v;
const eo=v=>1-Math.pow(1-cl(v),3);
const eio=v=>{v=cl(v);return v<.5?4*v*v*v:1-Math.pow(-2*v+2,3)/2};
const bk=v=>{v=cl(v);return 1+2.7*Math.pow(v-1,3)+1.7*Math.pow(v-1,2)};
const pr=(t,a,d)=>cl((t-a)/d);
const hs=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const C={cream:'#f8edd6',ink:'#2b1d16',mari:'#f0941c',turm:'#f6bf3c',rose:'#d63b66',leaf:'#4a9450',dleaf:'#25603f',teal:'#14796f',
  peach:'#f7bb9b',terra:'#c4522d',mint:'#a7d8c6',plum:'#51406f',gold:'#f3b52f',skin:'#c98a5b',skin2:'#b57647',white:'#fffaf0',wood:'#6a3d20'};
let TQ=0; // stop-motion clock (12 fps)
const jit=(id,a=.012)=>(hs(id*17+Math.floor(TQ*6)*3.7)-.5)*2*a;

function at(x,y,s,r,f){c.save();c.translate(x,y);if(r)c.rotate(r);if(s!==1)Array.isArray(s)?c.scale(s[0],s[1]):c.scale(s,s);f();c.restore()}
function shade(h){c.shadowColor='rgba(35,14,4,.42)';c.shadowBlur=h*1.5*S;c.shadowOffsetY=h*S;c.shadowOffsetX=h*.35*S}
// a piece of cut paper: fill with drop shadow + lit edge
function cut(p,col,h=5,edge=.28){c.save();if(h)shade(h);c.fillStyle=col;c.fill(p);c.restore();
  if(edge){c.save();c.clip(p);c.strokeStyle=`rgba(255,255,255,${edge})`;c.lineWidth=2;c.translate(.6,1);c.stroke(p);c.restore()}}
function flat(p,col){c.fillStyle=col;c.fill(p)}
function line(p,col,w,h=0){c.save();if(h)shade(h);c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.stroke(p);c.restore()}
const P=d=>new Path2D(d);
const circ=(x,y,r,ry=r)=>{const p=new Path2D();p.ellipse(x,y,Math.max(r,0),Math.max(ry,0),0,0,TAU);return p};
const rect=(x,y,w,h,r=0)=>{const p=new Path2D();p.roundRect(x,y,w,h,r);return p};
function poly(a){const p=new Path2D();a.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));p.closePath();return p}

// ---------- scenery ----------
function hill(base,amp,seed,col,h=8,x0=-80,x1=800){const p=new Path2D();p.moveTo(x0,1400);
  for(let x=x0;x<=x1;x+=16)p.lineTo(x,base-amp*(.5+.5*Math.sin(x*.0085+seed))-amp*.3*Math.sin(x*.021+seed*2.3));
  p.lineTo(x1,1400);p.closePath();cut(p,col,h)}
function terraces(base,seed,col){for(let k=0;k<4;k++){const p=new Path2D();for(let x=-60;x<=780;x+=16){const y=base+k*24+14*Math.sin(x*.0085+seed+k*.2);x===-60?p.moveTo(x,y):p.lineTo(x,y)}c.save();c.setLineDash([26,7]);c.lineCap='butt';c.strokeStyle=col;c.lineWidth=5;c.globalAlpha=.55;c.stroke(p);c.restore()}}
function peak(x,y,w,h,col,cap=C.white,ht=8){cut(poly([[x-w,y],[x-w*.42,y-h*.52],[x-w*.3,y-h*.47],[x,y-h],[x+w*.26,y-h*.55],[x+w*.38,y-h*.6],[x+w,y]]),col,ht);
  // folded shadow face + snow cap
  c.save();c.globalAlpha=.16;flat(poly([[x,y-h],[x+w*.26,y-h*.55],[x+w*.38,y-h*.6],[x+w,y],[x+w*.12,y],[x-w*.05,y-h*.5]]),'#000');c.restore();
  if(cap)cut(poly([[x,y-h],[x+w*.2,y-h*.655],[x+w*.12,y-h*.6],[x+w*.05,y-h*.68],[x-w*.03,y-h*.57],[x-w*.1,y-h*.66],[x-w*.2,y-h*.63]]),cap,3)}
function deodar(x,y,s,col=C.dleaf){at(x,y,s,jit(x,.01),()=>{cut(rect(-5,-20,10,24),C.wood,3);for(let k=0;k<4;k++){const w=46-k*9,b=-14-k*27;cut(poly([[-w,b],[-w*.55,b-10],[0,b-52],[w*.55,b-10],[w,b],[w*.4,b-4],[0,b+3],[-w*.4,b-4]]),col,3)}})}
function bareTree(x,y,s,fl=1){at(x,y,[s*fl,s],jit(x,.01),()=>{line(P('M0 0 C-6 -50 8 -90 0 -140 M-1 -70 C-20 -95 -40 -100 -56 -128 M2 -95 C24 -112 36 -128 44 -160 M0 -140 C-6 -160 -20 -175 -24 -190 M0 -138 C10 -160 12 -180 10 -200 M-34 -104 C-46 -104 -58 -100 -70 -104 M30 -124 C44 -126 54 -132 66 -130'),'#3a2015',9,4)})}
function house(x,y,s,o={}){at(x,y,s,0,()=>{ // two-storey Garhwali stone + carved-wood house
  cut(rect(-92,-74,184,76,2),'#cfc0a4',6);for(let r=0;r<4;r++)for(let k=0;k<6;k++){c.globalAlpha=.5;flat(rect(-88+k*31+(r%2)*8,-70+r*18,25,14,3),hs(r*7+k)>.5?'#b5a484':'#dccfb4');c.globalAlpha=1}
  cut(rect(-20,-56,40,58,[18,18,0,0]),C.wood,2);flat(rect(-13,-48,26,50,[12,12,0,0]),o.lit?'#ffd874':'#2b140a');
  [-62,62].forEach(a=>{cut(rect(a-15,-50,30,30,2),C.wood,2);flat(rect(a-10,-45,20,20),o.lit?'#ffd874':'#2b140a')});
  cut(rect(-100,-138,200,66,2),'#8a4f28',5);for(let k=0;k<5;k++){const a=-76+k*38;cut(rect(a-14,-130,28,48,[14,14,0,0]),'#5c2f15',1);flat(rect(a-9,-124,18,38,[9,9,0,0]),o.lit?'#ffcf5e':'#24100a')}
  cut(rect(-106,-80,212,10),'#a8642f',3);
  cut(poly([[-124,-134],[-88,-190],[88,-190],[124,-134]]),'#6b7a80',7);for(let r=0;r<3;r++)for(let k=0;k<7-r;k++){c.globalAlpha=.35;flat(rect(-108+r*13+k*31,-151-r*18,27,14,2),r%2?'#93a4a8':'#4d5a60');c.globalAlpha=1}
  if(o.garland){for(let k=0;k<=16;k++){const u=k/16;cut(circ(-104+208*u,-134+22*Math.abs(Math.sin(u*Math.PI*4)),6.5),k%2?C.mari:C.turm,1.5)}}})}
function flower(x,y,r,col=C.mari,rot=0,n=9){at(x,y,1,rot,()=>{const p=new Path2D();for(let i=0;i<n;i++){const a=i/n*TAU;p.moveTo(0,0);p.ellipse(Math.cos(a)*r*.6,Math.sin(a)*r*.6,r*.44,r*.3,a,0,TAU)}cut(p,col,r>12?3:1.5,0);cut(circ(0,0,r*.36),C.turm,1,0)})}
function brahma(x,y,r,open=1,rot=0){at(x,y,1,rot,()=>{for(let k=2;k>=0;k--)for(let i=0;i<8;i++){const a=(i+k*.5)/8*TAU,R=r*(1-.24*(2-k))*open;at(0,0,1,a,()=>cut(P(`M0 0 C${R*.36} ${-R*.3} ${R*.26} ${-R*.8} 0 ${-R} C${-R*.26} ${-R*.8} ${-R*.36} ${-R*.3} 0 0Z`),['#fffdf4','#f4f3dc','#e2ebc2'][2-k],3))}
  cut(circ(0,0,r*.2),'#7c3f7a',2);for(let i=0;i<7;i++)flat(circ(Math.cos(i)*r*.1,Math.sin(i*2.4)*r*.1,r*.035),C.turm)})}
function buti(col,al,step=92){c.save();c.globalAlpha=al;for(let j=0;j<13;j++)for(let i=0;i<9;i++){const x=i*step+(j%2)*step/2,y=j*step*.86;c.save();c.translate(x,y);flat(P('M0 -16 C12 -8 12 8 0 14 C-12 8 -12 -8 0 -16Z'),col);flat(circ(-13,10,3.4),col);flat(circ(13,10,3.4),col);flat(circ(0,-23,3),col);c.restore()}c.restore()}
function rays(x,y,n,rot,c1,c2){c.fillStyle=c1;c.fillRect(-100,-100,920,1480);const p=new Path2D();for(let i=0;i<n;i++){const a=rot+i/n*TAU;p.moveTo(x,y);p.lineTo(x+1500*Math.cos(a),y+1500*Math.sin(a));p.lineTo(x+1500*Math.cos(a+Math.PI/n),y+1500*Math.sin(a+Math.PI/n));p.closePath()}cut(p,c2,3,0)}
function cloud(x,y,s,col=C.white){at(x,y,s,0,()=>{const p=new Path2D();[[-60,0,30],[-24,-20,38],[24,-16,34],[62,2,26],[0,6,40]].forEach(([a,b,r])=>{p.moveTo(a+r,b);p.arc(a,b,r,0,TAU)});cut(p,col,6,0);
  [[-24,-20,24],[26,-14,20]].forEach(([a,b,r])=>{const q=new Path2D();q.arc(a,b,r,Math.PI*.9,Math.PI*2.3);line(q,'rgba(90,60,40,.22)',3)})})}
function sun(x,y,r,col,rot,face){at(x,y,1,rot,()=>{const p=new Path2D();for(let i=0;i<18;i++){const a=i/18*TAU,b=TAU/36;p.moveTo(Math.cos(a-b)*r,Math.sin(a-b)*r);p.lineTo(Math.cos(a)*r*1.42,Math.sin(a)*r*1.42);p.lineTo(Math.cos(a+b)*r,Math.sin(a+b)*r)}cut(p,col,4)});cut(circ(x,y,r),face||C.turm,6)}

// ---------- faces ----------
function eye(x,y,w,o){ // almond folk-art eye
  if(o.closed){line(P(`M${x-w} ${y} Q${x} ${y+w*.75} ${x+w} ${y}`),C.ink,w*.24);return}
  const p=P(`M${x-w*1.1} ${y+w*.1} Q${x} ${y-w*.95} ${x+w*1.1} ${y} Q${x} ${y+w*.75} ${x-w*1.1} ${y+w*.1}Z`);flat(p,'#fffaf0');
  c.save();c.clip(p);flat(circ(x+(o.look||0)*w*.4,y+(o.lookY||0)*w*.3,w*.44),C.ink);flat(circ(x+(o.look||0)*w*.4-w*.12,y-w*.14,w*.12),'#fff');c.restore();
  line(P(`M${x-w*1.15} ${y+w*.12} Q${x} ${y-w} ${x+w*1.15} ${y}`),C.ink,w*.24)}
function face(r,skin,o={}){ // centred head
  cut(circ(0,0,r*.84,r),skin,4);
  c.save();c.globalAlpha=.28;flat(circ(-r*.48,r*.3,r*.2,r*.14),'#d8344a');flat(circ(r*.48,r*.3,r*.2,r*.14),'#d8344a');c.restore();
  const w=r*.23,m=o.mood;eye(-r*.36,-r*.02,w,o);eye(r*.36,-r*.02,w,o);
  const bt=m==='sad'?-.13:m==='angry'?.2:0,bi=m==='sad'?-.42:m==='angry'?-.2:-.3;
  line(P(`M${-r*.62} ${r*(-.3-bt*.3)} Q${-r*.4} ${-r*.44} ${-r*.14} ${r*bi}`),o.brow||C.ink,r*.075);line(P(`M${r*.62} ${r*(-.3-bt*.3)} Q${r*.4} ${-r*.44} ${r*.14} ${r*bi}`),o.brow||C.ink,r*.075);
  line(P(`M0 ${-r*.02} Q${r*.1} ${r*.22} ${-r*.05} ${r*.24}`),'rgba(70,25,10,.55)',r*.06);
  if(!o.beard){if(m==='sad')line(P(`M${-r*.17} ${r*.54} Q0 ${r*.42} ${r*.17} ${r*.54}`),'#a2202e',r*.1);
    else if(m==='shout')cut(circ(0,r*.5,r*.17,r*.19),'#7a1420',0,0);
    else flat(P(`M${-r*.24} ${r*.44} Q0 ${r*.5} ${r*.24} ${r*.44} Q0 ${r*.78} ${-r*.24} ${r*.44}Z`),'#b3202f')}
  if(o.stache)line(P(`M${-r*.32} ${r*.42} Q${-r*.14} ${r*.28} 0 ${r*.36} Q${r*.14} ${r*.28} ${r*.32} ${r*.42}`),o.stache,r*.12);
  if(o.bindi)flat(circ(0,-r*.32,r*.085),'#c81632');
  if(o.nath){const p=new Path2D();p.arc(-r*.34,r*.4,r*.3,0,TAU);line(p,C.gold,r*.065,1);flat(circ(-r*.34,r*.7,r*.075),'#c81632');flat(circ(-r*.56,r*.61,r*.05),C.white);flat(circ(-r*.12,r*.61,r*.05),C.white)}
  if(o.tear){const u=(TQ*.7)%1;[-1,1].forEach(q=>{c.save();c.globalAlpha=1-u*.7;flat(P(`M${q*r*.4} ${r*(.14+u*.6)} q${r*.1} ${r*.17} 0 ${r*.22} q${-r*.1} ${-r*.05} 0 ${-r*.22}Z`),'#8fd0ea');c.restore()})}
}
function limb(x,y,a1,l1,a2,l2,w,col,skin,bangle){ // jointed arm; angles from straight-down, radians
  const ex=x+Math.sin(a1)*l1,ey=y+Math.cos(a1)*l1,hx=ex+Math.sin(a2)*l2,hy=ey+Math.cos(a2)*l2;
  let p=new Path2D();p.moveTo(ex,ey);p.lineTo(hx,hy);line(p,skin,w*.72,3);
  if(bangle){const bx=lerp(ex,hx,.72),by=lerp(ey,hy,.72);line(P(`M${bx-Math.cos(a2)*w*.36} ${by+Math.sin(a2)*w*.36} L${bx+Math.cos(a2)*w*.36} ${by-Math.sin(a2)*w*.36}`),bangle,w*.36)}
  cut(circ(hx,hy,w*.48),skin,2,0);p=new Path2D();p.moveTo(x,y);p.lineTo(ex,ey);line(p,col,w,3);flat(circ(ex,ey,w*.14),'rgba(40,15,5,.45)');return[hx,hy]}

// ---------- frontal puppets (origin at feet, ~310 tall) ----------
function nanda(x,y,s,o={}){at(x,y,s,(o.rot||0)+jit(3+x*.01),()=>{
  const sit=o.sit,k=sit?70:0; // seated: shorter skirt
  // rangwali pichhora (yellow, red-dotted) behind
  const v=P(`M0 ${-322+k} C62 ${-322+k} 74 ${-268+k} 80 ${-205+k} C90 ${-140+k} 108 ${-70+k*.6} 104 ${-26+k*.2} L-104 ${-26+k*.2} C-108 ${-70+k*.6} -90 ${-140+k} -80 ${-205+k} C-74 ${-268+k} -62 ${-322+k} 0 ${-322+k}Z`);
  cut(v,C.turm,6);c.save();c.clip(v);for(let j=0;j<16;j++)for(let i=0;i<10;i++)flat(circ(-105+i*24+(j%2)*12,-318+k+j*20,4),'#c9203c');c.restore();line(v,'#c9203c',3.5);
  // skirt
  const sk=sit?P('M-36 -82 C-90 -70 -132 -34 -128 -4 Q0 16 128 -4 C132 -34 90 -70 36 -82Z'):P('M-30 -152 C-52 -100 -82 -40 -92 -2 Q-69 10 -46 0 Q-23 12 0 2 Q23 12 46 0 Q69 10 92 -2 C82 -40 52 -100 30 -152Z');
  cut(sk,'#c42048',5);c.save();c.clip(sk);const q=sit?-26:-34;line(P(`M-140 ${q} Q0 ${q+20} 140 ${q}`),C.gold,9);line(P(`M-140 ${q+15} Q0 ${q+35} 140 ${q+15}`),C.teal,8);for(let i=-5;i<6;i++)flat(circ(i*22,q-14+(sit?8:6)-Math.abs(i)*1.2,4),C.turm);c.restore();
  at(0,k,1,0,()=>{
    cut(P('M-42 -222 Q0 -238 42 -222 L31 -148 Q0 -140 -31 -148Z'),'#1d7a56',4);line(P('M-31 -154 Q0 -146 31 -154'),C.gold,7);
    const L=o.armL||[-.35,.5],R=o.armR||[.35,-.5];
    const hl=limb(-40,-214,L[0],42,L[1],40,17,'#1d7a56',C.skin,C.gold),hr=limb(40,-214,R[0],42,R[1],40,17,'#1d7a56',C.skin,C.gold);
    if(o.hold)o.hold(hl,hr);
    flat(rect(-9,-242,18,20),C.skin2);line(P('M-24 -222 Q0 -196 24 -222'),C.gold,5,1);cut(rect(-15,-238,30,10,3),'#c81632',1);for(let i=0;i<4;i++)flat(rect(-13+i*7,-236,5,6),C.gold);
    at(0,-272,1,(o.tilt||0)+jit(9,.01),()=>{cut(P('M0 -47 C40 -47 45 -10 40 26 Q0 44 -40 26 C-45 -10 -40 -47 0 -47Z'),C.ink,3);face(35,C.skin,Object.assign({nath:1,bindi:1},o));
      flat(P('M-31 -8 C-32 -34 -14 -37 0 -37 C14 -37 32 -34 31 -8 C27 -25 12 -31 0 -34 C-12 -31 -27 -25 -31 -8Z'),C.ink);
      cut(P('M-32 -28 L-37 -58 L-20 -44 L-13 -67 L0 -48 L13 -67 L20 -44 L37 -58 L32 -28 Q0 -42 -32 -28Z'),C.gold,3);flat(circ(0,-47,5),'#c81632');flat(circ(-18,-40,3.4),C.teal);flat(circ(18,-40,3.4),C.teal);
      line(P('M0 -35 L0 -22'),C.gold,2.5);[-1,1].forEach(q=>{cut(circ(q*31,16,6),C.gold,2);flat(circ(q*31,25,3),'#c81632')})})})})}
function shiva(x,y,s,o={}){at(x,y,s,jit(5+x*.01),()=>{const sk='#8fb3c4';
  line(P('M72 10 L72 -330'),'#8a5a24',7,4);cut(P('M72 -326 C48 -330 44 -352 50 -374 C56 -356 62 -350 67 -348 L72 -388 L77 -348 C82 -350 88 -356 94 -374 C100 -352 96 -330 72 -326Z'),C.gold,3);
  cut(P('M-30 -56 L-34 -2 L-10 -2 L-4 -56Z M4 -56 L10 -2 L34 -2 L30 -56Z'),sk,3);
  const d=P('M-34 -150 C-52 -110 -58 -74 -56 -46 L-34 -54 L-18 -42 L0 -54 L18 -42 L34 -54 L56 -46 C58 -74 52 -110 34 -150Z');cut(d,'#e8902c',4);c.save();c.clip(d);for(let i=0;i<9;i++)line(P(`M${-54+i*13} ${-140+(i%3)*20} q7 12 0 26`),C.ink,4.5);c.restore();
  cut(P('M-46 -224 Q0 -240 46 -224 L33 -146 Q0 -138 -33 -146Z'),sk,4);
  limb(-44,-214,-.35,44,o.join?1.1:.35,42,18,sk,sk);limb(44,-214,.55,44,.2,40,18,sk,sk);
  for(let i=0;i<9;i++){const a=Math.PI*(.05+.9*i/8);flat(circ(Math.cos(a)*30,-222+Math.sin(a)*42,4.5),'#6d3015')}
  flat(rect(-10,-244,20,22),'#7da3b5');line(P('M-26 -226 C-10 -206 16 -210 28 -228 C36 -242 48 -238 46 -252'),'#3f7d46',9,2);flat(circ(46,-254,6.5),'#3f7d46');
  at(0,-272,1,jit(8,.01),()=>{cut(P('M0 -50 C44 -48 46 -6 44 40 Q34 30 30 10 L-30 10 Q-34 30 -44 40 C-46 -6 -44 -48 0 -50Z'),'#4a2b1a',3);face(35,sk,{closed:o.closed,stache:null});
    [-.4,-.32,-.24].forEach(q=>line(P(`M-13 ${35*q-3} L13 ${35*q-3}`),'#fff8e6',2.4));flat(circ(0,-15,3.4,5),'#c81632');
    flat(P('M-31 -8 C-32 -36 -14 -39 0 -39 C14 -39 32 -36 31 -8 C27 -24 12 -30 0 -31 C-12 -30 -27 -24 -31 -8Z'),'#4a2b1a');
    cut(P('M-22 -38 C-30 -62 -16 -82 0 -84 C16 -82 30 -62 22 -38Z'),'#4a2b1a',3);line(P('M-20 -52 Q0 -44 20 -52'),'#7a4a2c',4);line(P('M-20 -39 Q0 -32 20 -39'),'#8a3a16',6);
    cut(P('M16 -78 C32 -74 36 -58 28 -48 C46 -56 42 -82 16 -78Z'),C.white,3)})})}
function rishi(x,y,s,o={}){at(x,y,s,jit(12+x*.01),()=>{const col=o.col||'#e67a1e';
  if(o.staff){line(P('M-66 6 L-60 -250'),'#7a4a20',7,3);cut(circ(-60,-254,8),'#7a4a20',2)}
  const b=P('M-40 -218 Q0 -236 40 -218 C52 -140 62 -60 66 0 Q0 14 -66 0 C-62 -60 -52 -140 -40 -218Z');cut(b,col,5);c.save();c.clip(b);[-34,-10,16,40].forEach(q=>line(P(`M${q*.5} -200 Q${q} -100 ${q*1.3} 6`),'rgba(110,35,0,.3)',4));line(P('M-44 -210 C-10 -150 30 -110 60 -80'),'#fff0d0',15);c.restore();
  const L=o.armL||[-.3,.9],R=o.armR||[.3,-.9];limb(-38,-206,L[0],44,L[1],42,18,col,C.skin2);limb(38,-206,R[0],44,R[1],42,18,col,C.skin2);
  at(0,-262,1,(o.tilt||0)+jit(x,.012),()=>{cut(circ(0,-46,17),o.hair||'#ece6da',3);line(P('M-15 -35 Q0 -29 15 -35'),'#8a3a16',5);cut(P('M0 -44 C40 -44 42 -10 38 14 L-38 14 C-42 -10 -40 -44 0 -44Z'),o.hair||'#ece6da',3);face(33,C.skin2,{beard:1,brow:'#fff',look:o.look});
    line(P('M-4 -21 L-4 -10 M4 -21 L4 -10'),'#c81632',2.6);
    cut(P(`M-29 8 C-34 40 -16 ${o.bl||78} 0 ${(o.bl||78)+14} C16 ${o.bl||78} 34 40 29 8 C18 18 10 14 0 14 C-10 14 -18 18 -29 8Z`),o.hair||'#f5f0e6',4);flat(circ(0,20,6.5,o.talk?1.5+5*Math.abs(Math.sin(TQ*13)):2.5),'#7a1420')})})}
function villager(x,y,s,o){at(x,y,s,(o.rot||0)+jit(x+7),()=>{const w=o.woman;
  if(w){cut(P('M0 -300 C48 -300 52 -250 54 -190 L58 -90 L-58 -90 L-54 -190 C-52 -250 -48 -300 0 -300Z'),o.veil||C.turm,4)}
  const b=w?P('M-32 -205 Q0 -218 32 -205 L30 -140 C48 -90 60 -40 64 0 Q0 12 -64 0 C-60 -40 -48 -90 -30 -140Z'):P('M-40 -206 Q0 -222 40 -206 L46 -78 Q0 -68 -46 -78Z');
  if(!w){cut(P('M-32 -90 L-34 0 L-6 0 L0 -70 L6 0 L34 0 L32 -90Z'),o.pant||'#efe4cb',3)}
  cut(b,o.col,4);if(w){c.save();c.clip(b);line(P('M-70 -22 Q0 -8 70 -22'),C.gold,8);c.restore()}else{cut(P('M-40 -206 L-46 -78 L-16 -72 L-12 -212Z M40 -206 L46 -78 L16 -72 L12 -212Z'),o.vest||'#5b3b26',2)}
  const L=o.armL||[-.25,.1],R=o.armR||[.25,-.1];const hl=limb(-36,-196,L[0],42,L[1],40,16,o.col,C.skin,w&&C.gold),hr=limb(36,-196,R[0],42,R[1],40,16,o.col,C.skin,w&&C.gold);
  if(o.hold)o.hold(hl,hr);
  at(0,-246,1,jit(x*3,.02),()=>{cut(P('M0 -42 C36 -42 38 -8 34 14 L-34 14 C-38 -8 -36 -42 0 -42Z'),o.hair||C.ink,2);face(31,o.skin||C.skin,{mood:o.mood,closed:o.closed,nath:w,bindi:w,stache:!w&&(o.hair||C.ink)});
    if(w)cut(P('M0 -50 C44 -50 46 -4 42 34 C34 14 32 -22 0 -27 C-32 -22 -34 14 -42 34 C-46 -4 -44 -50 0 -50Z'),o.veil||C.turm,3);else{cut(P('M-31 -15 C-34 -44 -18 -52 6 -50 C28 -48 34 -34 31 -15 Q0 -26 -31 -15Z'),o.cap||C.ink,3);line(P('M-31 -16 Q0 -27 31 -16'),o.band||C.rose,5)}})})}

// ---------- side-view walkers ----------
function umbrella(x,y,s,col,col2,rot=0){at(x,y,s,rot,()=>{line(P('M0 0 L0 -120'),'#8a5a24',5,2);const p=P('M-62 -112 C-56 -164 -20 -178 0 -180 C20 -178 56 -164 62 -112 Q46 -122 31 -112 Q16 -122 0 -112 Q-16 -122 -31 -112 Q-46 -122 -62 -112Z');cut(p,col,5);c.save();c.clip(p);flat(P('M-31 -112 C-26 -150 -10 -172 0 -180 C10 -172 26 -150 31 -112Z'),col2);line(P('M-64 -122 Q0 -138 64 -122'),C.gold,5);c.restore();for(let i=-4;i<=4;i++){line(P(`M${i*14} -112 l${2*Math.sin(TQ*6+i)} 12`),C.gold,3)}cut(circ(0,-184,6),C.gold,2)})}
function walker(x,y,s,ph,o){at(x,y,s,0,()=>{const w=o.woman,st=Math.sin(ph),bob=Math.abs(Math.cos(ph))*4;
  at(0,-bob,1,.03+st*.02,()=>{
    const leg=(a,col)=>{const kx=Math.sin(a)*32,ky=-58+Math.cos(a)*32;const fa=a-.35*Math.max(0,-Math.cos(ph+(a>0?0:Math.PI)));const fx=kx+Math.sin(fa)*30,fy=ky+Math.cos(fa)*30+bob;const p=new Path2D();p.moveTo(0,-62);p.lineTo(kx,ky);p.lineTo(fx,fy);line(p,col,w?9:14,2);cut(rect(fx-6,fy-4,20,8,4),C.ink,1,0)};
    leg(-st*.55,o.pant2||'#d3c4a4');leg(st*.55,o.pant||'#efe4cb');
    cut(w?P('M-19 -132 L17 -132 C24 -90 38 -40 36 -20 Q0 -10 -38 -20 C-36 -60 -24 -100 -19 -132Z'):P('M-22 -134 Q0 -144 20 -134 L24 -50 Q0 -42 -26 -50Z'),o.col,4);
    if(w)line(P('M-37 -30 Q0 -20 36 -30'),C.gold,5);else line(P('M-24 -84 L22 -84'),o.band||C.rose,8);
    if(o.pack){cut(rect(-44,-130,26,46,8),o.pack,3)}
    const a=o.carry?2.2:.5+st*.35;const h=limb(2,-124,a,28,o.carry?2.7:a+.9,28,12,o.col,C.skin);
    if(o.item)o.item(h,ph);
    at(4,-164,1,st*.03,()=>{ // profile head
      cut(P('M-20 -4 C-22 -26 14 -30 18 -10 L26 2 L18 6 L18 12 C16 22 -2 24 -10 18 C-18 14 -20 6 -20 -4Z'),o.skin||C.skin,3);flat(circ(9,-4,3),C.ink);line(P('M4 -11 L14 -12'),C.ink,2.4);line(P('M10 11 Q14 13 18 10'),'#8a1f2a',2.4);
      if(w){cut(P('M6 -26 C-24 -34 -34 -8 -30 34 L-12 32 C-16 10 -12 -14 12 -19Z'),o.veil||C.turm,3)}else{cut(P('M-22 -8 C-26 -34 8 -40 20 -18 Q0 -22 -22 -8Z'),o.cap||C.ink,2);line(P('M-22 -9 Q0 -23 20 -18'),o.band||C.rose,4)}})})})}
function doli(x,y,s,ph,o={}){at(x,y,s,0,()=>{const b=Math.sin(ph*2)*4;
  walker(-138,0,1,ph,{col:'#2e7f6d',carry:1,band:C.turm});walker(138,0,1,ph+1.7,{col:'#b9472a',carry:1,cap:'#f0e2c4',band:C.teal});
  at(0,-b,1,Math.sin(ph)*.02,()=>{line(P('M-190 -150 Q0 -138 190 -150'),'#7a4a20',11,4);
    cut(rect(-62,-138,124,94,8),'#c42048',6);cut(rect(-46,-126,92,74,[36,36,4,4]),'#4a0f22',1);
    c.save();c.clip(rect(-46,-126,92,74,[36,36,4,4]));nanda(0,150,.86,{armL:[-.2,1.2],armR:[.2,-1.2],closed:o.closed});c.restore();
    line(rect(-46,-126,92,74,[36,36,4,4]),C.gold,4);
    cut(P('M-82 -134 C-64 -164 -30 -176 0 -206 C30 -176 64 -164 82 -134 Q62 -146 41 -134 Q20 -146 0 -134 Q-20 -146 -41 -134 Q-62 -146 -82 -134Z'),C.gold,5);cut(circ(0,-210,8),'#c42048',2);
    for(let i=0;i<=10;i++)cut(circ(-60+i*12,-46+6*Math.abs(Math.sin(i*1.05)),6),i%2?C.mari:C.turm,1.5,0)})})}

// ---------- animals ----------
function khadu(x,y,s,o={}){at(x,y,s,jit(31),()=>{const wool=o.col||'#fbf3df',leg=o.leg||'#4b382c',st=o.ph!==undefined?Math.sin(o.ph):0;
  [[-58,1],[-30,-1],[34,-1],[60,1]].forEach(([a,q],i)=>{line(P(`M${a} -50 L${a+st*q*13} 0`),i%3?'#6a5140':leg,13,3)});
  const p=new Path2D();for(let i=0;i<18;i++){const a=i/18*TAU,X=Math.cos(a)*76,Y=-88+Math.sin(a)*42;p.moveTo(X+20,Y);p.arc(X,Y,20,0,TAU)}p.moveTo(76,-88);p.ellipse(0,-88,80,46,0,0,TAU);cut(p,wool,6,0);
  for(let i=0;i<13;i++){const X=-66+hs(i)*130,Y=-118+hs(i+40)*62,q=new Path2D();q.arc(X,Y,9,.2,Math.PI*1.2);line(q,'rgba(120,85,50,.35)',3)}
  if(o.cloth){cut(P('M-44 -136 Q0 -150 44 -136 L50 -74 Q0 -60 -50 -74Z'),'#c42048',4);line(P('M-49 -82 Q0 -68 49 -82'),C.gold,6);flower(0,-106,15,C.mari);cut(P('M-32 -138 C-40 -172 -10 -176 0 -166 C10 -176 40 -172 32 -138Z'),C.turm,4);line(P('M-30 -146 Q0 -154 30 -146'),'#c42048',4)}
  at(94,-124,1,(o.nod||0)+jit(33,.015),()=>{
    const horn=(d,w)=>{line(P(d),'#5a3a1e',w+5,4);line(P(d),'#d9a04a',w);c.save();c.setLineDash([3,7]);c.lineCap='butt';c.strokeStyle='rgba(80,40,10,.55)';c.lineWidth=w;c.stroke(P(d));c.restore()};
    if(o.four){horn('M-8 -30 C-16 -66 -34 -84 -58 -92',10);horn('M14 -32 C20 -68 34 -88 58 -98',10)}
    cut(P('M-26 -30 C-10 -46 20 -44 32 -24 C42 -4 46 14 40 28 C30 40 14 36 4 24 C-14 14 -30 -4 -26 -30Z'),leg,4);
    cut(P('M-16 -16 C-38 -16 -46 -4 -44 8 C-32 8 -20 2 -12 -8Z'),leg,2);
    if(o.closed)line(P('M6 -12 Q12 -7 18 -12'),'#fff3d8',3);else{flat(circ(12,-12,6.5),'#fff');flat(circ(14,-12,3.6),C.ink)}flat(circ(37,17,2.6),'#1b0f09');
    if(o.horn!==0){horn('M-16 -28 C-50 -44 -72 -10 -52 14 C-40 28 -22 18 -28 4',11);if(o.four)horn('M26 -26 C56 -40 74 -14 62 10 C54 24 40 16 44 4',10)}
    if(o.bell){line(P('M-20 26 Q0 44 18 34'),'#c42048',6);cut(P('M-10 38 C-10 24 10 24 10 38 L14 52 L-14 52Z'),C.gold,3)}})})}
function crow(x,y,s,f){at(x,y,s,0,()=>{cut(P(`M0 0 Q-24 ${-30*f} -58 ${-14*f} Q-28 ${-4*f} 0 10 Q28 ${-4*f} 58 ${-14*f} Q24 ${-30*f} 0 0Z`),C.ink,4,0)})}

// ---------- instruments ----------
function dhol(x,y,s,rot=0){at(x,y,s,rot,()=>{cut(rect(-50,-32,100,64,20),'#b5762c',5);c.save();c.clip(rect(-50,-32,100,64,20));for(let i=-4;i<5;i++)line(P(`M${i*22} -34 L${i*22+11} 34 L${i*22+22} -34`),C.cream,3);flat(rect(-10,-34,20,70),'#c42048');c.restore();[-1,1].forEach(q=>{cut(circ(q*50,0,13,35),C.cream,3);line(circ(q*50,0,13,35),'#7a3a16',4)})})}
function damau(x,y,s){at(x,y,s,0,()=>{cut(P('M-40 -14 C-38 26 -16 40 0 40 C16 40 38 26 40 -14Z'),'#c98a35',5);for(let i=-3;i<4;i++)line(P(`M${i*12} -12 L${i*7} 34`),'#7a3a16',2.5);cut(circ(0,-15,41,12),C.cream,3);line(circ(0,-15,41,12),'#7a3a16',4)})}
function flag(x,y,s,col,ph=0){at(x,y,s,0,()=>{line(P('M0 0 L0 -190'),'#8a5a24',5,2);const w=Math.sin(TQ*7+ph)*8;cut(P(`M0 -190 Q35 ${-192+w} 84 ${-164-w} Q36 ${-150+w} 0 -136Z`),col,4);line(P(`M0 -186 Q35 ${-188+w} 80 ${-164-w}`),C.gold,3)})}
