// Scene timeline. All cues are voice-over times in seconds.
const T=60.5;
const wv=(t,a,b,i=.45,o=.25)=>cl((t-a)/i)*cl((b-t)/o);
// paper sticker word: drops on to the page and lands
function word(txt,x,y,size,col,t,a,b=1e3,o={}){if(t<a||t>b+.22)return;
  const u=cl((t-a)/.3),z=lerp(1.7,1,eo(u)),land=1-eo(u),ex=cl((t-b)/.22);c.save();c.globalAlpha=cl(u*3)*(1-ex);
  c.translate(x,y-ex*30);c.rotate((o.rot||0)+land*.12+jit(x+size,.008));c.scale(z,z*(1-ex*.7));
  c.font=`${o.font||'800'} ${size}px ${o.fam||'Baloo'}`;c.textAlign='center';c.textBaseline='alphabetic';const w=c.measureText(txt).width,mx=o.max||560;if(w>mx)c.scale(mx/w,mx/w);
  c.lineJoin='round';c.save();shade(5+land*26);c.strokeStyle=o.edge||C.cream;c.lineWidth=size*.2+8;c.strokeText(txt,0,0);c.restore();c.fillStyle=col;c.fillText(txt,0,0);c.restore()}
// pop-up-book entrance: unfolds from its base line
const pop=(t,a,x,y,f,d=.55)=>{if(t<a)return;const v=bk((t-a)/d);at(x,y,[lerp(.85,1,cl(v)),Math.max(.01,v)],0,()=>{c.translate(-x,-y);f()})};
function cam(z,x,y,f){c.save();c.translate(360,560);c.scale(z,z);c.translate(-360-x,-560-y);f();c.restore()}
const PET=[...Array(70)].map((_,i)=>[hs(i)*720,hs(i+99),hs(i+7),hs(i+55)]);
function petals(t,a,n,cols,sp=1){PET.slice(0,n).forEach(([x,d,s,r],i)=>{const tt=t-a-d*1.6;if(tt<0)return;const y=60+tt*(110+s*110)*sp;if(y>1040)return;const X=x+Math.sin(tt*2+r*6)*34;
  at(X,y,[Math.cos(tt*4+r*6)*.9+.1,1],tt*2+r*6,()=>cut(P('M0 -11 C9 -8 9 6 0 11 C-9 6 -9 -8 0 -11Z'),cols[i%cols.length],4,0))})}
function wheel(x,y,r,t,a,step){ // 12-year wheel: petals land one by one
  const n=cl((t-a)/step,0,12);cut(circ(x,y,r*.98),C.cream,9);for(let i=0;i<12;i++){const an=i/12*TAU-Math.PI/2,v=bk(cl(n-i,0,1));
    const X=x+Math.cos(an)*r*.77,Y=y+Math.sin(an)*r*.77;c.save();c.globalAlpha=.25;line(circ(X,Y,r*.15),C.terra,2.5);c.restore();if(v>0)flower(X,Y,r*.19*v,[C.mari,C.rose,C.teal][i%3],i+t*.25,8)}
  cut(circ(x,y,r*.54),C.rose,6)}
function dotted(d,col,w,frac,len){c.save();c.beginPath();c.setLineDash([w*1.1,w*2]);c.lineCap='round';c.strokeStyle=col;c.lineWidth=w;const L=len*frac;const p=P(d);
  // reveal through a growing dash list
  const a=[];let s=0;while(s<L){a.push(.1,w*2.2);s+=.1+w*2.2}if(a.length){a.push(0,9999);c.setLineDash(a);c.stroke(p)}c.restore()}
const cols=['#2e7f6d','#b9472a','#7a4a8c','#d98c1f','#3d6fa3','#a82c55','#5d7f2e'];

const SC=[];
// ---------------- A: hook ----------------
SC.push([0,8.45,t=>{rays(360,640,22,t*.03,'#f6bf3c','#f2aa27');
  cam(1+.05*cl(t/8),0,0,()=>{
    const k=eio((t-4.75)/.7);
    if(t>4.7){ // the climb
      at(0,lerp(700,0,k),1,0,()=>{peak(360,960,430,760,'#e0704a');peak(110,980,250,430,'#c4522d');peak(640,980,240,470,'#b2452a');
        const pts=[[90,925],[560,850],[210,735],[500,640],[290,545],[400,440]];
        for(let i=0;i<5;i++){const [a,b]=pts[i],[d,e]=pts[i+1];line(P(`M${a} ${b} L${d} ${e}`),'#7e2b18',30,5);line(P(`M${a} ${b} L${d} ${e}`),'#f8dca4',20)}
        // walkers zig-zagging upward
        for(let i=0;i<13;i++){const u=(TQ-4.7)*.17+1.9-i*.3;if(u<0||u>4.9)continue;const s=Math.floor(u),f=u-s,[a,b]=pts[s],[d,e]=pts[s+1],X=lerp(a,d,f),Y=lerp(b,e,f),dir=d>a?1:-1,z=lerp(.5,.24,u/5);
          at(X,Y,[dir,1],0,()=>walker(0,2,z,TQ*8+i*2,{woman:i%3===1,col:cols[i%7],veil:i%2?C.turm:'#e9748f',pack:i%3?0:'#6d4a2a',item:i%4===2?h=>umbrella(h[0],h[1],1,cols[(i+3)%7],C.cream):h=>line(P(`M${h[0]+2} ${h[1]-22} L${h[0]+10} ${h[1]+62}`),'#7a4a20',5)}))}
        cloud(120+t*6,430,.8);cloud(600-t*7,330,.7)});
      hill(955,24,1.2,'#8f3a20',10);deodar(110,985,.8);deodar(620,990,.9)}
    if(k<1){at(0,-760*k,1,0,()=>{peak(180,960,260,400,'#3b9a8a');peak(530,960,290,480,'#2b8577');hill(900,60,.4,C.leaf);terraces(890,.4,'#8cc46c');
      pop(t,2.15,360,900,()=>{house(360,905,1.15,{garland:1,lit:1});deodar(150,930,1);deodar(585,935,1.1)});
      if(t>2.3)at(360,430,bk((t-2.3)/.5),0,()=>{wheel(0,0,205,t,2.55,.095)});})
      if(k<.5){word('12',360,455,150,C.turm,t,2.58,4.75,{edge:'#8c1f40',rot:-.03});word('साल बाद',360,515,48,C.cream,t,2.95,4.75,{edge:'#8c1f40'})}}
  });
  word('कठिन पैदल यात्रा',360,240,78,C.rose,t,5.36,8.3,{rot:-.02,max:455});word('क्यों?',475,345,118,C.teal,t,6.56,8.3,{rot:.07})}]);
// ---------------- B: wedding ----------------
SC.push([8.45,13.8,t=>{c.fillStyle='#ee8fa3';c.fillRect(-50,-50,820,1400);buti('#d9607d',.55);
  cam(1.0+.06*cl((t-8.4)/5),0,cl((t-11)/2)*14,()=>{
    pop(t,8.6,360,960,()=>{peak(140,970,270,560,'#8fc7bd');peak(590,970,280,600,'#7bb8b0');peak(360,970,330,720,'#a9d9cd')},.7);
    hill(930,34,2,'#5fa35a');terraces(925,2,'#a5cf7c');
    pop(t,11.6,360,950,()=>{[[-250,1],[250,-1]].forEach(([q])=>{line(P(`M${360+q} 950 L${360+q} 430`),'#c42048',17,6);for(let i=0;i<9;i++)flower(360+q,460+i*58,14,i%2?C.mari:C.turm,i)});
      cut(P('M86 440 C140 350 260 336 360 300 C460 336 580 350 634 440 Q590 418 543 440 Q497 418 451 440 Q405 418 360 440 Q314 418 268 440 Q222 418 177 440 Q131 418 86 440Z'),C.turm,9);cut(P('M86 440 C140 350 260 336 360 300 C460 336 580 350 634 440 L612 430 C560 372 450 352 360 326 C270 352 160 372 108 430Z'),'#c42048',2);
      for(let i=0;i<=22;i++)flower(98+i*23.8,452+16*Math.abs(Math.sin(i*.785)),9,i%2?C.mari:C.white,i,6)});
    const j=eio((t-11.9)/.7);
    pop(t,10.75,250,950,()=>nanda(lerp(360,248,j),950,1.32,{armL:[-.3,.35],armR:[lerp(.35,.9,j),lerp(-.5,1.9,j)],closed:t>13.0,look:j,hold:(l,r)=>{if(t>12.7){const p=new Path2D();p.ellipse(r[0]+8,r[1]+6,26,34,0,0,TAU);for(let i=0;i<12;i++){const a=i/12*TAU;flower(r[0]+8+Math.cos(a)*26,r[1]+4+Math.sin(a)*34,8,i%2?C.mari:C.rose,a,6)}}}}));
    if(t>12.2){const s=eo((t-12.2)/.6);shiva(lerp(860,468,s),950,1.36,{closed:t>13.25})}
    if(t>12.75)at(360,960,bk((t-12.75)/.4),0,()=>{cut(rect(-52,-30,104,34,4),'#a4482a',5);for(let i=0;i<5;i++){const h=(54+hs(Math.floor(TQ*12)+i*9)*34)*(1-.2*Math.abs(i-2));cut(P(`M${-36+i*15} -28 Q${-32+i*15} ${-28-h*.6} ${-24+i*13} ${-28-h} Q${-6+i*13} ${-28-h*.4} ${-8+i*15} -28Z`),[C.terra,C.mari,C.turm][i%3],2)}})});
  petals(t,12.3,46,[C.mari,C.white,C.rose]);
  word('हिमालय की पुत्री',360,240,70,C.teal,t,10.14,11.75,{rot:-.025});word('विवाह',360,245,112,C.rose,t,11.78,13.7,{rot:.02})}]);
// ---------------- C: twelve years of waiting ----------------
SC.push([13.8,20.15,t=>{c.fillStyle=C.plum;c.fillRect(-50,-50,820,1400);
  for(let i=0;i<60;i++){const x=hs(i)*720,y=90+hs(i+200)*560,r=2+hs(i+30)*3.4*(.7+.3*Math.sin(TQ*3+i));flat(circ(x,y,r),i%4?'#c9b7e6':C.turm)}
  const z=1+.1*eio((t-16.8)/3);cam(z,-70*eio((t-16.8)/3),60*eio((t-16.8)/3),()=>{
    const m=(t-14)*.5;const mx=360+Math.cos(-2.6+m)*330,my=520+Math.sin(-2.6+m)*330;cut(circ(mx,my,44),'#fff3cf',8);cut(circ(mx+17,my-6,37),C.plum,0,0);
    peak(560,980,300,430,'#6f5b94',null);peak(215,980,330,640,'#a99acb');peak(20,980,190,380,'#8474ad');
    cut(P('M-60 860 C60 800 150 806 250 822 C340 830 400 880 440 980 L-60 1100Z'),C.white,8);
    // home, far away, light in the window
    hill(985,30,3.2,'#3c2e57',8);pop(t,14.4,585,940,()=>{house(585,945,.62,{lit:t<18.1});});
    // path from home that never reaches her
    const f=eio((t-16.9)/.9);dotted('M530 925 C470 880 440 900 400 860 C370 830 330 850 290 850',C.turm,7,Math.min(f,.62)/.62*.55,330);
    if(t>17.8){const v=bk((t-17.8)/.35);at(408,868,v,.1,()=>{line(P('M-20 -20 L20 20 M20 -20 L-20 20'),C.rose,13,5)})}
    nanda(190,872,1.22,{sit:1,armL:[-.25,1.1],armR:[.25,-1.1],mood:'sad',look:1,lookY:t>17?.4:0,tilt:.07,tear:t>17.7});
    bareTree(395,985,.8);
  });
  // tear-off year pad
  const n=cl(Math.floor((t-14.3)/.19)+1,1,12);if(t>14.1){const v=bk((t-14.1)/.4);at(500,430,v*.9,.04,()=>{for(let i=3;i>0;i--)cut(rect(-92+i*3,-96+i*4,184,206,6),'#e6d6b6',3);cut(rect(-92,-96,184,206,6),C.cream,5);cut(rect(-92,-100,184,46,6),C.rose,3);[-50,0,50].forEach(q=>flat(circ(q,-78,7),'#7c1737'));
      c.textAlign='center';c.fillStyle=C.cream;c.fillStyle=C.ink;c.font='800 120px Baloo';c.fillText(n,0,66);c.font='600 28px Baloo6';c.fillStyle=C.terra;c.fillText('वर्ष',0,98)});
    for(let i=1;i<12;i++){const q=(t-14.3-i*.19)/.9;if(q>0&&q<1)at(500-q*(40+hs(i)*330),430-q*(520+hs(i+5)*160),.9-.3*q,-q*(1.2+hs(i)*2),()=>{cut(rect(-92,-96,184,206,6),C.cream,8);c.textAlign='center';c.fillStyle=C.ink;c.font='800 120px Baloo';c.fillText(i,0,66)})}}
  word('मायके नहीं बुलाया गया',360,238,62,C.rose,t,17.34,20.1,{rot:-.015,max:470})}]);
// ---------------- D: wrath and drought ----------------
SC.push([20.15,26.5,t=>{const k=eio((t-22.15)/.55),fl=[20.85,21.42,21.95].some(a=>t>=a&&t<a+.13);
  c.fillStyle=fl?'#ffd98a':'#8f2418';c.fillRect(-50,-50,820,1400);
  const sh=t<22.2?Math.sin(t*70)*5*cl(1-(t-21.4)/.7)*(t>21.37?1:0):0;
  cam(1+.05*cl((t-20)/6),sh,0,()=>{
    // towering paper silhouette: only the eyes of the goddess
    if(k<1)at(0,-900*k,1,0,()=>{for(let i=0;i<5;i++)cut(circ(360,430,420-i*52,470-i*56),['#7a1c14','#94271a','#ad3420','#c64728','#dd6330'][i],8,0);
      const op=eo((t-20.75)/.25);[-1,1].forEach(q=>at(360+q*118,440,[q,1],-.14,()=>{const p=P(`M-86 14 Q0 ${-78*op} 92 -18 Q20 ${62*op} -86 14Z`);cut(p,C.white,5,0);c.save();c.clip(p);flat(circ(0,-6,36),C.ink);flat(circ(0,-6,15),'#e0412a');c.restore();line(P(`M-94 16 Q0 ${-86*op-4} 104 -26`),C.ink,15);line(P('M-88 -62 Q0 -128 112 -62'),C.ink,17,3)}));
      cut(circ(360,330,22),'#e3203c',4);line(P('M360 208 L360 292'),C.gold,8,3);for(let i=-4;i<=4;i++)cut(circ(360+i*52,196+i*i*5,11),C.gold,3);
      [[90,1],[620,-1]].forEach(([x,q],i)=>{if(fl||(t>21.3&&t<21.75))cut(P(`M${x} 90 l${q*46} 150 l${-q*34} -8 l${q*52} 170 l${-q*110} -190 l${q*40} 6 l${-q*24} -128Z`),C.turm,7)})});
    if(t>22.1)at(0,lerp(900,0,k),1,0,()=>{sun(520,330,78,'#f0941c',t*.15,'#ffd45e');peak(120,900,260,370,'#a8462a','#e9c39a');peak(560,900,320,330,'#96391f','#e9c39a');
      hill(860,24,1,'#c98548');
      c.save();c.strokeStyle='#6d2f14';c.lineCap='round';for(let i=0;i<20;i++){const g=cl((t-22.7-i*.06)/.5);if(g<=0)continue;let x=40+hs(i)*640,y=880+hs(i+5)*110;c.lineWidth=5-hs(i)*2;c.beginPath();c.moveTo(x,y);for(let s=0;s<4*g;s++){x+=(hs(i*9+s)-.5)*90;y+=(hs(i*5+s+70)-.3)*26;c.lineTo(x,y)}c.stroke()}c.restore();
      pop(t,22.35,150,900,()=>bareTree(150,905,1.75),.6);pop(t,22.55,640,880,()=>bareTree(640,885,1.2,-1),.6);
      for(let i=0;i<3;i++){const X=((t-22)*70+i*260)%900-90;crow(X,470+i*52+Math.sin(t*2+i)*14,.62,Math.sin(TQ*9+i*2))}
      pop(t,23.95,330,950,()=>khadu(300,960,1.0,{col:'#e8cfa2',leg:'#7a5230',nod:.42,closed:1}));
      pop(t,24.25,520,960,()=>khadu(520,975,.62,{col:'#d9b98a',leg:'#6a4426',nod:.5,closed:1,horn:0}));
      // dust
      for(let i=0;i<24;i++){const X=((hs(i)*800+t*(90+hs(i+3)*120))%820)-50;c.globalAlpha=.5;flat(circ(X,700+hs(i+60)*280,2+hs(i)*4),'#f3c98f');c.globalAlpha=1}})});
  word('मां का प्रकोप',360,745,92,'#c4201e',t,21.1,22.2,{rot:-.03});word('अकाल',268,275,108,'#b0301a',t,23.06,26.4,{rot:-.05});word('संकट',405,392,82,C.ink,t,24.91,26.4,{rot:.04})}]);
// ---------------- E: the sages' counsel ----------------
SC.push([26.5,31.45,t=>{c.fillStyle='#8ccbb8';c.fillRect(-50,-50,820,1400);for(let j=0;j<9;j++)for(let i=0;i<8;i++){const x=i*110+(j%2)*55,y=90+j*62;c.globalAlpha=.4;[46,32,18].forEach((r,k)=>{const p=new Path2D();p.arc(x,y,r,Math.PI,TAU);line(p,k%2?'#6fb5a2':'#b9e3d5',7)});c.globalAlpha=1}
  cam(1+.05*cl((t-26.5)/5),0,0,()=>{cloud(110+(t-26)*9,330,.8);cloud(640-(t-26)*8,560,.7);
    // Himalayraj: the king is the mountain itself
    pop(t,26.75,470,960,()=>{peak(690,980,220,440,'#5b8fa0');peak(250,980,240,400,'#6ba0ad');peak(470,980,340,690,'#7fb4bd');
      at(470,560,1,jit(77,.006),()=>{cut(P('M-84 -46 C-128 60 -118 176 -62 230 L-40 214 L-20 262 L0 232 L20 262 L40 214 L62 230 C118 176 128 60 84 -46 C50 -10 -50 -10 -84 -46Z'),C.white,7);
        at(0,-16,2.35,0,()=>face(34,'#a9cdd0',{beard:1,brow:'#fff',look:-.8,lookY:.5}));cut(P('M-58 26 C-40 6 -14 10 0 22 C14 10 40 6 58 26 C40 46 14 42 0 34 C-14 42 -40 46 -58 26Z'),C.white,4);
        cut(P('M-88 -70 L-104 -160 L-56 -116 L-34 -188 L0 -124 L34 -188 L56 -116 L104 -160 L88 -70 Q0 -98 -88 -70Z'),C.gold,6);flat(circ(0,-104,12),C.rose);[-46,46].forEach(q=>flat(circ(q,-94,8),C.teal))})},.7);
    hill(955,26,2.6,'#3f8f6a');terraces(950,2.6,'#86c48e');
    const tk=t<28.9||(t>29.4&&t<31.05);
    [[122,965,.98,'#e67a1e',.4],[325,985,.95,'#c9541c',.7],[222,995,1.18,'#f0941c',.1]].forEach(([x,y,s,col,d],i)=>pop(t,26.75+d,x,y,()=>rishi(x,y,s,{col,staff:i===0,look:.8,tilt:.04,talk:tk&&i===2,armR:i===2?[1.0+.12*Math.sin(TQ*6)*(tk?1:0),1.9]:[.25,-1],armL:[-.25,1]})));
    // speech bubble
    if(t>29.25){const v=bk((t-29.25)/.4);at(290,560,v*.97,-.02,()=>{const p=P('M-190 -250 H200 Q226 -250 226 -224 V-92 Q226 -66 200 -66 H20 L-22 -6 L-34 -66 H-190 Q-216 -66 -216 -92 V-224 Q-216 -250 -190 -250Z');cut(p,C.cream,9);line(P('M-196 -232 H206 M-196 -84 H206'),'#e6a9b6',4)})}
  });
  word('सलाह',240,250,92,C.terra,t,28.32,29.2,{rot:-.05});
  word('अपनी ध्याणी को',292,390,52,C.teal,t,29.42,31.5,{max:380});word('न्योता दो!',292,468,78,C.rose,t,30.45,31.5,{max:390})}]);
// ---------------- F: welcome home, then farewell ----------------
SC.push([31.45,39.6,t=>{const k=eio((t-35.75)/.8);
  // backdrop slides sideways from home to Kailash like one long painted scroll
  c.fillStyle=`rgb(${lerp(252,246,k)|0},${lerp(224,178,k)|0},${lerp(150,150,k)|0})`;c.fillRect(-50,-50,820,1400);
  for(let i=0;i<9;i++){const p=new Path2D();for(let x=-20;x<=740;x+=20){const y=130+i*62+18*Math.abs(Math.sin((x+k*300)*.014+i*.9));x===-20?p.moveTo(x,y):p.lineTo(x,y)}c.globalAlpha=.5;line(p,i%2?'#f0a94e':'#f3c06a',6);c.globalAlpha=1}
  cam(1.02,k*30,0,()=>{
    at(-1000*k,0,1,0,()=>{peak(130,960,240,430,'#7cc0a4');peak(600,960,260,380,'#66ad93');hill(905,36,.8,C.leaf);terraces(895,.8,'#97cd74');
      pop(t,31.6,510,930,()=>house(520,930,1.62,{garland:1,lit:1}),.6);deodar(60,950,1);
      // toran + family with thali
      pop(t,33.3,560,960,()=>{villager(604,975,.92,{woman:1,col:'#7a4a8c',veil:'#f7bb9b',hair:'#d9d2c8',mood:'smile',armL:[-.6,-1.5],armR:[.1,-2.2],hold:(l,r)=>{cut(circ(l[0]-14,l[1]-4,30,9),C.gold,4);cut(P(`M${l[0]-20} ${l[1]-10} q6 -22 12 0Z`),C.mari,1)}});villager(478,990,.88,{col:'#2e7f6d',cap:'#f0e2c4',hair:'#e8e2d6',armL:[-1.4,-2.6+.2*Math.sin(TQ*9)],armR:[1.4,2.6]})});
      if(t>33.15)doli(lerp(-260,212,eo((t-33.15)/1.6)),978,.98,TQ*9*(t<34.9?1:.2),{});
    });
    at(1000*(1-k),0,1,0,()=>{peak(420,960,330,730,'#b7a3d6');peak(130,960,250,400,'#9d86c4');peak(655,960,230,470,'#8c74b5');
      // Om-less, quiet Kailash with crescent
      const mv=bk((t-37.3)/.5);if(t>37.3)at(585,300,mv,0,()=>{cut(P('M-10 -52 C46 -48 60 24 12 52 C74 48 86 -52 -10 -52Z'),C.white,6)});
      hill(925,40,2.2,'#5d9a72');terraces(915,2.2,'#a7d08a');
      dotted('M60 960 C220 900 330 930 430 850 C500 790 440 730 430 660 C424 600 420 520 420 420',C.white,9,cl((t-36.8)/2),860);
      if(t>35.7)doli(lerp(30,470,cl((t-35.9)/3.6)),lerp(945,880,cl((t-35.9)/3.6)),lerp(.92,.62,cl((t-35.9)/3.6)),TQ*8,{closed:1});
      hill(1010,30,4,'#356b4f',9);
      villager(140,1000,.95,{woman:1,col:'#7a4a8c',veil:'#f7bb9b',hair:'#d9d2c8',mood:'sad',closed:t>38.2,armL:[-.2,.9],armR:[1.7,2.7+.35*Math.sin(TQ*7)]});
      villager(258,1015,.84,{col:'#2e7f6d',cap:'#f0e2c4',hair:'#e8e2d6',mood:'sad',armL:[-.2,.2],armR:[1.6,2.7+.3*Math.sin(TQ*7+1)]})})});
  if(t<36.2)petals(t,33.1,44,[C.mari,C.rose,C.turm],1.2);
  word('परंपरा',360,250,120,C.rose,t,32.01,33.3,{rot:-.03});word('मायके बुलाना',360,245,86,C.teal,t,34.37,35.7,{rot:.02});
  word('कैलाश',300,250,96,'#6a4aa0',t,37.36,39.5,{rot:-.03});word('विदाई',300,345,74,C.rose,t,38.26,39.5,{rot:.03})}]);
// ---------------- G: the four-horned ram leads ----------------
SC.push([39.6,46.0,t=>{const sn=eio((t-42.95)/.7),sc=(t-39.6)*95;c.fillStyle='#bfe0ea';c.fillRect(-50,-50,820,1400);
  c.globalAlpha=1-sn;c.fillStyle='#d8e9a8';c.fillRect(-50,-50,820,1400);c.globalAlpha=1;
  for(let i=0;i<7;i++){c.globalAlpha=.35;line(P(`M-20 ${150+i*70} Q180 ${110+i*70} 360 ${150+i*70} T740 ${150+i*70}`),'#fff',10);c.globalAlpha=1}
  const par=(d,f,step=520)=>{const off=(sc*d)%step;for(let i=-1;i<3;i++)f(i*step-off,Math.floor(sc*d/step)+i)};
  cam(1.02+.05*sn,0,0,()=>{
    par(.12,(x,i)=>{peak(x+150,930,280,560,'#9ac4d4');peak(x+420,930,250,430,'#83b3c8')});
    par(.3,(x,i)=>{cloud(x+200,360+hs(i)*160,.8);peak(x+260,960,220,330,sn>.5?'#6c9fb8':'#6aa88a',sn>.5?C.white:null)});
    par(.6,(x,i)=>{deodar(x+90,930,1.2,sn>.5?'#2f5d63':C.dleaf);deodar(x+330,925,.95,sn>.5?'#3a6e72':'#2f7048')},460);
    const g=x=>905+(sn*30)*Math.sin((x+sc)*.012)+10*Math.sin((x+sc)*.02);
    const gp=new Path2D();gp.moveTo(-60,1300);for(let x=-60;x<=780;x+=14)gp.lineTo(x,g(x));gp.lineTo(780,1300);gp.closePath();cut(gp,sn>.5?'#f4f8f6':'#c98a4b',9);
    for(let i=0;i<14;i++){const x=((hs(i)*840-sc)%840+840)%840-60;cut(P(`M${x-20} ${g(x)+50+i*5} l10 -18 l20 -3 l12 20Z`),sn>.5?'#a9c4cc':'#9a6232',3)}
    // procession behind the ram
    const n=eo((t-41.7)/1.2);for(let i=6;i>=0;i--){const x=lerp(-160-i*30,[292,205,92,-60,-60,-60,-60][i],n);if(x<-120)continue;
      if(i===2){doli(x+8,g(x)+6,.62,TQ*8,{});continue}
      walker(x,g(x)+20+(i%2)*10,1.02,TQ*8+i*1.9,{woman:i%3===1,col:cols[(i*2+1)%7],veil:i%2?C.turm:'#e9748f',pack:i%3===0&&'#6d4a2a',carry:i%2===0,item:i%2===0?h=>umbrella(h[0],h[1]+20,1.05,cols[(i+2)%7],[C.turm,C.cream][i%4?1:0],Math.sin(TQ*8+i)*.05):h=>line(P(`M${h[0]+2} ${h[1]-26} L${h[0]+10} ${h[1]+60}`),'#7a4a20',5)})}
    const kx=lerp(-220,lerp(318,440,n),eo((t-39.7)/.9)),kz=lerp(1.72,1.08,eio((t-41.5)/1));khadu(kx,g(kx)+30+Math.abs(Math.sin(TQ*8))*-5,kz,{four:1,cloth:1,bell:1,ph:TQ*8,nod:.05*Math.sin(TQ*8)});
    if(sn>0)for(let i=0;i<90;i++){const x=((hs(i)*800-t*(150+hs(i+4)*160))%800+800)%800-40,y=(hs(i+9)*1000+t*(120+hs(i)*130))%1000+40;c.globalAlpha=sn;cut(circ(x,y,2.5+hs(i+2)*5),'#fff',2,0);c.globalAlpha=1}
  });
  word('चौसिंगा खाडू',360,250,96,C.terra,t,39.9,42.25,{rot:-.03});word('हजारों श्रद्धालु',360,245,82,C.rose,t,42.36,43.15,{rot:.02});word('दुर्गम रास्ते',360,245,92,'#1f5f86',t,43.3,45.9,{rot:-.02})}]);
// ---------------- H: 2027 ----------------
SC.push([46.0,49.4,t=>{const b=Math.pow(1-((t*2.2)%1),3);rays(360,760,20,t*.12,'#0f7a74','#1a918a');
  cam(1+.018*b*(t>47.5?1:0),0,0,()=>{
    if(t>47.55)for(let i=0;i<4;i++){const q=((t-47.55)*.7+i/4)%1;c.globalAlpha=(1-q)*.8;line(circ(360,640,80+q*520),i%2?C.turm:C.cream,14*(1-q)+3,4);c.globalAlpha=1}
    peak(360,980,330,500,'#3fb0a0');peak(80,980,220,340,'#2f9688');peak(650,980,220,360,'#2f9688');hill(935,20,1,'#0a4f4c');
    '2027'.split('').forEach((d,i)=>{const a=46.19+i*.24;if(t<a)return;const u=cl((t-a)/.32),up=eio((t-47.5)/.5);at(150+i*140,lerp(lerp(-200,560,1-Math.pow(1-u,2)),340,up)+(u>=1?-Math.abs(Math.sin((t-a-.32)*12))*26*Math.exp(-(t-a-.32)*6):0),1-.12*up,[-.07,.05,-.03,.07][i]+jit(i+80,.01),()=>{
      c.font='800 252px Baloo';c.textAlign='center';c.lineJoin='round';c.save();shade(14);c.strokeStyle=C.cream;c.lineWidth=34;c.strokeText(d,0,90);c.restore();c.fillStyle=[C.rose,C.mari,C.leaf,C.terra][i];c.fillText(d,0,90)})});
    // jaikara crowd + dhol-damau
    const cr=[[70,945,.8,0],[180,935,.8,1],[300,940,.8,2],[420,935,.8,3],[540,940,.8,4],[655,945,.8,5]];
    cr.forEach(([x,y,s,i])=>pop(t,47.45+i*.05,x,y,()=>{const up=2.5+.35*Math.sin(TQ*10+i);villager(x,y-b*8,s,{woman:i%2,col:cols[i],veil:[C.turm,'#e9748f','#f7bb9b'][i%3],mood:'shout',armL:[-1.9,-up],armR:[1.9,up],hold:(l,r)=>{if(i%2===0)flag(r[0],r[1]+20,.95,[C.mari,C.rose,C.turm][i/2],i)}})}));
    pop(t,47.7,190,990,()=>villager(190,1010,1.12,{col:'#f0e2c4',vest:'#c42048',cap:'#c42048',band:C.gold,mood:'shout',armL:[-.75,.35+.5*b],armR:[.75,-.35-.5*(1-b)],hold:()=>dhol(0,-112,.95,.03)}));
    pop(t,47.8,535,990,()=>villager(535,1010,1.12,{col:'#f6bf3c',vest:'#14796f',cap:'#f0e2c4',band:C.rose,mood:'shout',armL:[-.55,.5*b],armR:[.55,-.5*(1-b)],hold:(l,r)=>{damau(0,-92,1);[l,r].forEach(h=>line(P(`M${h[0]} ${h[1]} L${h[0]*.4} ${h[1]+24}`),'#7a4a20',5))}}))});
  petals(t,47.5,60,[C.mari,C.turm,C.rose,C.white],1.5);
  word('जयकारा!',360,585,104,C.rose,t,48.6,49.4,{rot:-.03})}]);
// ---------------- I: a daughter's love ----------------
const heart=(x,y,s)=>{const p=new Path2D();p.moveTo(x,y+s*.95);p.bezierCurveTo(x-s*1.5,y-s*.1,x-s*.95,y-s*1.15,x,y-s*.42);p.bezierCurveTo(x+s*.95,y-s*1.15,x+s*1.5,y-s*.1,x,y+s*.95);p.closePath();return p};
SC.push([49.4,55.65,t=>{c.fillStyle='#f9c6b4';c.fillRect(-50,-50,820,1400);buti('#f0a392',.5,104);
  cam(1+.07*eio((t-51.4)/4),0,0,()=>{
    const o=bk((t-51.35)/.8);
    if(t<51.8){const q=eio((t-51.1)/.5);at(0,q*500,1,0,()=>{peak(360,960,330,420,'#e58a7c');peak(90,960,220,300,'#d97767');peak(640,960,220,320,'#d97767');hill(880,26,1,'#b5505a');for(let i=0;i<7;i++)walker(((t-49)*60+i*120)%860-70,884+(i%2)*8,.72,TQ*8+i*2,{woman:i%2,col:cols[i],veil:C.turm,item:i%3===0?h=>umbrella(h[0],h[1]+10,1,cols[(i+2)%7],C.cream):null})})}
    if(t>51.35){['#d63b66','#e5607f','#f08d98','#f7b7ab','#fce0c4'].forEach((col,i)=>{const v=bk((t-51.35-i*.09)/.6);if(v>0)cut(heart(360,600+i*4,(352-i*27)*v*(1+.012*Math.sin(t*5-i*.6))),col,11)});
      if(o>0){c.save();c.clip(heart(360,616,244*cl(o,0,1.05)));peak(230,850,190,330,'#9ed0bf');peak(500,850,200,300,'#86c1ae');hill(800,16,1,'#6aae69');pop(t,51.7,510,790,()=>house(500,792,.8,{lit:1,garland:1}));c.restore()}
      const h=eio((t-52.4)/.8);
      pop(t,51.95,300,905,()=>{villager(lerp(200,282,h),915,1.24,{woman:1,col:'#7a4a8c',veil:'#f7bb9b',hair:'#d9d2c8',closed:h>.8,rot:.05*h,armL:[-.2,.2],armR:[lerp(.4,1.1,h),lerp(.2,1.5,h)]})});
      pop(t,51.95,430,905,()=>{nanda(lerp(520,440,h),915,1.2,{closed:h>.8,rot:-.06*h,tilt:-.1*h,armR:[.3,-.2],armL:[lerp(-.4,-1.0,h),lerp(-.2,-1.45,h)]})});
      if(h>.7)limb(318,690,1.2,64,1.5,54,20,'#7a4a8c',C.skin,C.gold)}});
  petals(t,52.4,30,[C.rose,C.white,C.peach],.7);
  word('सिर्फ यात्रा नहीं…',360,260,80,C.terra,t,50.16,51.4,{rot:-.02});
  word('प्रेम',232,268,104,C.rose,t,53.92,55.6,{rot:-.06});word('आस्था',470,268,96,C.teal,t,54.76,55.6,{rot:.05})}]);
// ---------------- J: Jai Maa Nanda Devi ----------------
SC.push([55.65,99,t=>{rays(360,610,26,-t*.05,'#d63b66','#e2577a');
  cam(1+.05*cl((t-55.6)/4),0,0,()=>{
    const v=bk((t-55.7)/.6);if(v>0){sun(360,560,250*v,C.mari,t*.12,C.turm);cut(circ(360,560,212*v),'#fbe3a4',7)}
    peak(110,1000,230,360,'#a9d9cd');peak(620,1000,230,380,'#a9d9cd');hill(960,20,1.4,'#2f8a63');
    pop(t,55.72,360,960,()=>nanda(360,985,1.78,{armL:[-.95,-2.35],armR:[.3,-1.35],hold:(l,r)=>{brahma(l[0],l[1]-16,28,1,.1)}}),.6);
    [[78,930,62],[205,985,50],[520,985,50],[645,930,62],[362,1002,44]].forEach(([x,y,r],i)=>{const o=bk((t-56.1-i*.09)/.6);if(o>0)brahma(x,y,r,o,Math.sin(t+i)*.06)})});
  petals(t,55.7,70,[C.mari,C.turm,C.white],1.1);
  word('जय मां',360,790,92,C.rose,t,55.88,1e3,{rot:-.02});word('नंदा देवी!',360,905,128,C.rose,t,56.37,1e3,{rot:.015,max:600})}]);

// caption chunks: [first word, last word]
const CH=[[0,3],[4,9],[10,14],[15,21],[22,27],[28,34],[35,41],[42,48],[49,53],[54,56],[57,64],[65,70],[71,75],[76,79],[80,86],[87,96],[97,101],[102,103],[104,110],[111,117],[118,122],[123,128],[129,132],[133,136]];
