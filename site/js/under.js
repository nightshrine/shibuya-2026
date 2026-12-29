// 渋谷駅の地下: 国のデータ (PLATEAU LOD4) の床・壁・天井・階段をそのまま使う。照明・案内板・改札・広告は想像
import * as THREE from 'three';import {W,heightAt} from './world.js';import {loadBin,loadJSON,clamp,damp,rng,HR} from './util.js';import {std,G} from './shade.js';import {MB,TPL,K as KD,C,merge} from './interior.js';import {crowd,CL,PD} from './people.js';import {ind} from './indoor.js';
const V=THREE.Vector3,CS=.25,X0=-186,Z0=-206,NX=1680,NZ=1344;
export const ug={near:false,npc:[],sol:new Map(),fl:[],fx:[],on:{},gates:[]};
// 出入口: 中心 x,z / 角度 / 大きさ / 開いている向き / 名前 / 屋根
export const EXITS=[[-51.8,4,3,7.6,2.6,'-u','A4',1],[133.2,66.7,72,14.9,2.3,'-u','東口',0],[-32.1,21.5,4,3.5,7.2,'-v','A5a',1],[53.6,45.6,83,4.5,5,'+u','',0],[25.6,-10.2,46,5.7,3,'-u','A7a',1],[41.3,-3.9,6,5.8,3,'+u','A7b',1],[-35.1,42.5,10,3.2,6.4,'+v','A5b',1],[-29.3,-17.4,81,3.2,6.1,'+v','A6a',1],[-3.9,-21.5,81,3.2,5.8,'-v','A6b',1],[177.7,-50.3,87,7.5,2.2,'-u','B3',1],[98.9,38.1,74,6.4,5.8,'-u','B7',1],[34.4,45.8,81,9.9,11.5,'+u','A8',1]].map(e=>{const a=e[2]*Math.PI/180,c=Math.cos(a),s=Math.sin(a),u=e[5][1]==='u',k=e[5][0]==='+'?1:-1;return{x:e[0],z:e[1],fx:(u?c:-s)*k,fz:(u?s:c)*k,L:u?e[3]:e[4],W:u?e[4]:e[3],n:e[6],roof:e[7]};});
G.uHole={value:null};const CUT=8;G.uCa={value:Array.from({length:CUT},()=>new THREE.Vector4())};G.uCb={value:Array.from({length:CUT},()=>new THREE.Vector4())};
// 床に階段の穴を開ける: 見た目 (シェーダー) と当たり判定の両方
export function cutFloor(L){L.forEach((q,i)=>{G.uCa.value[i].set(q.x,q.z,q.c,q.s);G.uCb.value[i].set(q.l,q.w,q.y,1);const R=Math.hypot(q.l,q.w)+.3;for(let z=q.z-R;z<q.z+R;z+=CS)for(let x=q.x-R;x<q.x+R;x+=CS){const X=(Math.floor((x-X0)/CS)+.5)*CS+X0-q.x,Z=(Math.floor((z-Z0)/CS)+.5)*CS+Z0-q.z;if(Math.abs(X*q.c+Z*q.s)>q.l||Math.abs(-X*q.s+Z*q.c)>q.w)continue;let s=cel(x,z);if(s<0)continue;const k=K[s];for(;s<nc&&K[s]===k;s++)if(Math.abs(F[s]-q.y)<.5)Ce[s]=-999;}});}
G.uUG={value:null};G.uUD={value:0};
let nc=0,K,F,Ce,D8,ix,J,tri;
export async function loadUnder(){const[ab,j,wl]=await Promise.all([loadBin('ug.bin'),loadJSON('ug.json'),loadJSON('ugwall.json')]);J=j;J.w=wl;const v=new DataView(ab),nt=v.getUint32(0,true);nc=v.getUint32(4,true);const d=new Int16Array(ab,8,nt*9),pos=new Int16Array(nt*9);let q=0;for(let a=0;a<3;a++){let l=0;for(let i=a;i<nt*9;i+=3){l=(l+d[q++])<<16>>16;pos[i]=l;}}let p=8+nt*18;tri={n:nt,pos,t:new Uint8Array(ab,p,nt)};p+=nt;const cut=n=>{const r=ab.slice(p,p+n);p+=n;return r;};
 const dk=new Uint16Array(cut(nc*2)),f=new Int16Array(cut(nc*2)),c=new Uint8Array(cut(nc));D8=new Uint8Array(cut(nc));K=new Int32Array(nc);F=new Float32Array(nc);Ce=new Float32Array(nc);ix=new Int32Array(NX*NZ).fill(-1);let k=0;for(let i=0;i<nc;i++){k+=dk[i];K[i]=k;F[i]=f[i]/100;Ce[i]=c[i]===255?99:F[i]+c[i]/20;if(ix[k]<0)ix[k]=i;}}
const cel=(x,z)=>{const i=Math.floor((x-X0)/CS),j=Math.floor((z-Z0)/CS);return i<0||j<0||i>=NX||j>=NZ?-1:ix[j*NX+i];};
export const node=(x,z,y,up)=>{let s=cel(x,z);if(s<0)return-1;const k=K[s];let b=-1;for(;s<nc&&K[s]===k;s++)if(F[s]<=y+up&&y<Ce[s]&&(b<0||F[s]>F[b]))b=s;return b;};
// ---- 固い箱と床 (改札機・手すり・駅の壁とホーム)
export const UGP={ug:1,id:-1,gone:false,st:null,rings:[[]],top:0,base:0,h:0,A:0,x0:0,x1:0,z0:0,z1:0,edges:[],b:{id:-1,parts:[],ten:[],usage:0,name:'',st:0,h:0,A:0}};
const hk=(x,z)=>Math.floor(x/4)*4096+Math.floor(z/4);
export function solid(x,z,ry,w,d,y0,y1,o){const c=Math.cos(ry),s=Math.sin(ry),b={x,z,c,s,w:w/2,d:d/2,y0,y1,...(o||{})};const R=Math.hypot(w,d)/2;const seen=new Set();for(let a=x-R;a<=x+R+4;a+=4)for(let e=z-R;e<=z+R+4;e+=4){const k=hk(Math.min(a,x+R),Math.min(e,z+R));if(seen.has(k))continue;seen.add(k);let l=ug.sol.get(k);if(!l)ug.sol.set(k,l=[]);l.push(b);}return b;}
const sol=(x,y,z)=>{const l=ug.sol.get(hk(x,z));if(!l)return null;for(const b of l){if(b.sec&&b.sec.gone||y<b.y0||y>b.y1)continue;const dx=x-b.x,dz=z-b.z;if(Math.abs(dx*b.c-dz*b.s)<b.w&&Math.abs(dx*b.s+dz*b.c)<b.d)return b;}return null;};
W.UGP=UGP;W.sx=(x,y,z)=>{if(y>60)return 0;if(sol(x,y,z))return UGP;if(ug.xs){const q=ug.xs(x,y,z);if(q)return q===1?1:UGP;}let s=cel(x,z);if(s>=0){const k=K[s];for(;s<nc&&K[s]===k;s++)if(Ce[s]===-999&&y>F[s]-.05&&y<F[s]+2.4)return 1;else if(y>F[s]-.35&&y<Ce[s])return Ce[s]===99&&y>F[s]+3.5?0:1;}if(W.low&&y<heightAt(x,z)-.25)return UGP;return 0;};
W.sf=(x,y,z,up)=>{const n=node(x,z,y,up);let r=n>=0?F[n]:null;for(const f of ug.fl){const h=f(x,y,z,up);if(h!==null&&(r===null||h>r))r=h;}
 if(r===null&&y<heightAt(x,z)-1.2)for(const[a,b]of[[CS,0],[-CS,0],[0,CS],[0,-CS]]){const m=node(x+a,z+b,y,up);if(m>=0&&F[m]>y-.6&&(r===null||F[m]>r))r=F[m];}// 床の穴の縁で、地上へ飛び出さないように
 return r;};
// カメラ用: すぐ下の床
W.sfl=(x,y,z)=>{const n=node(x,z,y,.3);let r=n<0?-99:F[n];for(const f of ug.fx){const h=f(x,y,z,.3);if(h!==null&&h>r)r=h;}return r;};
// ---- 地面の穴と、通りの人・木が避ける範囲
const inR=(e,x,z,m)=>{const dx=x-e.x,dz=z-e.z;return Math.abs(dx*e.fx+dz*e.fz)<e.L/2+m&&Math.abs(-dx*e.fz+dz*e.fx)<e.W/2+m;};
export const hole=new Uint8Array(NX*NZ);
export function punch(f,x0,x1,z0,z1){for(let j=Math.max(0,Math.floor((z0-Z0)/CS));j<Math.min(NZ,(z1-Z0)/CS);j++)for(let i=Math.max(0,Math.floor((x0-X0)/CS));i<Math.min(NX,(x1-X0)/CS);i++)if(f(X0+(i+.5)*CS,Z0+(j+.5)*CS))hole[j*NX+i]=255;}
export function markExits(){for(const e of EXITS){const R=Math.hypot(e.L,e.W)/2+1.5;punch((x,z)=>inR(e,x,z,.06),e.x-R,e.x+R,e.z-R,e.z+R);const k=1280/(2*HR);for(let x=e.x-R;x<=e.x+R;x+=.5)for(let z=e.z-R;z<=e.z+R;z+=.5)if(inR(e,x,z,.8)){const i=(x+HR)*k|0,j=(z+HR)*k|0;W.cpu[j*1280+i]|=8;}}
 const t=new THREE.DataTexture(hole,NX,NZ,THREE.RedFormat,THREE.UnsignedByteType);t.minFilter=t.magFilter=THREE.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;G.uHole.value=t;
 // 歩道の人が出入口をよける
 W.dodge=p=>{for(const e of EXITS){if(Math.abs(p.fx-e.x)+Math.abs(p.fz-e.z)>18)continue;const dx=p.fx-e.x,dz=p.fz-e.z;const a=dx*e.fx+dz*e.fz,b=-dx*e.fz+dz*e.fx,l=e.L/2+.9,w=e.W/2+.75;if(Math.abs(a)<l&&Math.abs(b)<w){const t=(w-Math.abs(b))*Math.sign(b||1);p.fx-=e.fz*t;p.fz+=e.fx*t;}}};}
// ---- 材質
const UGF=`uniform sampler2D uUG;uniform float uUD;uniform vec4 uCa[${CUT}],uCb[${CUT}];
float ugD(vec3 p){vec2 uv=(p.xz-vec2(${X0}.,${Z0}.))/vec2(${NX*CS}.,${NZ*CS}.);vec4 s=texture2D(uUG,uv);float b=texelFetch(uUG,ivec2(uv*vec2(${NX/2}.,${NZ/2}.)),0).b;return (p.y>b*18.-.7?s.g:s.r)*12.75;}
// 天井の蛍光灯: 3.6 x 2.4m ごと。壁に近すぎる所は付けない
vec2 lpC(vec2 q){vec2 g=vec2(3.6,2.4);return (floor(q/g)+.5)*g;}
float lpOK(vec3 p){vec2 c=lpC(p.xz);return smoothstep(.72,.8,ugD(vec3(c.x,p.y,c.y)));}
float lpF(vec3 p){vec2 e=abs(p.xz-lpC(p.xz))-vec2(.6,.1);float r=length(max(e,0.));return exp(-r*r*1.5)*lpOK(p);}`;
const ugMat=()=>std({side:THREE.DoubleSide},{key:'under',defines:{INDOOR:1,SSR:1},vPars:'attribute float aT;attribute float aF;flat varying float vTy;flat varying float vFl;varying vec3 vNw;',vert:'vTy=aT;vFl=aF;vNw=normal;',fPars:'#define IN_SUN 0.\nflat varying float vTy;flat varying float vFl;varying vec3 vNw;'+UGF+`
vec3 inIrr(vec3 p,vec3 n){vec3 pn=p+n*.3;float d=ugD(pn);float k=.62+.34*max(n.y,0.)-.12*max(-n.y,0.);if(n.y>.5)k*=.72+.4*lpF(pn);else if(n.y>-.5)k*=.8+.24*lpF(pn+n*.5);else k*=.88;if(abs(n.y)>.5)k*=mix(.66,1.,smoothstep(0.,.6,d));vec3 o=vec3(3.1,2.98,2.76)*k;float dy=smoothstep(12.4,15.6,p.y)*uUD*(.45+.55*max(n.y,0.));return o+mix(vec3(.72,.85,1.),uSunCol*.12,.25)*dy;}
vec3 inRad(vec3 p,vec3 R,float rg){vec3 o=vec3(3.1,2.98,2.76)*.2*(.7+.3*R.y);if(R.y>.05&&rg<.6){float t=2.75/R.y;vec3 q=p+R*t;q.y=p.y+.5;float w=.02+rg*t*.3;vec2 e=abs(q.xz-lpC(q.xz))-vec2(.6,.1);o+=vec3(1.,.97,.9)*6.*smoothstep(w,-w,e.x)*smoothstep(w,-w,e.y)*min(1.,.16/w)*lpOK(q)*smoothstep(26.,3.,t);}return o;}`,
 map:`vec3 nW=normalize(vNw);float kd=vTy;if(kd<1.5||kd>5.5)for(int i=0;i<${CUT};i++){if(uCb[i].w<.5||abs(vWP.y-uCb[i].z)>.5)continue;vec2 cd=vWP.xz-uCa[i].xy;if(abs(dot(cd,uCa[i].zw))<uCb[i].x&&abs(dot(cd,vec2(-uCa[i].w,uCa[i].z)))<uCb[i].y)discard;}vec3 alb=vec3(.55);float rgh=.6,met=0.;vec3 em=vec3(0.);vec2 tw=normalize(vec2(-nW.z,nW.x)+1e-5);vec2 wu=vec2(dot(vWP.xz,tw),vWP.y);float px=max(length(fwidth(vWP.xz)),fwidth(vWP.y));float nr=1.-smoothstep(.02,.12,px);
 if(kd<1.5){vec2 g=vWP.xz/.6;vec2 c=floor(g),f=abs(fract(g)-.5);float j=smoothstep(.488-px*.8,.497,max(f.x,f.y));float h=h21(c);alb=vec3(.44,.428,.405)*(.88+.2*h)*(.92+.14*vn(vWP.xz*5.));alb*=1.-.4*j*nr;rgh=.2+.12*vn(vWP.xz*1.3)+.3*j*nr;
  float d=ugD(vWP);float e=1.75;if(abs(d-e)<.4){float gx=ugD(vWP+vec3(.5,0.,0.))-ugD(vWP-vec3(.5,0.,0.)),gz=ugD(vWP+vec3(0.,0.,.5))-ugD(vWP-vec3(0.,0.,.5));float tc=smoothstep(.16,.14,abs(d-e))*step(0.,gx*.31+gz*.95)*step(.45,length(vec2(gx,gz)));if(tc>0.){float dt=smoothstep(.34,.22,length(fract(vWP.xz/.06)-.5))*nr;alb=mix(alb,vec3(.62,.42,.04)*(.8+.35*dt),tc);rgh=mix(rgh,.6,tc);}}}
 else if(kd<2.5){vec2 g=vWP.xz/vec2(1.2,.6);vec2 f=abs(fract(g)-.5);float j=smoothstep(.49-px,.498,max(f.x,f.y));alb=vec3(.74,.73,.71)*(1.-.2*j*nr);rgh=.9;vec2 e=abs(vWP.xz-lpC(vWP.xz))-vec2(.6,.1);float ok=lpOK(vWP-vec3(0.,.3,0.)),w=max(px*.7,.004),ex=max(e.x,e.y);em=vec3(1.,.97,.91)*6.5*smoothstep(w,-w,ex)*ok;alb*=1.-.45*smoothstep(.045,.035,ex)*ok*nr;}
 else if(kd<3.5){vec2 g=wu/vec2(1.2,.6);vec2 c=floor(g),f=abs(fract(g)-.5);float j=max(smoothstep(.4945-px*.4,.499,f.x),smoothstep(.489-px*.8,.498,f.y));alb=vec3(.66,.645,.61)*(.94+.1*h21(c))*(1.-.35*j*nr);rgh=.34+.2*j;
  // 床からの高さで: 幅木・腰壁・階ごとの色の帯
  float hh=vWP.y-vFl;if(vFl>-50.&&hh<1.32){vec3 zc=vFl>9.?vec3(.05,.36,.40):vFl>2.?vec3(.62,.07,.22):vWP.x>120.?vec3(.45,.22,.09):vec3(.36,.27,.62);float w=px*.6+.001;vec2 g2=vec2(wu.x/.6,hh/.3);vec2 f2=abs(fract(g2)-.5);float j2=max(smoothstep(.49-px,.498,f2.x),smoothstep(.48-px*2.,.496,f2.y));vec3 lo=vec3(.40,.375,.34)*(.88+.22*h21(floor(g2)+7.))*(1.-.35*j2*nr);alb=mix(alb,lo,smoothstep(1.2+w,1.2-w,hh));rgh=mix(.3,rgh,step(1.2,hh));alb=mix(alb,zc,smoothstep(1.2-w,1.2+w,hh)*smoothstep(1.3+w,1.3-w,hh));alb=mix(alb,vec3(.07,.07,.075),smoothstep(.12+w,.12-w,hh));}}
 else if(kd<4.5){float r=fract(wu.y*10.);alb=vec3(.4,.41,.42)*(.72+.4*smoothstep(0.,.5,r)*nr+.2*(1.-nr));rgh=.42;met=.55;}
 else if(kd<5.5){alb=vec3(.05);rgh=.08;em=vec3(.8,.9,1.)*.5;}
 else if(kd<6.5){alb=vec3(.36,.352,.34)*(.85+.25*vn(vWP.xz*9.));rgh=.55;}
 else if(kd<7.5){alb=vec3(.55,.54,.515)*(.93+.1*vn(wu*vec2(3.,7.)));rgh=.4;}
 else alb=vec3(.6,.59,.57);
 diffuseColor.rgb=alb;`,rough:'roughnessFactor=rgh;',metal:'metalnessFactor=met;',normal:'normal=normalize(vNormal)*(gl_FrontFacing?1.:-1.);',emis:'totalEmissiveRadiance=em;'});
// 光る看板 (絵は canvas に書く)
export const sgMat=t=>std({roughness:.9,color:0},{key:'sgn',uniforms:{uSg:{value:t}},vPars:'varying vec2 vS;',vert:'vS=uv;',fPars:'varying vec2 vS;uniform sampler2D uSg;',map:'diffuseColor.rgb=vec3(.01);',emis:'totalEmissiveRadiance=pow(texture2D(uSg,vS).rgb,vec3(2.2))*1.5;'});
// ---- 看板の絵
export const FN='"Hiragino Sans","Yu Gothic UI","Noto Sans JP",sans-serif';
export class Atlas{constructor(w,h,cw,ch){this.c=document.createElement('canvas');this.c.width=w;this.c.height=h;this.g=this.c.getContext('2d');this.g.textBaseline='middle';this.cw=cw;this.ch=ch;this.n=0;this.p=[];this.u=[];this.nn=[];this.i=[];}
 cell(k=1){const per=Math.floor(this.c.width/this.cw);if(k>1&&this.n%per+k>per)this.n+=per-this.n%per;const i=this.n;this.n+=k;return[i%per*this.cw,Math.floor(i/per)*this.ch,this.cw*k,this.ch];}
 // x,y,z: 中心の下端、yaw: 面の向き
 quad(r,x,y,z,yaw,w,h){const rx=Math.cos(yaw),rz=-Math.sin(yaw),o=this.p.length/3,cw=this.c.width,ch=this.c.height;for(const[s,t]of[[-1,0],[1,0],[1,1],[-1,1]]){this.p.push(x+rx*s*w/2,y+t*h,z+rz*s*w/2);this.nn.push(Math.sin(yaw),0,Math.cos(yaw));this.u.push((r[0]+1+(s+1)/2*(r[2]-2))/cw,(r[1]+1+(1-t)*(r[3]-2))/ch);}this.i.push(o,o+1,o+2,o,o+2,o+3);}
 mesh(){const t=new THREE.CanvasTexture(this.c);t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.anisotropy=8;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.nn,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));g.setIndex(this.i);const m=new THREE.Mesh(g,sgMat(t));m.frustumCulled=false;return m;}}
export const arrow=(g,x,y,s,k)=>{const a={'↑':0,'↗':.785,'→':1.571,'↘':2.356,'←':-1.571}[k]||0;g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.moveTo(0,-s);g.lineTo(s*.85,-s*.1);g.lineTo(s*.32,-s*.1);g.lineTo(s*.32,s);g.lineTo(-s*.32,s);g.lineTo(-s*.32,-s*.1);g.lineTo(-s*.85,-s*.1);g.fill();g.restore();};
export const badge=(g,x,y,h,t,bg,fg)=>{g.font=`700 ${h*.72|0}px ${FN}`;const w=Math.max(h*1.25,g.measureText(t).width+h*.5);g.fillStyle=bg;g.beginPath();g.roundRect(x,y-h/2,w,h,h*.16);g.fill();g.fillStyle=fg;g.textAlign='center';g.fillText(t,x+w/2,y+h*.04);g.textAlign='left';return w;};
const LC={'半蔵門線':'#8f76d6','副都心線':'#9c5e31','ハチ公改札':'#7fb83c'};
function way(A,r,L){const g=A.g,[x,y,w,h]=r;g.fillStyle='#14161a';g.fillRect(x,y,w,h);const grp=[];for(const[t,a]of L){let q=grp.find(q=>q.a===a);if(!q)grp.push(q={a,t:[]});q.t.push(t);}const od={'←':0,'↑':1,'↗':1.2,'↘':1.4,'→':2};grp.sort((a,b)=>od[a.a]-od[b.a]);
 const run=(draw,k)=>{let X=x+14;for(const q of grp){if(draw){g.fillStyle='#fff';arrow(g,X+14,y+h/2,14*k,q.a);}X+=36*k;for(const t of q.t){const n=J.t[t][0];if(t<11){g.font=`700 ${30*k|0}px ${FN}`;const bw=Math.max(50*k,g.measureText(n).width+20*k);if(draw)badge(g,X,y+h/2,40*k,n,'#f4c400','#111');X+=bw+7*k;}else{const s=t===11?'JR線':n;g.font=`700 ${28*k|0}px ${FN}`;const tw=g.measureText(s).width;if(draw){g.strokeStyle=LC[n];g.lineWidth=5*k;g.beginPath();g.arc(X+12*k,y+h/2,10*k,0,7);g.stroke();g.fillStyle='#fff';g.fillText(s,X+28*k,y+h/2+1);}X+=tw+40*k;}}X+=16*k;}return X-x;};const k=Math.min(1,(w-8)/run(false,1));run(true,k);}
// ---- 組み立て
export function buildUnder(scene){const n=tri.n;const no=new Int8Array(n*12),ty=new Uint8Array(n*3),af=new Float32Array(n*3),P=tri.pos;for(let i=0;i<n;i++){const o=i*9;const ax=P[o+3]-P[o],ay=P[o+4]-P[o+1],az=P[o+5]-P[o+2],bx=P[o+6]-P[o],by=P[o+7]-P[o+1],bz=P[o+8]-P[o+2];let x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;const l=Math.hypot(x,y,z)||1;for(let k=0;k<3;k++){const q=(i*3+k)*4;no[q]=x/l*127;no[q+1]=y/l*127;no[q+2]=z/l*127;ty[i*3+k]=tri.t[i];}
  // 壁の下の床の高さ (平らな所だけ)
  let f=-99;if(tri.t[i]===3)for(const sd of[1,-1]){if(f>-50)break;x=Math.abs(x)*Math.sign(x)*sd;z=z*sd;const X=(P[o]+P[o+3]+P[o+6])/300+x/l*.3,Z=(P[o+2]+P[o+5]+P[o+8])/300+z/l*.3,Y=Math.min(P[o+1],P[o+4],P[o+7])/100;f=-99;const nd=(a,b)=>{const q=node(a,b,Y,1.2);return q<0?null:F[q];};const f0=nd(X,Z);if(f0!==null&&Math.abs(f0-Y)<1.5){f=f0;for(let k=0;k<3;k++){const f1=nd(P[o+k*3]/100*.8+X*.2+x/l*.25,P[o+k*3+2]/100*.8+Z*.2+z/l*.25);if(f1!==null&&Math.abs(f1-f0)>.1)f=-99;}}}af[i*3]=af[i*3+1]=af[i*3+2]=f;}
 // 同じ面でつながる三角形は床の高さをそろえる
 {const U=new Int32Array(n).map((_,i)=>i),fd=a=>{while(U[a]!==a)a=U[a]=U[U[a]];return a;};const Ek=new Map();for(let i=0;i<n;i++){if(tri.t[i]!==3)continue;const v=[0,1,2].map(k=>P[i*9+k*3]*1e10+P[i*9+k*3+1]*1e5+P[i*9+k*3+2]);for(let k=0;k<3;k++){const a=Math.min(v[k],v[(k+1)%3]),b=Math.max(v[k],v[(k+1)%3]),q=a+'_'+b;const j=Ek.get(q);if(j===undefined)Ek.set(q,i);else{const d=no[i*12]*no[j*12]+no[i*12+1]*no[j*12+1]+no[i*12+2]*no[j*12+2];if(Math.abs(d)>15600)U[fd(i)]=fd(j);}}}
  const Gm=new Map();for(let i=0;i<n;i++)if(tri.t[i]===3){const r=fd(i);let q=Gm.get(r);if(!q)Gm.set(r,q=[]);if(af[i*3]>-50)q.push(af[i*3]);}for(let i=0;i<n;i++)if(tri.t[i]===3){const q=Gm.get(fd(i));const lo=Math.min(...q),hi=Math.max(...q);af[i*3]=af[i*3+1]=af[i*3+2]=q.length&&hi-lo<.12?lo:-99;}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(no,4,true));g.setAttribute('aT',new THREE.BufferAttribute(ty,1));g.setAttribute('aF',new THREE.BufferAttribute(af,1));const me=new THREE.Mesh(g,ugMat());me.scale.setScalar(.01);me.frustumCulled=false;const grp=ug.grp=new THREE.Group();grp.add(me);scene.add(grp);
 // 壁までの距離の絵 (0.5m)
 {const w=NX/2,h=NZ/2,t=new Uint8Array(w*h*4);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const o=(j*w+i)*4;t[o+2]=255;let a=0,b=0,na=0,nb=0,hi=1e9;const L=[];for(const[dx,dz]of[[0,0],[1,0],[0,1],[1,1]]){let s=ix[(j*2+dz)*NX+i*2+dx];if(s<0)continue;const k=K[s];const c=[];for(;s<nc&&K[s]===k;s++)c.push(s);L.push(c);}for(const c of L){a+=D8[c[0]];na++;b+=D8[c.at(-1)];nb++;if(c.length>1)hi=Math.min(hi,F[c.at(-1)]);}if(na){t[o]=a/na;t[o+1]=b/nb;if(hi<1e9)t[o+2]=clamp(hi/18*255,0,254);}t[o+3]=255;}
  const T=new THREE.DataTexture(t,w,h,THREE.RGBAFormat,THREE.UnsignedByteType);T.minFilter=T.magFilter=THREE.LinearFilter;T.needsUpdate=true;G.uUG.value=T;}
 // 明かり (什器・人)
 for(const s of[21,22,23]){ind.slot[s]={res:1};}G.uRc.value[23].set(3.1,2.98,2.76,0);G.uRa.value[23].set(0,-20,-1000,60);G.uRn.value[23].set(0,-1,0,1e4);
 const L=[],r=rng(77),b=new MB();const A=new Atlas(2048,2560,512,64);
 // 案内板
 for(const[x,y,z,a,w,fa,fb]of J.s){const ww=Math.min(3.2,w*.86),hh=ww/8;const y0=y-.06-Math.max(.4,hh);b.box(ww+.06,hh+.06,.1,x,y0-.03,z,C(0x24262a),[.5,.3,0,KD.metal],{f:'fblrtd',ry:-a});for(const s of[-1,1])b.box(.03,.5,.03,x+Math.cos(a)*s*ww*.4,y0+hh,z+Math.sin(a)*s*ww*.4,C(0x8c8f93),[.4,.7,0,KD.metal],{});for(const[f,s]of[[fa,1],[fb,-1]]){const c=A.cell();way(A,c,f);if(!f.length)continue;const dx=-Math.sin(a)*s,dz=Math.cos(a)*s;A.quad(c,x-dx*.056,y0,z-dz*.056,Math.atan2(-dx,-dz),ww,hh);}}
 // 広告と自動販売機
 J.p.forEach(([x,y,z,yaw],i)=>{const sx=Math.sin(yaw),sz=Math.cos(yaw);if(i%9===4){const t=TPL['vend2'+(i%2)];for(const s of[-.5,.5]){L.push({T:t,x:x+sx*.38+sz*s,y,z:z+sz*.38-sx*s,ry:yaw,seed:r()});}solid(x+sx*.38,z+sz*.38,yaw,2,.74,y-.2,y+1.85);}else L.push({T:TPL['poster'+(i%6)],x,y:y+.78,z,ry:yaw,sx:2,sy:2,em:7,seed:r()});});
 // 行き止まりのシャッター
 for(const[x,y,z,yaw,w,h]of J.h)b.box(w+.1,h+.1,.05,x+Math.sin(yaw)*.02,y-.05,z+Math.cos(yaw)*.02,C(0x9a9da0),[.4,.55,0,KD.metal],{f:'fblr',ry:yaw});
 // 元のデータで壁が抜けている床の端をふさぐ
 for(const[x0,z0,x1,z1,y0,y1]of J.w){const l=Math.hypot(x1-x0,z1-z0);b.box(l+.06,y1-y0,.06,(x0+x1)/2,y0,(z0+z1)/2,C(0xd3d0c8),[.36,0,0,KD.tile],{f:'fb',ry:Math.atan2(-(z1-z0),x1-x0),ao:.95});}
 // 改札 (副都心線の南側は、ホームへの階段をよけて少し東に置く)
 for(const q of J.g)if(Math.hypot(q[0]-207.8,q[2]-90.18)<1){q[0]=212.3;q[2]=92.2;q[4]=9.9;}
 J.g.forEach(([x,y,z,a,w],i)=>gateRow(b,A,x,y,z,a,w,i<2?'半蔵門線・田園都市線':'副都心線・東横線'));
 L.push({T:b.done(),x:0,y:0,z:0});const m=new THREE.Mesh(merge(L,23),ind.mat);m.frustumCulled=false;grp.add(m);
 // 地上の出入口
 const bo=new MB(),gl=[];buildExits(bo,A,gl);const o=new THREE.Mesh(merge([{T:bo.done(),x:0,y:0,z:0}],22),ind.mout);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;scene.add(o);
 {const p=[],q=[],ii=[];for(const[a,c,y0,y1]of gl){const i=p.length/3,nx=-(c[1]-a[1]),nz=c[0]-a[0],l=Math.hypot(nx,nz);p.push(a[0],y0,a[1],c[0],y0,c[1],c[0],y1,c[1],a[0],y1,a[1]);for(let k=0;k<4;k++)q.push(nx/l,0,nz/l);ii.push(i,i+1,i+2,i,i+2,i+3);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(q,3));g.setIndex(ii);const m=new THREE.Mesh(g,ind.glass);m.renderOrder=60;m.frustumCulled=false;scene.add(m);}
 const sg=A.mesh();scene.add(sg);me.renderOrder=m.renderOrder=6;sg.renderOrder=5;
 const go=()=>{UR.set(J.n,J.e,(x,z,y)=>{const n=node(x,z,y,.45);return n<0?null:F[n];},b=>{const n=node(J.n[b*3],J.n[b*3+2],J.n[b*3+1]+.2,.4);return n<0?0:clamp(D8[n]/20-.6,0,1.5);});ug.J=J;ug.adj=UR.adj;};go();
 ug.trim=f=>{const n=J.n,e=[];for(let i=0;i<J.e.length;i+=2){const a=J.e[i]*3,b=J.e[i+1]*3;if(!f(n[a],n[a+1],n[a+2],n[b],n[b+1],n[b+2]))e.push(J.e[i],J.e[i+1]);}const c=J.e.length-e.length;J.e=e;go();return c/2;};}
// 改札の列: 中心・床・横の向き・幅
export function gateRow(b,A,x,y,z,a,w,name){const cx=Math.cos(a),cz=Math.sin(a),ry=-a;const n=Math.max(2,Math.floor((w-.5)/.8));const wd=n*.8+.2;const T0=C(0xc9ccd0),D0=C(0x2a2d31);for(let i=0;i<=n;i++){const u=-wd/2+.1+i*.8,X=x+cx*u,Z=z+cz*u;b.box(.2,.95,1.6,X,y,Z,T0,[.3,.75,0,KD.metal],{ry});b.box(.21,.06,1.62,X,y+.95,Z,D0,[.35,.2,0,0],{ry});for(const s of[-1,1]){const px=X-cz*s*.55,pz=Z+cx*s*.55;b.cyl(.075,.075,.014,px,y+1.01,pz,14,C(0x59b8ff),[.4,0,2.4,0]);b.box(.1,.1,.012,X-cz*s*.806,y+.72,Z+cx*s*.806,s>0?C(0x46e08a):C(0xff5a4a),[.4,0,2.2,0],{ry,f:'fb'});}solid(X,Z,ry,.2,1.6,y-.2,y+1.02);}
 // 脇のガラス柵
 for(const s of[-1,1]){const g=(w-wd)/2;if(g<.1)continue;const u=s*(wd/2+g/2);b.box(g,1.05,.05,x+cx*u,y,z+cz*u,C(0x9fb0b6),[.15,.2,0,0],{ry});solid(x+cx*u,z+cz*u,ry,g+.1,.12,y-.2,y+1.05);}
 if(A&&name)for(const s of[1,-1]){const c=A.cell(),g=A.g;g.fillStyle='#14161a';g.fillRect(...c);let X=c[0]+16;X+=badge(g,X,c[1]+32,42,'改札','#2f9e4f','#fff')+16;g.font=`700 32px ${FN}`;g.fillStyle='#fff';g.fillText(name,X,c[1]+33);const dx=-Math.sin(a)*s,dz=Math.cos(a)*s;const W0=Math.min(3.6,w*.9);A.quad(c,x-dx*.07,y+2.28,z-dz*.07,Math.atan2(-dx,-dz),W0,W0/8);}
 if(A&&name)b.box(Math.min(3.66,w*.92),.5,.12,x,y+2.255,z,C(0x24262a),[.5,.3,0,KD.metal],{f:'fblrtd',ry});
 ug.gates.push({x,z,y,nx:-cz,nz:cx,cx,cz,w:wd/2,s:0});}
// 地上の出入口: 囲い・屋根・表示
export function buildExits(b,A,gl){for(const e of EXITS){const ry=Math.atan2(e.fx,e.fz),c=Math.cos(ry),s=Math.sin(ry);const at=(x,z)=>[e.x+x*c+z*s,e.z-x*s+z*c];let y=1e9,ym=-1e9;for(const[u,v]of[[-1,-1],[1,-1],[1,1],[-1,1],[0,1]]){const q=at(u*e.W/2,v*e.L/2),h=heightAt(...q);y=Math.min(y,h);ym=Math.max(ym,h);}
  const bx=(w,h,d,X,Y,Z,col,mt,o={})=>{const q=at(X,Z);b.box(w,h,d,q[0],y+Y,q[1],col,mt,{...o,ry});};const st=C(0xb9b6ae),MT=[.7,0,0,KD.stone],SM=[.35,.7,0,KD.metal],dk=C(0x3c4045);const w=e.W/2,l=e.L/2,H=ym-y+1.05;
  for(const k of[-1,1]){bx(.18,H+3,e.L+.2,k*(w+.09),-3,-.1,st,MT);bx(.22,.05,e.L+.24,k*(w+.09),H,-.1,C(0xc4c7ca),SM);const q=at(k*(w+.09),-.1);solid(q[0],q[1],ry,.2,e.L+.2,y-3,y+H+(e.roof?1.4:.05));}
  let bk=0;for(let X=-w+.2;X<=w-.2;X+=.25)for(const Z of[-l-.15,-l-.4]){const q=at(X,Z);let k=node(q[0],q[1],y-.6,0);if(k<0)k=cel(...q);let c=Ce[k];if(c>98&&F[k]<y-1)c=F[k]+2.4;if(c<98&&c>y-3)bk=bk?Math.max(bk,c):c;}bk=bk?bk-y+.02:-3;bx(e.W+.36,H-bk,.18,0,bk,-l-.09,st,MT,{f:'fblrtd'});bx(e.W+.4,.05,.22,0,H,-l-.09,C(0xc4c7ca),SM);{const q=at(0,-l-.09);solid(q[0],q[1],ry,e.W+.36,.2,y+bk,y+H+(e.roof?1.4:.05));}
  // 入口の段 (地面との差を埋める)
  {const h=Math.max(...[-w,0,w].map(X=>heightAt(...at(X,l+.3))))-y;bx(e.W,.6,.5,0,h-.57,l+.12,st,MT,{f:'fblrt'});}
  if(e.roof){const R=H+1.75;for(const X of[-w-.09,w+.09])for(const Z of[-l,l-.1])bx(.1,R-H,.1,X,H,Z,dk,SM);bx(e.W+1,.16,e.L+1.5,0,R,.3,dk,[.7,.1,0,0],{f:'fblrt'});bx(e.W+.96,.02,e.L+1.46,0,R-.004,.3,C(0xdad8d2),[.85,0,.1,0],{f:'d'});bx(e.W*.7,.03,.1,0,R-.03,.2,C(0xfff4e0),[.5,0,7,0],{f:'fblrd'});
   for(const k of[-1,1]){const p=[at(k*(w+.09),-l),at(k*(w+.09),l-.1)];gl.push([p[0],p[1],y+H+.05,y+R]);}gl.push([at(-w-.09,-l-.09),at(w+.09,-l-.09),y+H+.05,y+R]);
   if(A){const ww=Math.min(3.2,e.W+.9);for(const[z,f]of[[l+1.03,0],[-l-.47,Math.PI]]){const q=at(0,z);const c0=A.cell(),g=A.g;g.fillStyle='#14161a';g.fillRect(...c0);let X=c0[0]+14;X+=badge(g,X,c0[1]+32,48,e.n,'#f4c400','#111')+18;g.font=`700 34px ${FN}`;g.fillStyle='#fff';g.fillText('渋谷駅',X,c0[1]+33);X+=122;g.font=`600 20px ${FN}`;g.fillStyle='#c8ccd2';g.fillText('Shibuya Sta.',X,c0[1]+34);const fx=Math.sin(ry+f),fz=Math.cos(ry+f);bx(ww+.06,ww/8+.06,.08,0,R-ww/8-.02,z,C(0x24262a),SM,{f:'fblrtd'});A.quad(c0,q[0]+fx*.045,y+R-ww/8+.01,q[1]+fz*.045,ry+f,ww,ww/8);}}}
  else if(A&&e.n){const q=at(-w-.09,l-.3);const c0=A.cell(),g=A.g;g.fillStyle='#14161a';g.fillRect(...c0);badge(g,c0[0]+12,c0[1]+32,48,e.n,'#f4c400','#111');g.font=`700 32px ${FN}`;g.fillStyle='#fff';g.fillText('渋谷駅 地下',c0[0]+150,c0[1]+33);bx(.08,2.4,.08,-w-.09,0,l-.3,dk,SM);b.box(2.06,.31,.08,q[0],y+2.35,q[1],C(0x24262a),SM,{f:'fblrtd',ry});A.quad(c0,q[0]+Math.sin(ry)*.045,y+2.38,q[1]+Math.cos(ry)*.045,ry,2,.25);}}}
// ---- 駅の中を歩く人: 控えの人数から借りる。R.n = 点, R.adj = つながり, R.fl = 床の高さ, R.wd = 横へずれてよい幅
export function region(){const R={ug:1,si:23,li:0,q:{f:0,B:{}},npc:[],n:null,adj:null,full:false};const N=(i,k)=>R.n[i*3+k];
 R.set=(n,e,fl,wd)=>{R.n=n;R.fl=fl;R.wd=wd;R.adj=Array.from({length:n.length/3},()=>[]);for(let i=0;i<e.length;i+=2){R.adj[e[i]].push(e[i+1]);R.adj[e[i+1]].push(e[i]);}};
 const off=p=>{const m=R.wd(p.b);p.ox=(Math.random()*2-1)*m;p.oz=(Math.random()*2-1)*m;};
 const aim=p=>{const L=R.adj[p.a];p.b=L[Math.floor(Math.random()*L.length)];p.dx=N(p.b,0)-p.x;p.dz=N(p.b,2)-p.z;off(p);};
 const near1=p=>{let b=0,bd=1e9;for(let i=0;i<R.adj.length;i++){if(!R.adj[i].length)continue;const d=Math.hypot(N(i,0)-p.x,N(i,2)-p.z)+Math.abs(N(i,1)-p.y)*4;if(d<bd){bd=d;b=i;}}return b;};
 const mk=()=>{crowd.res--;const p=crowd.mk(crowd.list.length);p.in=R;p.xt=1;p.st=0;p.li=R.li;const w=['walk','walk2','walk3'][Math.floor(Math.random()*3)];p.wk=w;p.sp=CL[w].sp*PD.h.vars[p.vr].leg*p.s;R.npc.push(p);crowd.list.push(p);return p;};
 R.born=(pl,far,spot,okf)=>{if(crowd.res<=0||crowd.list.length>crowd.max+260)return;const s=spot&&spot(R.npc.length);if(s){const[x,y,z,yaw,k]=s;const d=Math.hypot(x-pl.x,z-pl.z);if(d<75&&(d>4||!far)&&(!okf||okf(s))&&!R.npc.some(o=>Math.hypot(o.x-x,o.z-z)<.55&&Math.abs(o.y-y)<1)){const p=mk();p.x=x;p.y=y;p.z=z;p.yaw=yaw+(k==='wait'?(Math.random()-.5)*.5:0);p.hold=k;p.cl=p.c0=k==='sit'?(Math.random()<.5?'sit':'sit2'):Math.random()<.3?'idle2':'idle';p.wk=p.wk||'walk';return;}}
  for(let t=0;t<14;t++){const a=Math.floor(Math.random()*R.adj.length);const d=Math.hypot(N(a,0)-pl.x,N(a,2)-pl.z)+Math.abs(N(a,1)-pl.y)*1.5;if(d>72||d<(far?28:5)||!R.adj[a].length)continue;if(okf&&!okf([N(a,0),N(a,1),N(a,2)]))continue;const p=mk();p.a=a;p.x=N(a,0);p.y=N(a,1);p.z=N(a,2);aim(p);p.yaw=Math.atan2(p.dx,p.dz);p.cl=p.c0=p.wk;return;}};
 R.go=(p,dt,to)=>{p.f+=dt*30;if(p.st>=4){p.tm-=dt;if(p.tm<0){p.st=1;p.pan=6;p.rs=4;to(p,'run2',.3);}return;}const run=p.st===1;if(p.hold){if(!run)return;p.hold=null;p.a=near1(p);p.b=p.a;p.dx=p.x-p.tx;p.dz=p.z-p.tz;p.ox=p.oz=0;}
  if(run){p.pan-=dt;if(p.pan<=0){p.st=0;to(p,p.wk,.3);}}
  const X=N(p.b,0)+p.ox,Z=N(p.b,2)+p.oz;let dx=X-p.x,dz=Z-p.z,l=Math.hypot(dx,dz);const s=(run?p.rs||4:p.sp)*dt;if(l<.45||l<s){const b=p.b;let best=-1,bs=-99;const D=Math.hypot(p.dx,p.dz)||1;for(const c of R.adj[b]){if(c===p.a&&R.adj[b].length>1)continue;const ex=N(c,0)-N(b,0),ez=N(c,2)-N(b,2),L=Math.hypot(ex,ez)||1;const q=run?(Math.hypot(N(c,0)-p.tx,N(c,2)-p.tz)-Math.hypot(p.x-p.tx,p.z-p.tz))/L*2+Math.random():(ex*p.dx+ez*p.dz)/L/D*1.6+Math.random()*1.2;if(q>bs){bs=q;best=c;}}if(best<0)best=p.a;p.a=b;p.b=best;p.dx=N(best,0)-N(b,0);p.dz=N(best,2)-N(b,2);off(p);return;}
  const a=Math.atan2(dx,dz)-p.yaw;p.yaw+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*6);let nx=p.x+dx/l*s,nz=p.z+dz/l*s;const pl=ug.pl;if(pl){const mx=nx-pl.x,mz=nz-pl.z,m=Math.hypot(mx,mz);if(m<.75&&Math.abs(pl.y-p.y)<1.5&&m>.01){nx+=mx/m*(.75-m);nz+=mz/m*(.75-m);}}
  const f=R.fl(nx,nz,p.y+.3);if(f===null){p.ox=p.oz=0;p.bk2=(p.bk2||0)+dt;if(p.bk2>.8){p.x+=dx/l*s;p.z+=dz/l*s;}return;}p.bk2=0;p.x=nx;p.z=nz;p.y=damp(p.y,f,14,dt);};
 R.step=(dt,p,near,want,spot,okf)=>{for(let i=R.npc.length-1;i>=0;i--){const q=R.npc[i];if(q.in!==R||q.out||q.gone){R.npc.splice(i,1);continue;}if(!near||Math.hypot(q.x-p.x,q.z-p.z)>95){q.in=null;q.gone=1;R.npc.splice(i,1);}}
  if(want<R.npc.length*.5)R.full=false;for(let k=0;k<4&&R.npc.length<want;k++)R.born(p,R.full,spot,okf);if(!want)R.full=false;else if(R.npc.length>=want-2)R.full=true;};
 return R;}
const UR=region();UR.li=48;ug.npc=UR.npc;W.ugStep=(p,dt,to)=>p.in.go(p,dt,to);
// ---- 進行
export function stepUnder(dt,pl,day){const p=pl.pos;ug.pl=p;const n=node(p.x,p.z,p.y+.3,.6),gy=heightAt(p.x,p.z);const mn=ug.at?ug.at(p):null;const fy=n>=0?F[n]:p.y<gy-1.2?W.sf(p.x,p.y+.3,p.z,.6):null;const act=(fy!==null||mn)&&p.y<gy-.35&&!W.cur;W.low=act?mn||'渋谷駅 '+(fy>7?'B1F':fy>3.2?'B2F':'B3F'):null;let d=1e9;for(const e of EXITS)d=Math.min(d,Math.hypot(e.x-p.x,e.z-p.z));ug.near=act||d<75&&p.y<gy+60;ug.grp.visible=act||d<260;G.uUD.value=day;if(act)G.uInL.value.set(3.1,2.98,2.76,1);
 UR.step(dt,p,ug.near,act?mn?0:p.y<7?80:105:d<38&&p.y<gy+8?45:0);
 for(const g of ug.gates){const dx=p.x-g.x,dz=p.z-g.z;const s=dx*g.nx+dz*g.nz,u=dx*g.cx+dz*g.cz;const on=Math.abs(p.y-g.y)<1&&Math.abs(u)<g.w&&Math.abs(s)<1.4;const q=Math.sign(s);if(on&&g.s&&q!==g.s&&ug.on.gate)ug.on.gate();g.s=on?q:0;}}
