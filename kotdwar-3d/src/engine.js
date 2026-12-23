// Renderer, materials and the HDR post chain (planar reflections, camera motion blur, depth of field, bloom, grade).
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export {THREE,RoundedBoxGeometry};
export const W=1080,H=1920,Q=+(new URLSearchParams(location.search).get('q')||1);
const RW=Math.round(W*Q),RH=Math.round(H*Q);
export const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),lerp=(a,b,v)=>a+(b-a)*v,ss=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)};
export const eo=v=>1-Math.pow(1-cl(v),3),eo5=v=>1-Math.pow(1-cl(v),5),eio=v=>{v=cl(v);return v<.5?8*v**4:1-Math.pow(-2*v+2,4)/2};
export const rnd=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)};
export const MINT=new THREE.Color('#38f5c8');
export const R=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
R.setPixelRatio(1);R.setSize(RW,RH);R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.toneMapping=THREE.NoToneMapping;R.outputColorSpace=THREE.LinearSRGBColorSpace;
export const TIME={value:0};
const NOISE=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`;
export {NOISE};
const WPV=`#ifdef USE_INSTANCING
vWP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;vWN=mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal;
#else
vWP=(modelMatrix*vec4(transformed,1.)).xyz;vWN=mat3(modelMatrix)*objectNormal;
#endif`;
export function patch(m,uni,frag){ // inject world-space fragment code
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,uni,{uTime:TIME});
    s.vertexShader='varying vec3 vWP;varying vec3 vWN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+WPV);
    let f='varying vec3 vWP;varying vec3 vWN;uniform float uTime;\n'+(frag.head||'')+'\n'+NOISE+'\n'+s.fragmentShader;
    f=f.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nfloat hy=abs(vWP.y);'+(frag.clip||''));
    f=f.replace('#include <color_fragment>','#include <color_fragment>\n'+(frag.color||''));
    f=f.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+(frag.rough||''));
    f=f.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+(frag.emis||''));
    f=f.replace('#include <opaque_fragment>',(frag.out||'')+'\n#include <opaque_fragment>');s.fragmentShader=f};
  m.customProgramCacheKey=()=>JSON.stringify(frag);return m}
// a site is "printed" upwards by a light plane; wash = grey -> colour sweep for the schools
const HOLO={head:'uniform float uCut,uEdge,uWX,uOn;uniform vec3 uHC;',clip:'if(hy>uCut)discard;',
  color:'float nz=fbm(vWP.xz*.9+vWP.y*1.3);diffuseColor.rgb*=.86+.22*nz;diffuseColor.rgb*=mix(.55,1.,smoothstep(.9,3.2,hy));float wsh=smoothstep(uWX-.05,uWX+.05,vWP.x);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.35)))*vec3(.62,.66,.68)*(.6+.7*nz),wsh);',
  emis:'totalEmissiveRadiance*=(1.-wsh*.94)*uOn;totalEmissiveRadiance+=uHC*(pow(smoothstep(1.6,0.,uCut-hy),2.)*uEdge*5.+3.5*smoothstep(.55,0.,abs(vWP.x-uWX)));'};
export const siteU=()=>({uCut:{value:99},uEdge:{value:0},uWX:{value:1e5},uOn:{value:1},uHC:{value:MINT}});
export const PAL={white:['#e9ecec',.62],cream:['#e8d9bd',.7],grey:['#8b969c',.75],conc:['#a9b0b2',.85],dark:['#1b2529',.5,.3],metal:['#c3ccd0',.28,.85],glass:['#0c2a33',.07,.35],lit:['#3a2a18',.3,0,'#ffb765',2.6],lit2:['#24323a',.3,0,'#cfeaff',1.7],teal:['#0f6f78',.45],mag:['#b0175f',.5],coral:['#e2604a',.5],yel:['#f2b632',.5],blue:['#1f5fae',.42],brick:['#a34a34',.8],asph:['#2b3236',.6],line:['#f1f3ee',.6],grass:['#3f6b3c',.95],field:['#87994a',.95],soil:['#9b7049',.95],water:['#0d5560',.05,.25],rubber:['#0e1113',.8],glow:['#0b2a26',.4,0,'#38f5c8',5],head:['#444',.4,0,'#fff2d8',9],tail:['#400',.4,0,'#ff3b2a',6],lamp:['#444',.4,0,'#ffd9a0',10],skin:['#a9714e',.7],pink:['#e7b4c6',.65],sky:['#a9cfdb',.65],green:['#2f7d4f',.6]};
export const clean=g=>{if(g.index)g=g.toNonIndexed();for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);return g};
export class Kit{
  constructor(u=siteU(),mats={}){this.u=u;this.b={};this.l=[];this.g=new THREE.Group();this.m=mats;this.subs=[]}
  mat(n){if(this.m[n])return this.m[n];const p=PAL[n],m=new THREE.MeshStandardMaterial({color:p[0],roughness:p[1],metalness:p[2]||0,emissive:p[3]||'#000',emissiveIntensity:p[4]||0});return this.m[n]=patch(m,this.u,HOLO)}
  add(g,m,e){g=clean(g);(this.b[m]??=[]).push(g);if(e)this.l.push(new THREE.EdgesGeometry(g,30));return this}
  box(x,y,z,w,h,d,m,e,ry){const g=new THREE.BoxGeometry(w,h,d);if(ry)g.rotateY(ry);g.translate(x,y+h/2,z);return this.add(g,m,e??(w*h*d>12))}
  rbox(x,y,z,w,h,d,r,m,e){const g=new RoundedBoxGeometry(w,h,d,3,r);g.translate(x,y+h/2,z);return this.add(g,m,e)}
  cyl(x,y,z,a,b,h,m,s=20,e){const g=new THREE.CylinderGeometry(a,b,h,s);g.translate(x,y+h/2,z);return this.add(g,m,e)}
  bar(p,q,r,m){const a=new THREE.Vector3(...p),b=new THREE.Vector3(...q),d=b.clone().sub(a),g=new THREE.CylinderGeometry(r,r,d.length(),8);g.translate(0,d.length()/2,0);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));g.translate(...p);return this.add(g,m)}
  win(f,a,y,p,w,h,k){const L=k??(rnd(a*3.1+y*7.7+p)>.42?(rnd(a+y)>.25?'lit':'lit2'):'glass'),B=(o,t,ww,hh,m,dy=0)=>f==='f'?this.box(a,y+dy,p+o,ww,hh,t,m,false):this.box(p+(f==='r'?o:-o),y+dy,a,t,hh,ww,m,false);
    B(.03,.16,w+.28,h+.28,'dark',-.14);B(.08,.12,w,h,L);B(.14,.08,.08,h,'dark');B(.2,.4,w+.5,.12,'conc',-.22);return this}
  wins(f,a0,a1,n,y0,rows,rh,p,w,h,k){for(let j=0;j<rows;j++)for(let i=0;i<n;i++)this.win(f,lerp(a0,a1,(i+.5)/n),y0+j*rh,p,w,h,k);return this}
  curtain(f,a0,a1,y0,y1,p,n,rows,k){ // glass curtain wall
    for(let j=0;j<rows;j++)for(let i=0;i<n;i++){const a=lerp(a0,a1,(i+.5)/n),w=(a1-a0)/n-.14,h=(y1-y0)/rows-.14,y=y0+j*(y1-y0)/rows+.07,m=k||(rnd(i*5.3+j*17.1+p)>.45?(rnd(i+j*3)>.4?'lit':'lit2'):'glass');f==='f'?this.box(a,y,p+.05,w,h,.12,m,false):this.box(p+(f==='r'?.05:-.05),y,a,.12,h,w,m,false)}
    const c=(a0+a1)/2,w=a1-a0;f==='f'?this.box(c,y0,p-.02,w,y1-y0,.1,'dark',true):this.box(p,y0,c,.1,y1-y0,w,'dark',true);return this}
  sign(s,x,y,z,w,h,o={}){const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*h/w);const g=c.getContext('2d');g.fillStyle=o.bg||'#06302d';g.fillRect(0,0,c.width,c.height);if(o.line!==0){g.strokeStyle=o.fg||'#eafff8';g.lineWidth=8;g.strokeRect(14,14,c.width-28,c.height-28)}let f=c.height*(o.k||.62);g.font=`900 ${f}px Sar`;const mw=g.measureText(s).width;if(mw>c.width-90)f*=(c.width-90)/mw;g.font=`900 ${f}px Sar`;g.textAlign='center';g.textBaseline='alphabetic';const mm=g.measureText(s);g.fillStyle=o.fg||'#eafff8';g.fillText(s,c.width/2,c.height/2+(mm.actualBoundingBoxAscent-mm.actualBoundingBoxDescent)/2);
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const m=patch(new THREE.MeshStandardMaterial({map:t,emissiveMap:t,emissive:'#fff',emissiveIntensity:o.e??1.25,roughness:.5}),this.u,HOLO);const q=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);const gp=new THREE.Group();gp.position.set(x,y+h/2,z);gp.rotation.y=o.ry||0;q.position.z=.16;gp.add(q);const bk=new THREE.Mesh(new THREE.BoxGeometry(w+.3,h+.3,.28),this.mat('dark'));bk.castShadow=true;gp.add(bk);this.g.add(gp);return this}
  gable(x,y,z,w,h,d,m,o=.7){const s=new THREE.Shape();s.moveTo(-d/2-o,0);s.lineTo(0,h);s.lineTo(d/2+o,0);s.lineTo(d/2+o,-.3);s.lineTo(0,h-.35);s.lineTo(-d/2-o,-.3);const g=new THREE.ExtrudeGeometry(s,{depth:w+o*2,bevelEnabled:false});g.translate(0,0,-(w/2+o));g.rotateY(Math.PI/2);g.translate(x,y+.3,z);this.add(g,m,true);const e=new THREE.Shape();e.moveTo(-d/2,0);e.lineTo(0,h-.3);e.lineTo(d/2,0);const k=new THREE.ExtrudeGeometry(e,{depth:w,bevelEnabled:false});k.translate(0,0,-w/2);k.rotateY(Math.PI/2);k.translate(x,y,z);this.add(k,'cream');for(let i=0;i<=w*1.4;i++){const u=x-w/2+i/1.4,a=Math.atan2(h,d/2+o);[1,-1].forEach(q=>{const b=new THREE.BoxGeometry(.07,.1,Math.hypot(h,d/2+o)*.95);b.rotateX(q*a);b.translate(u,y+h/2+.3,z+q*(d/4+o/2+.08));this.add(b,m)})}return this}
  sub(){const k=new Kit(this.u,this.m);this.subs.push(k);return k}
  done(shadow=true){for(const n in this.b){const q=new THREE.Mesh(mergeGeometries(this.b[n]),this.mat(n));q.castShadow=shadow&&!['lit','lit2','glow','head','tail'].includes(n);q.receiveShadow=true;this.g.add(q)}
    if(this.l.length){const ps=this.l.map(g=>g.attributes.position.array),n=ps.reduce((a,b)=>a+b.length,0),A=new Float32Array(n);let o=0;for(const p of ps){A.set(p,o);o+=p.length}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(A,3));
      this.lm=new THREE.ShaderMaterial({uniforms:{...this.u,uA:this.u.uA??={value:.0},uTime:TIME},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',fragmentShader:'varying vec3 w;uniform vec3 uHC;uniform float uCut,uA,uTime;void main(){float y=abs(w.y);if(y<uCut-.3)discard;float s=.55+.45*sin(y*3.-uTime*9.);gl_FragColor=vec4(uHC*uA*(.8+s),1.);}'});this.g.add(new THREE.LineSegments(g,this.lm))}
    this.b={};this.l=[];this.subs.forEach(s=>{s.done(shadow);if(!s.g.parent)this.g.add(s.g)});return this}
}
// ---------- text as solid 3D lettering (shaped by the browser, extruded by stacking) ----------
export function text3d(s,size,depth,o={}){const c=document.createElement('canvas'),g=c.getContext('2d'),px=o.px||360;g.font=`900 ${px}px ${o.f||'Sar'}`;const w=Math.ceil(g.measureText(s).width+px*.3);c.width=w;c.height=Math.ceil(px*1.75);g.font=`900 ${px}px ${o.f||'Sar'}`;g.textAlign='center';g.fillStyle='#fff';g.fillText(s,w/2,px*1.22);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const G=new THREE.Group(),k=size/px,geo=new THREE.PlaneGeometry(c.width*k,c.height*k);geo.translate(0,c.height*k/2-(c.height-px*1.22)*k,0);const N=o.n||26,mk=(col,e,em)=>new THREE.MeshStandardMaterial({color:col,alphaMap:alphaOf(t),alphaTest:.5,roughness:o.r??.3,metalness:o.m??.6,emissive:em||'#000',emissiveIntensity:e||0,side:THREE.DoubleSide});
  const side=mk(o.side||'#4f6a70',o.se||0,o.sc),front=mk(o.col||'#f4fbfa',o.e||0,o.ec||'#fff');for(let i=0;i<N;i++){const q=new THREE.Mesh(geo,i===N-1?front:side);q.position.z=(i/(N-1)-1)*depth;q.castShadow=i%6===0;q.receiveShadow=i===N-1;G.add(q)}G.userData={front,side,w:c.width*k};return G}
function alphaOf(t){const u=t.clone();u.colorSpace=THREE.NoColorSpace;const c=t.image,d=document.createElement('canvas');d.width=c.width;d.height=c.height;const g=d.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,d.width,d.height);g.drawImage(c,0,0);u.image=d;u.needsUpdate=true;return u}
// ---------- post ----------
const rt=(w,h,o={})=>new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,...o});
const main=rt(RW,RH,{samples:Q>=1?4:0});main.depthTexture=new THREE.DepthTexture(RW,RH,THREE.UnsignedIntType);
export const mirror=rt(RW>>1,RH>>1);const dof=rt(RW,RH);
const B=[2,4,8,16,32].map(k=>rt(Math.ceil(RW/k),Math.ceil(RH/k))),BU=[2,4,8,16].map(k=>rt(Math.ceil(RW/k),Math.ceil(RH/k)));
const qs=new THREE.Scene(),qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1),qm=new THREE.Mesh(new THREE.PlaneGeometry(2,2));qs.add(qm);qm.frustumCulled=false;
const pass=(u,f)=>new THREE.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 v;'+f});
const run=(m,t)=>{qm.material=m;R.setRenderTarget(t);R.render(qs,qc)};
const U=v=>({value:v});
const down=pass({a:U(null),p:U(new THREE.Vector2()),th:U(0)},`uniform sampler2D a;uniform vec2 p;uniform float th;vec3 s(vec2 o){return min(texture2D(a,v+o*p).rgb,vec3(30.));}void main(){vec3 c=s(vec2(0))*.25+(s(vec2(1,1))+s(vec2(-1,1))+s(vec2(1,-1))+s(vec2(-1,-1)))*.125+(s(vec2(2,0))+s(vec2(-2,0))+s(vec2(0,2))+s(vec2(0,-2)))*.0625;float l=max(c.r,max(c.g,c.b));c*=mix(1.,smoothstep(.75,1.9,l),th);gl_FragColor=vec4(c,1.);}`);
const up=pass({a:U(null),b:U(null),p:U(new THREE.Vector2()),k:U(.8)},`uniform sampler2D a,b;uniform vec2 p;uniform float k;void main(){vec3 c=vec3(0);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)c+=texture2D(a,v+vec2(x,y)*p).rgb*(x==0?2.:1.)*(y==0?2.:1.)/16.;gl_FragColor=vec4(texture2D(b,v).rgb+c*k,1.);}`);
export const FX={focus:U(70),blur:U(0),warp:U(0),mb:U(.6),expo:U(1),fade:U(0)};
const lens=pass({a:U(main.texture),d:U(main.depthTexture),iVP:U(new THREE.Matrix4()),pVP:U(new THREE.Matrix4()),nf:U(new THREE.Vector2(1,900)),t:TIME,...FX},`uniform sampler2D a,d;uniform mat4 iVP,pVP;uniform vec2 nf;uniform float focus,blur,warp,mb,t;
float lin(float z){return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}float coc(float z){return clamp(abs(1./focus-1./z)*focus,0.,1.)*blur;}
void main(){float z=texture2D(d,v).r;vec4 w=iVP*vec4(vec3(v,z)*2.-1.,1.);w/=w.w;vec4 q=pVP*w;vec2 vel=(v-(q.xy/q.w*.5+.5))*mb;vel+=(v-.5)*warp*.35;float L=length(vel);vel*=min(1.,.11/max(L,1e-5));
float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5);vec3 c=texture2D(a,v).rgb;
if(L>.0012){vec3 s=vec3(0);for(int i=0;i<22;i++)s+=min(texture2D(a,v+vel*((float(i)+j)/22.-.5)).rgb,vec3(8.));c=s/22.;}
else if(blur>.0005){float c0=coc(lin(z));vec3 s=c;float n=1.;for(int i=0;i<30;i++){float r=sqrt((float(i)+.5)/30.),an=float(i)*2.39996+j*.6;vec2 o=vec2(cos(an),sin(an)*.5625)*r;vec2 u=v+o*blur;float zz=lin(texture2D(d,u).r),cc=coc(zz);float k=zz>lin(z)?min(cc,c0):cc;float ww=smoothstep(r*blur-.0012,r*blur+.0004,k);s+=min(texture2D(a,u).rgb,vec3(14.))*ww;n+=ww;}c=s/n;}
gl_FragColor=vec4(c,1.);}`);
const final=pass({a:U(dof.texture),b:U(BU[0].texture),t:TIME,...FX},`uniform sampler2D a,b;uniform float t,warp,expo,fade;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 e=(v-.5);float r2=dot(e*vec2(.75,1.),e*vec2(.75,1.));vec2 o=e*(.0011*r2*4.+warp*.012);vec3 c=vec3(texture2D(a,v+o).r,texture2D(a,v).g,texture2D(a,v-o).b);c+=texture2D(b,v).rgb*.13;c*=expo*(1.-.75*r2);
c=aces(c*.82);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(c,c*vec3(.90,1.02,1.05),1.-smoothstep(0.,.45,l));c=mix(vec3(l),c,1.08);c=pow(clamp(c,0.,1.),vec3(1./2.2));
float g=fract(sin(dot(gl_FragCoord.xy+fract(t*7.13)*913.,vec2(12.9898,78.233)))*43758.5453)-.5;c+=g*.022;gl_FragColor=vec4(c*(1.-fade),1.);}`);
export function frame(scene,cam,prevVP,hooks){
  if(hooks.mirror){hooks.mirror(true);R.shadowMap.autoUpdate=false;R.setRenderTarget(mirror);R.render(scene,cam);hooks.mirror(false);R.shadowMap.autoUpdate=true}
  R.setRenderTarget(main);R.render(scene,cam);
  const vp=new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);lens.uniforms.iVP.value.copy(vp).invert();lens.uniforms.pVP.value.copy(prevVP);lens.uniforms.nf.value.set(cam.near,cam.far);run(lens,dof);
  let s=dof;B.forEach((b,i)=>{down.uniforms.a.value=s.texture;down.uniforms.p.value.set(1/s.width,1/s.height);down.uniforms.th.value=i?0:1;run(down,b);s=b});
  let u=B[4];for(let i=3;i>=0;i--){up.uniforms.a.value=u.texture;up.uniforms.b.value=B[i].texture;up.uniforms.p.value.set(1/u.width,1/u.height);run(up,BU[i]);u=BU[i]}
  run(final,null)}
