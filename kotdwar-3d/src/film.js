// Direction: one drone flight, spoken-word cues in seconds, plus the crisp 2D title layer.
import {THREE,R,W,H,Q,FX,TIME,frame,cl,lerp,ss,eo,eo5,eio,rnd} from './engine.js';
let w3;const T=33,TAU=Math.PI*2,D2=Math.PI/180;
const CUE=[9.16,9.81,10.77,11.96,12.79,13.95,15.06,16.07,17.13,19.34,21.93];
const NAME=[['बस अड्डा'],['रेलवे स्टेशन'],['पासपोर्ट ऑफिस'],['STP'],['केंद्रीय विद्यालय'],['हाइटेक लाइब्रेरी'],['गर्ल्स हॉस्टल'],['तेलीश्रोत पुल'],['निम्बूचौड़','चिल्लर मार्ग'],['लालढांग','चिल्लर खाल मार्ग'],['सरकारी विद्यालयों की','बदलती तस्वीर']];
const MOVE=.56,AZ=[-26,24,-22,28,-27,25,-24,20,-20,24,-14],EL=[13,11.5,13,24,12,14,11.5,14,27,20,28],DI=[74,75,75,84,76,75,77,81,82,79,82];
// shot: [start, transition length, target xyz, azimuth, elevation, distance, drift(az,el,dist)/s, fov, focus blur]
const SH=[[-1,0,[-95,9.5,20],-6,4.5,84,[3,.8,-3],42,.006],[2.06,0,[-2000,14.5,-6],-9,6,84,[4,0,-2],42,.005],[3.42,.42,[-2000,13,0],7,6,80,[2,0,-3],42,.005],[4.78,0,[40,19,-60],-16,7,120,[2.4,0,-3],38,.02],
 ...CUE.map((c,i)=>[i?c-(i<3?.44:MOVE):8.28,i?(i<3?.44:MOVE):.62,[i*46,4.2,0],AZ[i],EL[i],DI[i],[(i%2?-1:1)*6,-.5,-2.2],42,.006]),[24.98,1.15,[190,-40,-10],-78,23,455,[1.5,.3,-10],40,0],[27.86,0,[-95,20,-14],10,6,112,[-2,0,-2.5],38,.02]];
const at=(s,t)=>{const q=Math.max(0,t-s[0]-s[1]*.5);return{p:s[2],az:s[3]+s[6][0]*q,el:s[4]+s[6][1]*q,d:s[5]+s[6][2]*q,f:s[7],b:s[8]}};
function pose(t){let r=null;for(const s of SH){if(t<s[0])break;const n=at(s,t);if(!r||s[1]===0){r=n;continue}const u=eio((t-s[0])/s[1]);r={p:r.p.map((v,i)=>lerp(v,n.p[i],u)),az:lerp(r.az,n.az,u),el:lerp(r.el,n.el,u)+Math.sin(u*Math.PI)*2,d:lerp(r.d,n.d,u)+(u<1?Math.sin(u*Math.PI)*9:0),f:lerp(r.f,n.f,u),b:lerp(r.b,n.b,u)}}return r}
const cam=new THREE.PerspectiveCamera(42,W/H,2,1100),pc=cam.clone();
function aim(c,t){const o=pose(t),a=o.az*D2,e=o.el*D2,h=Math.sin(t*1.3)*.12;c.fov=o.f;c.position.set(o.p[0]+o.d*Math.sin(a)*Math.cos(e)+h,Math.max(1.6,o.p[1]+o.d*Math.sin(e)+Math.sin(t*1.7)*.1),o.p[2]+o.d*Math.cos(a)*Math.cos(e));c.up.set(Math.sin(t*.9)*.004,1,0);c.lookAt(...o.p);c.updateProjectionMatrix();c.updateMatrixWorld(true);return o}
const arr=i=>i?CUE[i]-(i<3?.34:.42):8.42,cut=(t,a,l=.3)=>t>=a?Math.pow(1-cl((t-a)/l),2):Math.pow(cl(1-(a-t)/.16),2);
function stage(t){const{sites,town,versus,halo,rings,motes,title,n25,n5,s25,s5,vs,bars,animate,light,scene,hooks}=w3;TIME.value=t;
  const V=t>=2.06&&t<4.78,P=t>=4.78&&t<9.1,F=t>=27.86;town.visible=!V;scene.background=V?w3.dark:null;w3.sky.visible=!V;scene.fog.color.set(V?'#06161a':'#3f6d78');scene.environmentIntensity=V?.3:.55;versus.visible=V;halo.userData.on=halo.visible=(P||F);const o=aim(cam,t);aim(pc,t-1/30);const isCut=[2.06,4.78,27.86].some(c=>t>=c&&t-1/30<c);if(isCut)aim(pc,t);
  const f=new THREE.Vector3(...o.p);light(f);w3.sky.position.set(cam.position.x,0,cam.position.z);motes.position.set(f.x,0,f.z);motes.userData.on=motes.visible=true;scene.fog.density=V?.0075:t>24.98&&!F?.0012:.0026;w3.sun.shadow.camera.updateProjectionMatrix();
  FX.focus.value=P||F?46:Math.max(20,cam.position.distanceTo(new THREE.Vector3(f.x,5,t<2.06?44:3)));FX.blur.value=o.b;
  FX.warp.value=Math.max(cut(t,2.06),cut(t,4.78),cut(t,27.86));FX.expo.value=(P||F?.8:1)*(1+1.6*Math.max(cut(t,2.06,.22),cut(t,4.78,.22),cut(t,27.86,.25)))*(V?1.15:1.16);FX.fade.value=ss(32.6,33,t);
  if(!V)animate(t);title.visible=t<2.2;title.position.y=1.0;
  sites.forEach((s,i)=>{const q=t-arr(i),show=t>8.2||t<2.1;const pre=t<8.2||F||P&&t<8.4;s.k.g.visible=pre||Math.abs(s.x-f.x)<150||t>24.9;const b=pre?1:cl(q/.72),B=1-Math.pow(1-b,2.2);s.u.uCut.value=b>=1?99:lerp(.9,24.5,B);s.u.uEdge.value=b>0&&b<1?1:b<=0?.35:0;s.u.uA&&(s.u.uA.value=pre?0:q<0?.55:b<1?1.2:.0);
    s.an(pre?8:Math.max(0,q));if(s.clip){const m=s.clip.lim;s.clip.g.visible=true}
    s.bm.uniforms.a.value=pre?0:q<0?.03:.5*Math.pow(1-cl(q/1.1),2)+.03;s.rm.uniforms.a.value=pre||q<0?0:1.6*Math.pow(1-cl(q/.9),1.5);const r=16+30*eo(q/.9);s.ri.scale.set(r,1,r);
    s.pm.uniforms.a.value=t>25.2&&!F?2.2*eo((t-25.5-i*.07)/.3):0;
    s.u.uWX.value=i===10&&!pre?(q<2.0?s.x+lerp(-17,17,eio((q-1.95+.0)/1.0+0)):s.x+lerp(-17,17,eio((q-1.95)/1.0))):1e5;if(i===10&&!pre&&q>2.95)s.u.uWX.value=1e5});
  if(V){const p=eo5((t-2.1)/.5),e=eo5((t-3.5)/.5);n25.position.set(-5.6,20-(1-p)*14,-16);n25.rotation.y=.12;n25.visible=true;s25.visible=t>2.86;s25.position.set(9.8,20.4,-14);s25.scale.setScalar(Math.max(.01,eo5((t-2.86)/.3)));
    vs.visible=t>3.04;vs.position.set(1.5,15.6,-3);vs.scale.setScalar(Math.max(.01,eo5((t-3.04)/.3)));vs.rotation.y=(1-eo5((t-3.04)/.4))*2.4;
    n5.visible=t>3.46;n5.position.set(-6.5,lerp(-20,.3,e),4);n5.rotation.y=(1-e)*1.2+.05;s5.visible=t>4.04;s5.position.set(6.8,.4,6);s5.scale.setScalar(Math.max(.01,eo5((t-4.04)/.3)));
    bars.forEach((b,i)=>{const L=i<25;const g=L?eo5((t-2.3-i*.018)/.35):eo5((t-3.6-(i-25)*.06)/.35);b.visible=g>0;b.position.set(L?-17.5+i*1.46:-7.2+(i-25)*1.6,0,L?-18:9.5);b.scale.y=Math.max(.01,g*(L?17.2:.9));})}
  if(P||F){const u=P?eo5((t-4.8)/.9):eo5((t-27.88)/.9),x=P?eo((t-8.28)/.55):0;const d=new THREE.Vector3();cam.getWorldDirection(d);halo.position.copy(cam.position).addScaledVector(d,46);halo.position.y+=P?2.8:4.2;halo.quaternion.copy(cam.quaternion);halo.scale.setScalar(Math.max(.01,u*(1+x*2.6)*.86));
    rings.forEach((g,i)=>{g.rotation.set(Math.sin(t*.5+i)*.18*(i%2?1:-1)+(1-u)*2*(i%2?1:-1),Math.cos(t*.42+i*2)*.22+(1-u)*1.5,t*(i%2?.35:-.25)*(1+i*.15));g.children.forEach(m=>m.material.opacity=1-x)})}
  const vp=new THREE.Matrix4().multiplyMatrices(pc.projectionMatrix,pc.matrixWorldInverse);frame(scene,cam,vp,hooks)}
// ---------- 2D title layer ----------
let c,PH;const MI='#5ff7d3',WH='#ffffff';
const font=(s,w=900,f='Sar')=>c.font=`${w} ${s}px ${f}`;
function reveal(s,x,y,size,p,o={}){if(p<=0)return;c.save();font(size,o.w||900,o.f);let m=c.measureText(s).width,k=1;if(o.max&&m>o.max)k=o.max/m;const a=o.a||'left',x0=a==='left'?x:a==='center'?x-m*k/2:x-m*k;c.beginPath();c.rect(x0-40,y-size*1.12,m*k+80,size*1.62);c.clip();const u=eo5(p);c.translate(x0,y+(1-u)*size*1.45);c.scale(k,k);c.textAlign='left';c.shadowColor='rgba(0,12,16,.75)';c.shadowBlur=size*.28;c.shadowOffsetY=size*.03;
  if(o.g){const g=c.createLinearGradient(0,-size*.8,0,size*.15);g.addColorStop(0,'#fff');g.addColorStop(1,o.g);c.fillStyle=g}else c.fillStyle=o.c||WH;c.fillText(s,0,0);c.shadowColor='transparent';
  const q=cl((p-.45)/1.6);if(q>0&&q<1&&!o.still){c.globalCompositeOperation='source-atop'}c.restore();return m*k}
function shade(y0,y1,a){const g=c.createLinearGradient(0,y0,0,y1);g.addColorStop(0,'rgba(2,14,18,0)');g.addColorStop(.55,`rgba(2,14,18,${a*.72})`);g.addColorStop(1,`rgba(2,14,18,${a})`);c.fillStyle=g;c.fillRect(0,y0,W,H-y0)}
const proj=(x,y,z)=>{const v=new THREE.Vector3(x,y,z).project(cam);return[(v.x*.5+.5)*W,(.5-v.y*.5)*H,v.z<1]};
function callout(s,p,dx,dy,k){if(k<=0)return;const[x,y,ok]=proj(...p);if(!ok)return;const u=eo(k/1),X=x+dx,Y=y+dy;c.save();c.strokeStyle=MI;c.lineWidth=3;c.globalAlpha=cl(k*2);c.beginPath();c.arc(x,y,9+10*(1-u),0,TAU);c.stroke();c.fillStyle=MI;c.beginPath();c.arc(x,y,4,0,TAU);c.fill();font(40,700);const m=c.measureText(s).width,d=dx<0?-1:1;c.beginPath();c.moveTo(x+d*8,y+Math.sign(dy)*8);c.lineTo(lerp(x,X,cl(u*2)),lerp(y,Y,cl(u*2)));if(u>.5)c.lineTo(X+d*(m+28)*(u*2-1),Y);c.stroke();c.restore();reveal(s,d>0?X+16:X-16,Y-16,40,(k-.35)*1.6,{w:700,a:d>0?'left':'right'})}
function photo(t,a,top,w,x=0){const u=eo5((t-a)/.75);if(u<=0)return;const h=w*PH.height/PH.width,k=lerp(1.08,1.0,u)+(t-a)*.006,L=photo.c||=(()=>{const q=document.createElement('canvas');q.width=W;q.height=H;return q.getContext('2d')})();L.setTransform(1,0,0,1,0,0);L.globalCompositeOperation='source-over';L.clearRect(0,0,W,H);L.imageSmoothingQuality='high';const cx=W/2,cy=top+h*.45;L.drawImage(PH,cx-w*.525*k+x,cy-h*.45*k+(1-u)*90,w*k,h*k);const e=top+h;L.globalCompositeOperation='destination-in';const g=L.createLinearGradient(0,e-330,0,e-40);g.addColorStop(0,'#000');g.addColorStop(1,'rgba(0,0,0,0)');L.fillStyle=g;L.fillRect(0,0,W,H);
  c.save();c.globalAlpha*=cl((t-a)/.06+.25);c.drawImage(L.canvas,0,0);c.restore()}
function hud(t){
  if(t<2.06){shade(1430,1800,.7);[['सिद्धबली मंदिर',[-95,29,-12],-90,-120,.2],['झंडा चौक',[-82.6,12.6,12],-40,-130,.6],['खोह नदी',[-101,.2,50],40,150,.95]].forEach(([s,p,dx,dy,a])=>callout(s,p,dx,dy,(t-a)/.4));
    reveal('की राजनीति',540,1640,112,(t-.78)/.45,{a:'center',g:MI})}
  if(t>=4.78&&t<9.0){const x=eo((t-8.3)/.2);c.save();c.globalAlpha=1-x;photo(t,4.8,350,1140);shade(1080,1560,.96);{const g=c.createLinearGradient(0,0,0,420);g.addColorStop(0,'rgba(2,14,18,.85)');g.addColorStop(1,'rgba(2,14,18,0)');c.fillStyle=g;c.fillRect(0,0,W,420)}reveal('5 साल में',540,250,136,(t-5.1)/.45,{a:'center',g:MI});reveal('एक महिला विधायक',540,1400,100,(t-5.88)/.45,{a:'center',max:940});const v=eo5((t-7.3)/.5);if(v>0){c.fillStyle=MI;c.fillRect(540-330*v,1448,660*v,4)}reveal('ऐतिहासिक कार्य',540,1590,132,(t-7.62)/.45,{a:'center',g:MI,max:960});c.restore()}
  let i=-1;CUE.forEach((q,n)=>{if(t>=q-.14)i=n});
  if(i>=0&&t<25.1){const a=CUE[i]-.14,p=(t-a)/.36,out=eo((t-24.85)/.22),two=NAME[i].length===2,num=i<10;c.save();c.globalAlpha=1-out;shade(1180,1600,.86);
    const y=1450;c.fillStyle=MI;const lw=eo5(p);if(num){reveal(String(i+1).padStart(2,'0'),84,y-(0),74,p,{f:'Raj',w:700,c:MI});c.fillRect(190,y-25,806*lw,3);c.fillRect(190+806*lw-60*lw,y-29,60*lw,11)}else{c.fillRect(84,y-25,912*lw,3);c.fillRect(84,y-29,60*lw,11)}
    if(two){reveal(NAME[i][0],84,y+134,i===10?88:104,p-.12,{max:912});reveal(NAME[i][1],84,y+258,i===10?116:98,p-.3,{max:912,g:MI})}else reveal(NAME[i][0],84,y+158,i===3?170:128,p-.12,{max:912});
    // progress rail
    const N=Math.min(i,9);for(let k=0;k<10;k++){const f=k<N?1:k===N?eo(p):0,x=84+k*92.4;c.fillStyle='rgba(255,255,255,.28)';c.fillRect(x,150,80,5);c.fillStyle=MI;c.fillRect(x,150,80*f,5)}
    if(i===9&&t>21.12){const u=eo5((t-21.12)/.35);c.save();c.translate(866,1300);c.scale(u,u);const g=c.createLinearGradient(-140,0,140,0);g.addColorStop(0,'#ff2f8e');g.addColorStop(1,'#c0146a');c.fillStyle=g;c.shadowColor='rgba(255,40,140,.7)';c.shadowBlur=40;c.beginPath();c.roundRect(-140,-58,280,116,18);c.fill();c.shadowBlur=0;font(78);c.fillStyle='#fff';c.textAlign='center';c.fillText('जल्द',0,26);c.restore()}c.restore()}
  if(t>=25.1&&t<27.86){shade(1320,1750,.8);const g=c.createLinearGradient(0,0,0,560);g.addColorStop(0,'rgba(2,14,18,.8)');g.addColorStop(1,'rgba(2,14,18,0)');c.fillStyle=g;c.fillRect(0,0,W,560);
    w3.sites.forEach((s,k)=>{const u=eo5((t-25.75-k*.07)/.35);if(u<=0||k===10)return;const[x,y,ok]=proj(s.x,19,0);if(!ok||x<20||x>1060||y<330)return;const z=cl(95/cam.position.distanceTo(new THREE.Vector3(s.x,19,0)),.42,1)*u;c.save();c.translate(x,y);c.scale(z,z);c.fillStyle='rgba(3,26,30,.85)';c.strokeStyle=MI;c.lineWidth=4;c.beginPath();c.arc(0,0,46,0,TAU);c.fill();c.stroke();font(50,700,'Raj');c.fillStyle='#fff';c.textAlign='center';c.fillText(k+1,0,17);c.restore()});
    reveal('जनता का विश्वास',540,290,122,(t-25.28)/.45,{a:'center',max:960});reveal('कोटद्वार का विकास',540,1620,118,(t-26.74)/.45,{a:'center',g:MI,max:960})}
  if(t>=27.86){photo(t,27.88,235,1150);shade(1060,1500,.97);reveal('ऋतु खंडुडी',540,1420,186,(t-28.06)/.5,{a:'center',max:940});const v=eo5((t-28.5)/.6);c.fillStyle=MI;c.fillRect(540-300*v,1504,600*v,4);reveal('विधायक, कोटद्वार',540,1592,70,(t-28.65)/.45,{a:'center',w:700,g:MI});reveal('जनता का विश्वास, कोटद्वार का विकास',540,1712,54,(t-29.3)/.5,{a:'center',w:700,max:930});c.fillStyle=`rgba(0,0,0,${ss(32.6,33,t)})`;c.fillRect(0,0,W,H)}}
window.T=T;
window.boot=(async()=>{await Promise.all([document.fonts.load('900 40px Sar','अब5'),document.fonts.load('700 40px Sar','अब'),document.fonts.load('700 40px Raj','12')]);PH=await new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=PHOTO_DATA});w3=await import('./world.js');w3.env(R);c=document.getElementById('v').getContext('2d')})();
window.setT=t=>{stage(t);c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.imageSmoothingQuality='high';c.drawImage(R.domElement,0,0,W,H);hud(t)};
