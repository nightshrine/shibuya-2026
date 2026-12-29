// JR 渋谷駅 (地上): 高架・ホーム 2 本・改札階。ホームの長さと階段の位置は OpenStreetMap、線路は実際の並び。内装は想像
import * as THREE from 'three';import {W,heightAt,solidAt,floorAt} from './world.js';import {clamp,lerp,rng} from './util.js';import {G,std} from './shade.js';import {MB,TPL,K as KD,C,merge} from './interior.js';import {infra,railY} from './infra.js';import {ug,UGP,solid,punch,Atlas,gateRow,badge,arrow,FN,region} from './under.js';import {crowd,fling} from './people.js';import {ind} from './indoor.js';import {mkL} from './props.js';import {rubble,dust,glass} from './fx.js';import {snd} from './sound.js';import {shakeAt} from './cam.js';
const V=THREE.Vector3,Z0=18,Z1=312,SL=16,NS=Math.ceil((Z1-Z0)/SL);
// 駅前広場の植え込み (木は world.js で足す)
export const PLZ=W.plz;
export const stn={sec:[],on:false,near:false};
// ---- 線路の位置 (z ごとの x)
const NT=(Z1-Z0+20)*2,T=[];const tab=(a,z)=>{const f=clamp((z-Z0+10)*2,0,NT-1.001),i=f|0;return a[i]+(a[i+1]-a[i])*(f-i);};
let XW,XE,FW,FE;const P=[];// P: ホーム
const CZ=72;// 改札階の南の端
const py=z=>railY(z)+1.1;
export const fy=(x,z)=>{const t=clamp((x-tab(XW,z))/(tab(XE,z)-tab(XW,z)),0,1);return lerp(tab(FW,z),tab(FE,z),t);};
// 階段: 下の端 → 上の端
const ST=[{z0:37,z1:54,hw:1.8,c:z=>67+(z-37)*2.5/17},{z0:50,z1:65,hw:1.6,c:z=>(tab(P[1].l,z)+tab(P[1].r,z))/2}];
const ramp=(s,z)=>{const t=clamp((z-s.z0)/(s.z1-s.z0),0,1);return lerp(fy(s.c(s.z0),s.z0),py(s.z1),t);};
const sec=z=>stn.sec[clamp(Math.floor((z-Z0)/SL),0,NS-1)];
const PH=3.35;
// ---- 当たり判定
ug.xs=(x,y,z)=>{if(!XW||z<Z0+.3||z>Z1||y<12||y>27.4||x<50||x>216)return 0;const wl=tab(XW,z),wr=tab(XE,z);if(x<wl-1||x>wr+1)return 0;const q=sec(z);if(q.gone)return 0;const ry=railY(z);
 for(const s of ST)if(z>s.z0&&z<s.z1){const d=Math.abs(x-s.c(z));if(d<s.hw+.14){const r=ramp(s,z);if(y<r-.45)return y>fy(x,z)-1?2:0;if(d>s.hw-.04)return y<Math.max(r+1.05,Math.min(20,r+3))||y>18.9&&y<20?2:1;return 1;}}
 for(const p of P)if(z>p.z0&&z<p.z1){const l=tab(p.l,z),r=tab(p.r,z);if(x>l&&x<r){const Y=ry+1.1;if(y<Y-.45&&y>ry-1.4)return 2;if(y>=Y-.45&&y<Y+1.35&&(x-l<.36||r-x<.36))return 2;}}
 for(const r of stn.roof)if(z>r.z0&&z<r.z1){const Y=py(z)+PH;if(y>Y&&y<Y+.24&&x>tab(r.p.l,z)&&x<tab(r.p.r,z))return 2;}
 if(z<CZ+.3){if(y>18.9&&y<20)return 2;if(y>fy(x,z)-.4&&y<18.9){if(z>CZ-.1||z<Z0+1.1)return 2;return 1;}}
 return 0;};
const flo=(x,z,up)=>{if(!XW||z<Z0||z>Z1||x<50||x>216)return null;const wl=tab(XW,z),wr=tab(XE,z);if(x<wl-.4||x>wr+.4)return null;const q=sec(z);if(q.gone)return null;let b=null;const t=v=>{if(v<=up&&(b===null||v>b))b=v;};
 for(const s of ST)if(z>s.z0&&z<s.z1&&Math.abs(x-s.c(z))<s.hw+.1){t(ramp(s,z));return b;}
 for(const p of P)if(z>p.z0&&z<p.z1&&x>tab(p.l,z)&&x<tab(p.r,z))t(py(z));for(const r of stn.roof)if(z>r.z0&&z<r.z1&&x>tab(r.p.l,z)&&x<tab(r.p.r,z))t(py(z)+PH+.24);if(z<CZ+.2&&z>Z0)t(20);return b;};
ug.fl.push((x,y,z,up)=>{if(!XW||z<Z0||z>CZ+.2||x<50||x>112)return null;if(x<tab(XW,z)-.2||x>tab(XE,z)+.2)return null;const f=fy(x,z);return f<=y+up&&y>f-1.6?f:null;});
// ---- 形の道具
const TL=C(0xd9d6cf),WH=C(0xe6e5e1),SV=C(0xb9bdc1),DK=C(0x34383d),CO=C(0x8b8984),NAVY=C(0x1c3454),YL=C(0xd9a514);
const mTile=[.3,0,0,KD.tile],mMet=[.35,.7,0,KD.metal],mPl=[.6,0,0,0],mCo=[.85,0,0,KD.stone],mCe=[.8,0,0,KD.ceil];
function strip(k,xa,xb,y,z0,z1,col,mt,up=1,o={}){for(let z=z0;z<z1-.01;){let e=Math.min(z1,z+(o.dz||4));const n=Z0+SL*(Math.floor((z-Z0)/SL+1e-6)+1);if(e>n)e=n;const b=sec((z+e)/2)[k];const p=(f,q)=>[f(q),typeof y==='function'?y(q,f(q)):y,q];const uv=q=>[q[0],q[2]];const A=p(xa,z),B=p(xb,z),D=p(xb,e),E=p(xa,e);const Q=up>0?[E,D,B,A]:[A,B,D,E];b.quad(...Q,[0,up,0],col,mt,Q.map(uv),o.s||0,o.ao||[1,1,1,1]);z=e;}}
// 線路に沿った縦の面。sd: -1 = 西向き, 1 = 東向き
function side(k,x,y0,y1,z0,z1,sd,col,mt,o={}){const f=(y,q)=>typeof y==='function'?y(q):y;for(let z=z0;z<z1-.01;){let e=Math.min(z1,z+(o.dz||4));const n=Z0+SL*(Math.floor((z-Z0)/SL+1e-6)+1);if(e>n)e=n;const b=sec((z+e)/2)[k];const a=x(z),c=x(e),dx=c-a,dz=e-z,l=Math.hypot(dx,dz),N=[sd*dz/l,0,-sd*dx/l];const A=[a,f(y0,z),z],B=[c,f(y0,e),e],D=[c,f(y1,e),e],E=[a,f(y1,z),z];const Q=sd<0?[A,B,D,E]:[B,A,E,D];b.quad(...Q,N,col,mt,Q.map(q=>[q[2]*l/dz,q[1]]),o.s||0,o.ao||[1,1,1,1]);z=e;}}
const slope=(a,z)=>Math.atan2(tab(a,z+1)-tab(a,z-1),2);
const box=(k,w,h,d,x,y,z,col,mt,o={})=>sec(z)[k].box(w,h,d,x,y,z,col,mt,{f:'fblrtd',...o});
const tpl=(k,n,x,y,z,ry=0,o={})=>{const t=TPL[n]||TPL[n+'0'];sec(z)[k==='i'?'Li':'Lo'].push({T:t,x,y,z,ry,seed:stn.r(),...o});return t;};
let A;const CC={};const G0=(r,bg='#14161a')=>{A.g.fillStyle=bg;A.g.fillRect(...r);};
const at=(k,fn)=>{const i0=A.i.length;fn();A.tag.push([k,i0,A.i.length]);};
// 吊り看板 (両面)。parts: ['←','文字',['1','#色']…]
function hang(k,x,y,z,yaw,w,A1,A2){const h=w/8;box(k,w+.08,h+.08,.1,x,y-.04,z,DK,mMet,{ry:yaw});at(sec(z),()=>{for(const[p,f]of[[A1,0],[A2,Math.PI]]){if(!p)continue;const key=JSON.stringify([p,w>3.9]);if(CC[key]){A.quad(CC[key],x+Math.sin(yaw+f)*.056,y,z+Math.cos(yaw+f)*.056,yaw+f,w,h);continue;}const r=CC[key]=A.cell();G0(r);const g=A.g;const run=(dr,s)=>{let X=r[0]+14;const cy=r[1]+32;for(const q of p){if(Array.isArray(q)){if(q[2]){if(dr){g.fillStyle=q[1];g.beginPath();g.arc(X+14*s,cy,13*s,0,7);g.fill();}X+=36*s;continue;}g.font=`700 ${30*s}px ${FN}`;const bw=Math.max(50*s,g.measureText(q[0]).width+20*s);if(dr)badge(g,X,cy,42*s,q[0],q[1],q[3]||'#fff');X+=bw+12*s;}else if('←→↑↗↘'.includes(q)){if(dr){g.fillStyle='#fff';arrow(g,X+15*s,cy,14*s,q);}X+=40*s;}else{g.font=`700 ${29*s}px ${FN}`;if(dr){g.fillStyle='#fff';g.fillText(q,X,cy+1);}X+=g.measureText(q).width+16*s;}}return X-r[0];};const s=Math.min(1,500/run(false,1));run(true,s);A.quad(r,x+Math.sin(yaw+f)*.056,y,z+Math.cos(yaw+f)*.056,yaw+f,w,h);}});}
// ---- 組み立て
export function buildStation(scene){stn.r=rng(4021);const tr=infra.tr;const X=(k,z)=>{const t=tr[k];for(let i=1;i<t.length;i++)if(t[i][1]>=z){const a=t[i-1],b=t[i];return a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]);}return 0;};for(let k=0;k<4;k++){T[k]=new Float32Array(NT);for(let i=0;i<NT;i++)T[k][i]=X(k,Z0-10+i/2);
  // 折れ線の角をなめらかにする
  const o=T[k].slice();for(let i=6;i<NT-6;i++){let s=0;for(let j=-6;j<=6;j++)s+=o[i+j];T[k][i]=s/13;}}
 const sh=(k,d)=>T[k].map((v,i)=>{const j=clamp(i,1,NT-2),m=T[k][j+1]-T[k][j-1];return v+d*Math.sqrt(1+m*m);});
 P.push({l:sh(0,1.62),r:sh(1,-1.62),z0:54,z1:255,k:[0,1],n:['1','2']},{l:sh(2,1.62),r:sh(3,-1.62),z0:27,z1:309,k:[2,3],n:['3','4']});const xw=sh(0,-3.4),xe=sh(3,3.4);XW=xw;XE=xe;
 stn.roof=[{p:P[0],z0:35.5,z1:250},{p:P[1],z0:28,z1:300}];
 {const f=(a,s)=>{const q=[18,45,73].map(z=>heightAt(tab(a,z)+s,z)+.03);return a.map((_,i)=>{const z=Z0-10+i/2;return z<45?lerp(q[0],q[1],clamp((z-18)/27,0,1)):lerp(q[1],q[2],clamp((z-45)/28,0,1));});};FW=f(xw,-.8);FE=f(xe,.8);}
 punch((x,z)=>z>Z0+.2&&z<CZ+.1&&x>tab(xw,z)-.05&&x<tab(xe,z)+.05,55,106,Z0,CZ+1);
 for(let i=0;i<NS;i++)stn.sec.push({i,z0:Z0+i*SL,z1:Z0+(i+1)*SL,i_:0,o:new MB(),in:new MB(),Li:[],Lo:[],gone:false,hp:0,ms:[]});
 A=new Atlas(1024,1536,512,64);A.tag=[];const w=a=>z=>tab(a,z),off=(a,d)=>z=>tab(a,z)+d;const base=new MB();
 // 改札階: 床・天井・壁
 {const hold=stn.sec.map(s=>s.in);stn.sec.forEach(s=>s.in=base);strip('in',w(xw),w(xe),(z,x)=>fy(x,z),Z0+.2,CZ,C(0xb7b3aa),[.24,0,0,KD.tile],1,{dz:2});stn.sec.forEach((s,i)=>s.in=hold[i]);}
 const holes=z=>ST.filter(s=>z>=s.z0-.01&&z<=s.z1+.01).map(s=>[s.c(z)-s.hw,s.c(z)+s.hw]).sort((a,b)=>a[0]-b[0]);const cuts=[Z0+.2,37,50,54,65,CZ];
 for(let i=0;i+1<cuts.length;i++){const a=cuts[i],b=cuts[i+1],m=(a+b)/2;const E=[w(xw)];for(const s of ST)if(m>s.z0&&m<s.z1)E.push(z=>s.c(z)-s.hw,z=>s.c(z)+s.hw);E.push(w(xe));for(let j=0;j<E.length;j+=2){strip('in',E[j],E[j+1],18.9,a,b,WH,mCe,-1);strip('o',E[j],E[j+1],20,a,b,CO,mCo,1);}}
 {const wall=(z,f)=>{const a=tab(xw,z),b=tab(xe,z),n=9;for(let i=0;i<n;i++){const x0=lerp(a,b,i/n),x1=lerp(a,b,(i+1)/n);const y=Math.min(fy(x0,z),fy(x1,z))-.4;sec(clamp(z,Z0,CZ-.5)).in.quad(f>0?[x0,y,z]:[x1,y,z],f>0?[x1,y,z]:[x0,y,z],f>0?[x1,18.9,z]:[x0,18.9,z],f>0?[x0,18.9,z]:[x1,18.9,z],[0,0,f],TL,mTile,[[x0,y],[x1,y],[x1,18.9],[x0,18.9]]);}};wall(Z0+1.05,1);wall(CZ-.12,-1);
  // 南の外側の壁
  const z=CZ+.3,a=tab(xw,z),b=tab(xe,z);sec(CZ-1).o.quad([a,13,z],[b,13,z],[b,20,z],[a,20,z],[0,0,1],CO,mCo,[[a,13],[b,13],[b,20],[a,20]]);}
 // 柱
 for(const z of[23,29.5,36,43,56,62.5,69])for(let k=0;k<4;k++){const x=tab(T[k],z)+(k===1?-.4:k===2?.4:0);if(ST.some(s=>z>s.z0-1&&z<s.z1+.5&&Math.abs(x-s.c(z))<s.hw+.8))continue;const y=fy(x,z);box('in',.78,18.9-y,.78,x,y,z,TL,mTile,{f:'fblr'});box('in',.84,.25,.84,x,y,z,DK,mMet,{f:'fblrt'});solid(x,z,0,.8,.8,y-1,18.9,{sec:sec(z)});if((k+z|0)%2)for(const s of[-1,1])tpl('i','poster',x,y+.95,z+s*.4,s>0?0:Math.PI,{sx:1.05,sy:1.05,em:5});}
 // 照明 (映り込みの格子に合わせる)
 {const x0=tab(xw,45),z0=20;G.uRc.value[21].set(3.3,3.2,3.0,0);G.uRa.value[21].set(x0,15.1,z0,3.8);G.uRn.value[21].set(-1,0,0,60);for(let i=-1;i<22;i++)for(let j=-2;j<22;j++){const z=z0+1.2+i*2.4,x=x0+1+j*2;if(z<Z0+2||z>CZ-1||x<tab(xw,z)+.6||x>tab(xe,z)-.6||(i+j)%2)continue;if(ST.some(s=>z>s.z0-.8&&z<s.z1+.8&&Math.abs(x-s.c(z))<s.hw+.6))continue;tpl('i','lpanel',x,18.9,z,Math.PI/2);}}
 // 東西の正面: 柱・はり・ガラスの壁・ひさし・駅名
 for(const[a,sd,nm]of[[xw,-1,'ハチ公改札'],[xe,1,'東口']]){const ex=d=>z=>tab(a,z)+sd*d;for(const z of[19,27,35,43,51,59,67,71.6]){const x=tab(a,z)-sd*.3;const y=fy(x,z)-.4;box('o',.7,20-y,.7,x,y,z,SV,mMet,{ry:slope(a,z)});solid(x,z,0,.72,.72,y,20,{sec:sec(z)});}
  side('o',ex(.05),18.5,22,Z0+.2,CZ,sd,C(0xc9ccce),[.4,.5,0,KD.metal]);strip('o',sd<0?ex(.05):ex(-.5),sd<0?ex(-.5):ex(.05),18.5,Z0+.2,CZ,WH,mPl,-1);side('in',ex(-.5),18.5,18.92,Z0+.2,CZ,-sd,WH,mPl);side('o',ex(-.12),20,22,Z0+.2,CZ,-sd,CO,mCo);strip('o',sd<0?ex(.05):ex(-.12),sd<0?ex(-.12):ex(.05),22,Z0+.2,CZ,SV,mMet,1);
  for(let z=Z0+1;z<CZ;z+=3.2){const x=tab(a,z);box('o',.1,2.7,.14,x,22,z,DK,mMet,{ry:slope(a,z)});stn.gl.push([[tab(a,z),z],[tab(a,Math.min(CZ,z+3.2)),Math.min(CZ,z+3.2)],22.02,24.6]);}side('o',ex(.06),24.6,24.78,Z0+1,CZ,sd,DK,mMet);side('o',ex(-.06),24.6,24.78,Z0+1,CZ,-sd,DK,mMet);
  // ひさし
  strip('o',sd<0?ex(3.2):ex(0),sd<0?ex(0):ex(3.2),18.62,20,CZ-1,SV,mMet,1);strip('o',sd<0?ex(3.2):ex(0),sd<0?ex(0):ex(3.2),18.46,20,CZ-1,WH,[.6,0,.12,0],-1);side('o',ex(3.2),18.46,18.62,20,CZ-1,sd,DK,mMet);for(let z=22;z<CZ-1;z+=2.4)box('o',1.5,.03,.1,tab(a,z)+sd*1.6,18.44,z,[1,.97,.9],[.5,0,7,0],{f:'fblrd'});
  const z=45,x=tab(a,z)+sd*.12,yaw=sd<0?-Math.PI/2+slope(a,z):Math.PI/2+slope(a,z);at(sec(z),()=>{const r=A.cell();G0(r,'#000');const g=A.g;g.font=`700 50px ${FN}`;g.fillStyle='#fff';g.fillText('渋谷駅',r[0]+10,r[1]+33);g.font=`600 34px ${FN}`;g.fillText('SHIBUYA STATION',r[0]+176,r[1]+35);A.quad(r,x,19.75,z,yaw,12,1.5);});
  hang('o',tab(a,30)+sd*.6,17.75,30,yaw,3.6,[['改札','#2f9e4f'],nm],null);}
 // 線路わきの壁
 for(const[a,sd]of[[xw,-1],[xe,1]]){const ex=d=>z=>tab(a,z)+sd*d;const t=z=>railY(z)+1.25,l=z=>railY(z)-1.5;side('o',ex(-.75),l,t,CZ,Z1,sd,C(0xa9a69f),mCo);side('o',ex(-.95),l,t,CZ,Z1,-sd,C(0xa9a69f),mCo);strip('o',sd<0?ex(-.75):ex(-.95),sd<0?ex(-.95):ex(-.75),t,CZ,Z1,SV,mMet,1);}
 // ホーム
 for(const p of P){const l=w(p.l),r=w(p.r),pyf=z=>py(z);const H=p===P[1]?ST[1]:null;const zs=H?[p.z0,H.z0,H.z1,p.z1]:[p.z0,p.z1];for(let i=0;i+1<zs.length;i++){const hole=H&&i===1;const E=hole?[l,z=>H.c(z)-H.hw,z=>H.c(z)+H.hw,r]:[l,r];for(let j=0;j<E.length;j+=2){const a=E[j],b=E[j+1];strip('o',a,b,pyf,zs[i],zs[i+1],C(0x9b988f),[.42,0,.03,KD.tile],1);if(j===0){strip('o',z=>l(z)+.86,z=>l(z)+1.16,z=>py(z)+.006,zs[i],zs[i+1],YL,[.6,0,.05,0],1);strip('o',l,z=>l(z)+.36,z=>py(z)+.005,zs[i],zs[i+1],DK,mPl,1);}if(j===E.length-2){strip('o',z=>r(z)-1.16,z=>r(z)-.86,z=>py(z)+.006,zs[i],zs[i+1],YL,[.6,0,.05,0],1);strip('o',z=>r(z)-.36,r,z=>py(z)+.005,zs[i],zs[i+1],DK,mPl,1);}strip('o',a,b,z=>railY(z)-1.5,Math.max(CZ,zs[i]),Math.max(CZ,zs[i+1]),CO,mCo,-1);}}
  side('o',l,z=>railY(z)-1.5,pyf,p.z0,p.z1,-1,CO,mCo);side('o',r,z=>railY(z)-1.5,pyf,p.z0,p.z1,1,CO,mCo);
  for(const[z,f]of[[p.z0,-1],[p.z1,1]]){const a=l(z),b=r(z),y0=railY(z)-1.5,y1=py(z);const E=p===P[0]&&f<0?[[a,ST[0].c(54)-ST[0].hw],[ST[0].c(54)+ST[0].hw,b]]:[[a,b]];for(const[u,v]of E){const q=f>0?[u,v]:[v,u];sec(z-f*.1).o.quad([q[0],y0,z],[q[1],y0,z],[q[1],y1,z],[q[0],y1,z],[0,0,f],CO,mCo,[[q[0],y0],[q[1],y0],[q[1],y1],[q[0],y1]]);rail(u,z-f*.12,v,z-f*.12,y1);}}
  // 屋根・柱・照明
  const ro=stn.roof[P.indexOf(p)],Y=z=>py(z)+PH;strip('o',z=>l(z)+.05,z=>r(z)-.05,z=>Y(z)+.24,ro.z0,ro.z1,C(0x7d8285),[.8,.1,0,KD.stone],1);strip('o',z=>l(z)+.05,z=>r(z)-.05,Y,ro.z0,ro.z1,WH,[.7,0,.26,KD.ceil],-1);side('o',z=>l(z)+.05,Y,z=>Y(z)+.24,ro.z0,ro.z1,-1,DK,mMet);side('o',z=>r(z)-.05,Y,z=>Y(z)+.24,ro.z0,ro.z1,1,DK,mMet);
  let n=0;for(let z=ro.z0+2;z<ro.z1-1;z+=9,n++){const c=(l(z)+r(z))/2,s=ST[P.indexOf(p)];const near=z>s.z0-1.5&&z<s.z1+2;const xs=near?[s.c(clamp(z,s.z0,s.z1))-s.hw-.45,s.c(clamp(z,s.z0,s.z1))+s.hw+.45]:[c];const y0=z<p.z0?20:py(z);for(const x of xs){box('o',.34,Y(z)-y0,.34,x,y0,z,C(0xd7d9da),mMet,{ry:slope(p.l,z)});solid(x,z,0,.36,.36,y0-.2,Y(z),{sec:sec(z)});}box('o',r(z)-l(z)-.5,.2,.2,c,Y(z)-.2,z,C(0xd7d9da),mMet);
    if(!near&&z<p.z1-8){// 柱の間の物
     const m=n%6,ry=slope(p.l,z);const put=(t,dz,rr)=>{const Z=z+dz,x=(l(Z)+r(Z))/2,y=py(Z);const q=tpl('o',t,x+Math.cos(rr)*0,y,Z,rr);solid(x,Z,rr,q.w,q.d,y-.2,y+Math.min(1.9,q.h||1),{sec:sec(Z)});return[x,y,Z];};
     if(m===1||m===4){for(const s of[-1,1]){const Z=z+3.2;const x=(l(Z)+r(Z))/2+s*.42*Math.cos(ry),y=py(Z);tpl('o','bench3',x,y,Z-s*Math.sin(ry)*.42,ry+s*Math.PI/2);solid(x,Z,ry+Math.PI/2,1.66,.6,y-.2,y+.8,{sec:sec(Z)});for(const o of[-.54,0,.54])stn.spot.push([x+Math.sin(ry)*o,y,Z+Math.cos(ry)*o,ry+s*Math.PI/2,'sit']);}}
     else if(m===2){put('vend2'+(n%2),1.6,ry+Math.PI);put('vend2'+((n+1)%2),2.5,ry);}
     else if(m===3){const Z=z+4,x=(l(Z)+r(Z))/2,y=py(Z);box('o',2.9,2.3,.14,x,y+.35,Z,DK,mMet,{ry:ry+Math.PI/2});for(const s of[-1,1])box('o',.1,.4,.1,x+Math.sin(ry)*s*1.3,y,Z+Math.cos(ry)*s*1.3,DK,mMet);solid(x,Z,ry+Math.PI/2,2.9,.2,y-.2,y+2.6,{sec:sec(Z)});for(const s of[-1,1])for(let u=-1;u<=1;u++){const yaw=ry+s*Math.PI/2;tpl('o','poster',x+Math.sin(yaw)*.08+Math.sin(ry)*u*.92,y+.55,Z+Math.cos(yaw)*.08+Math.cos(ry)*u*.92,yaw,{sx:1.4,sy:2.1,em:6});}}
     // 駅名標と行き先
     if(m===0||m===3)board(p,z+(m?-2.6:3.6),ry,Y);const sg=[['#80b52e','山手線','新宿・池袋方面'],['#80b52e','山手線','品川・東京方面'],['#1f9e62','埼京線','新宿・大宮方面'],['#1f9e62','埼京線','大崎・新木場方面']];if(m%2===0)for(const s of[-1,1]){const k=p.k[s<0?0:1],q=sg[k];const Z=z-3.4,x=s<0?l(Z)+2.2:r(Z)-2.2;hang('o',x,Y(Z)-.62,Z,ry,3.1,[[p.n[s<0?0:1],'#f3f3f0',0,'#15171a'],['',q[0],1],q[1],q[2]],[[p.n[s<0?0:1],'#f3f3f0',0,'#15171a'],['',q[0],1],q[1],q[2]]);}}}
  for(let z=ro.z0+1;z<ro.z1-1;z+=2.6)for(const u of[.27,.73]){const x=lerp(l(z),r(z),u);if(ST.some(s=>0))continue;box('o',.12,.05,1.5,x,Y(z)-.05,z,[1,.98,.93],[.5,0,7.5,0],{ry:slope(p.l,z),f:'fblrd'});}
  for(let z=ro.z0+4;z<ro.z1;z+=9)mkL((l(z)+r(z))/2,z,9,10,[1,.96,.88],1.7,5);
  // 高架の柱
  for(let i=94;i<=118;i+=3){const z=-760+9*i;if(z<p.z0||z>p.z1)continue;const x=(l(z)+r(z))/2,g=heightAt(x,z),y=railY(z)-1.5;if(y-g>1)box('o',1.7,y-g+1,1.2,x,g-1,z,CO,mCo,{f:'fblr'});}
 }
 // 階段
 for(const s of ST){const n=Math.round((ramp(s,s.z1)-ramp(s,s.z0))/.172),dz=(s.z1-s.z0)/n;for(let i=0;i<n;i++){const z=s.z0+(i+.5)*dz,y1=lerp(ramp(s,s.z0),ramp(s,s.z1),(i+1)/n),k=y1<18.2?'in':'o',c=s.c(z);const b=sec(z)[k];b.box(s.hw*2,.176,dz+.02,c,y1-.176,z,C(0xaaa79f),[.45,0,k==='o'?.06:0,KD.stone],{f:'bt',ao:.95});b.box(s.hw*2,.012,.05,c,y1+.001,z-dz/2+.035,YL,mPl,{f:'bt',ao:1});}
  for(const d of[-1,1]){const X=o=>z=>s.c(z)+d*(s.hw+o),r=z=>ramp(s,z);side('in',X(0),z=>r(z)-.3,z=>Math.min(18.9,r(z)+1.05),s.z0,s.z1,-d,TL,mTile);side('in',X(.14),z=>fy(X(.14)(z),z)-.3,z=>Math.min(18.9,Math.max(r(z)+1.05,0)),s.z0,s.z1,d,TL,mTile);side('o',X(0),z=>Math.min(py(z)+(s===ST[1]?0:1.05),Math.max(18.9,r(z)-.3)),z=>s===ST[1]?py(z):r(z)+1.05,s.z0,s.z1,-d,WH,[.5,0,.1,KD.tile]);side('o',X(.14),20,z=>s===ST[1]?20:Math.max(20,r(z)+1.05),s.z0,s.z1,d,WH,[.5,0,.1,KD.tile]);strip('in',d<0?X(.14):X(0),d<0?X(0):X(.14),z=>Math.min(18.88,r(z)+1.05),s.z0,s.z1,SV,mMet,1);
   // 手すり
   for(let z=s.z0;z<s.z1-.1;z+=1){const e=Math.min(s.z1,z+1);const k=r(z)<18?'in':'o';const a=s.c(z)+d*(s.hw-.09),b=s.c(e)+d*(s.hw-.09),L=Math.hypot(e-z,b-a);tube(sec(z+.5)[k],a,r(z)+.85,z,b,r(e)+.85,e,.024,SV);}}
  for(let z=s.z0;z<s.z1-.1;z+=1){const e=Math.min(s.z1,z+1),k=r0(s,z)<18?'in':'o';tube(sec(z+.5)[k],s.c(z),r0(s,z)+.85,z,s.c(e),r0(s,e)+.85,e,.028,SV);if(z%2<1)box(k,.04,.86,.04,s.c(z),r0(s,z),z,SV,mMet,{f:'fblr'});}
  if(s===ST[1]){// 吹き抜けの柵
   for(const d of[-1,1])for(let z=s.z0;z<s.z1-.1;z+=2.5)rail(s.c(z)+d*(s.hw+.07),z,s.c(Math.min(s.z1,z+2.5))+d*(s.hw+.07),Math.min(s.z1,z+2.5),py(z));rail(s.c(s.z0)-s.hw,s.z0-.07,s.c(s.z0)+s.hw,s.z0-.07,py(s.z0));}}
 // 改札
 {const gx=z=>tab(xw,z)+5,ge=z=>tab(xe,z)-5;const g1=27.6,g2=30;const b1=sec(27).in;
  stn.g0=ug.gates.length;gateRow(b1,A,gx(g1),fy(gx(g1),g1),g1,Math.PI/2-slope(xw,g1),12.6,'');gateRow(b1,A,ge(g2),fy(ge(g2),g2),g2,Math.PI/2-slope(xe,g2),10.2,'');
  const fence=(x0,z0,x1,z1)=>{const L=Math.hypot(x1-x0,z1-z0),n=Math.ceil(L/2),ry=Math.atan2(x1-x0,z1-z0);for(let i=0;i<n;i++){const x=lerp(x0,x1,(i+.5)/n),z=lerp(z0,z1,(i+.5)/n),y=fy(x,z);box('in',.05,1.15,L/n-.06,x,y+.06,z,C(0xa9bcc4),[.12,.3,0,0],{ry});box('in',.09,.06,L/n,x,y+1.2,z,SV,mMet,{ry});solid(x,z,ry,.16,L/n+.1,y-.3,y+1.35,{sec:sec(z)});}};
  fence(gx(20),19.1,gx(21.3),21.3);fence(gx(33.9),33.9,ST[0].c(37)-ST[0].hw-.1,37);fence(ge(20),19.1,ge(24.9),24.9);fence(ge(35.1),35.1,ge(66),66);
  hang('in',gx(g1),fy(gx(g1),g1)+2.45,g1,-Math.PI/2+slope(xw,g1),4.4,[['改札','#2f9e4f'],'JR 線','のりば 1〜4'],['←',['出口','#f4c400',0,'#111'],'ハチ公・スクランブル交差点']);hang('in',ge(g2),fy(ge(g2),g2)+2.45,g2,Math.PI/2+slope(xe,g2),4.4,[['改札','#2f9e4f'],'JR 線','のりば 1〜4'],['→',['出口','#f4c400',0,'#111'],'東口・ヒカリエ方面']);
  hang('in',ST[0].c(36.6),17.55,36.4,Math.PI,3.5,[['1','#f3f3f0',0,'#15171a'],['2','#f3f3f0',0,'#15171a'],['','#80b52e',1],'山手線','↑'],[['出口','#f4c400',0,'#111'],'←','ハチ公改札']);hang('in',ST[1].c(50),17.6,49.4,Math.PI,3.3,[['3','#f3f3f0',0,'#15171a'],['4','#f3f3f0',0,'#15171a'],['','#1f9e62',1],'埼京線・湘南新宿ライン','↑'],[['出口','#f4c400',0,'#111'],'→','東口']);
  hang('in',74,17.5,33,Math.PI,3.6,['→',['1','#f3f3f0',0,'#15171a'],['2','#f3f3f0',0,'#15171a'],'山手線','←',['3','#f3f3f0',0,'#15171a'],['4','#f3f3f0',0,'#15171a'],'埼京線'],['↑',['出口','#f4c400',0,'#111'],'→','ハチ公改札','←','東口']);
  // 事務室・トイレの箱、売店、券売機
  const block=(x0,x1,z0,z1,col=TL)=>{const x=(x0+x1)/2,z=(z0+z1)/2,y=fy(x,z)-.4;for(let q=z0;q<z1-.01;q+=4){const e=Math.min(z1,q+4);box('in',x1-x0,18.9-y,e-q,x,y,(q+e)/2,col,mTile,{f:'lr'+(q===z0?'b':'')+(e===z1?'f':'')});}solid(x,z,0,x1-x0,z1-z0,y,18.9,{sec:sec(z)});return[x,y+.4,z];};
  block(73.5,82.4,57,66);block(tab(xw,63)+4.6,72.2,56.5,71.7);
  hang('in',77.9,17.4,56.9,Math.PI,2.2,[['トイレ','#2a62b8'],'お手洗い'],null);for(const x of[75.4,80.4])box('in',1.2,2.1,.04,x,fy(x,57),56.98,DK,mPl);
  // 券売機と路線図 (西)
  for(let i=0;i<6;i++){const z=39.4+i*1.1,x=ST[0].c(z)-ST[0].hw-.58,y=fy(x,z);tpl('i','atm',x,y,z,-Math.PI/2+.14);}{const z=42.2,x=ST[0].c(z)-ST[0].hw-.16;solid(x-.35,z,.14,.9,7,14,16.8,{sec:sec(z)});const yaw=-Math.PI/2+.14;at(sec(z),()=>{const r=A.cell();G0(r,'#1d5fae');const g=A.g;g.font=`700 40px ${FN}`;g.fillStyle='#fff';g.fillText('きっぷ　Tickets',r[0]+110,r[1]+34);A.quad(r,x-.06,fy(x,z)+1.75,z,yaw,6.6,.62);});}
  for(let i=0;i<4;i++){const z=39+i*1.1,x=ge(z)+.6;tpl('i','atm',x,fy(x,z),z,Math.PI/2+slope(xe,z));}solid(ge(40.6)+.5,40.6,slope(xe,40),1,4.6,14,16.8,{sec:sec(40)});
  // 売店 2 つ
  const shop=(x,z,ry,name,col)=>{const c=Math.cos(ry),s=Math.sin(ry),L=(a,b)=>[x+a*c+b*s,z-a*s+b*c],y=fy(x,z);const q=(t,a,b,r=0,o)=>{const[X,Z]=L(a,b);tpl('i',t,X,y,Z,ry+r,o);const T0=TPL[t]||TPL[t+'0'];solid(X,Z,ry+r,T0.w,T0.d,y-.2,y+(T0.h||1),{sec:sec(Z)});};q('fridge0',-2.6,-.3);q('wshelf1',-.7,-.3);q('wshelf2',1.2,-.3);q('counter',2.4,1.5);q('gondola',-1.4,1.7);const[X,Z]=L(0,2.25);box('in',6.6,.62,.16,X,y+2.5,Z,DK,mMet,{ry});at(sec(Z),()=>{const r=A.cell();G0(r,col);const g=A.g;g.font=`700 44px ${FN}`;g.fillStyle='#fff';g.fillText(name,r[0]+24,r[1]+34);A.quad(r,X+s*.09,y+2.53,Z+c*.09,ry,4.6,.57);});stn.spot.push([...(p=>[p[0],y,p[1]])(L(2.4,.75)),ry,'staff']);};
  shop(tab(xw,63.5)+4.4,63.5,-Math.PI/2+slope(xw,63),'売店　おにぎり・飲み物・雑誌','#c2571a');shop(77.9,66.2-.05,0,'BAKERY　焼きたてパン・コーヒー','#5b3a24');
  for(const[t,x,z,ry]of[['locker',69.5,19.35,0],['locker',71.4,19.35,0],['locker',73.3,19.35,0],['vend20',75.2,19.45,0],['vend21',76.3,19.45,0],['plant',78.5,19.6,0],['bench3',82,19.6,0],['plant',84,19.6,0]]){const y=fy(x,z);const q=tpl('i',t,x,y,z,ry);solid(x,z,ry,q.w,q.d,y-.2,y+Math.min(1.9,q.h||1.6),{sec:sec(z)});}
  for(const z of[69.6,67.4]){}
  for(let i=0;i<5;i++){const x=84.6+i*2.4,z=CZ-.16;tpl('i','poster',x,fy(x,z)+.8,z,Math.PI,{sx:2,sy:2,em:7});}for(let i=0;i<4;i++){const z=58.2+i*2.3;tpl('i','poster',82.43,fy(82.4,z)+.8,z,Math.PI/2,{sx:2,sy:2,em:7});tpl('i','poster',73.47,fy(73.4,z)+.8,z,-Math.PI/2,{sx:2,sy:2,em:7});}}
 for(const[x,z]of PLZ){const y=heightAt(x,z)-.3;box('o',2.3,.75,2.3,x,y,z,C(0x8f8b84),mCo);box('o',2.02,.04,2.02,x,y+.75,z,C(0x3a2c1f),[.95,0,0,0]);for(const s of[-1,1]){box('o',.42,.06,2.3,x+s*1.36,y+.72,z,C(0x8a5a34),[.55,0,0,KD.wood||0]);box('o',.3,.7,.12,x+s*1.34,y,z-.9,DK,mMet);box('o',.3,.7,.12,x+s*1.34,y,z+.9,DK,mMet);for(const o of[-.6,.5])if(stn.r()<.5)stn.spot.push([x+s*1.42,y+.3,z+o,s*Math.PI/2,'sit']);}solid(x,z,0,3.2,2.36,y,y+.8,{sec:null});}
 doors(scene);
 // まとめて描く形にする
 const mi=ind.mat;for(const s of stn.sec){const mk=(b,L,slot,m)=>{if(b.p.length)L.push({T:b.done(),x:0,y:0,z:0});if(!L.length)return;const g=merge(L,slot);const me=new THREE.Mesh(g,m);me.receiveShadow=true;me.castShadow=m!==mi;scene.add(me);s.ms.push(me);};mk(s.in,s.Li,21,mi);mk(s.o,s.Lo,22,ind.mout);s.in=s.o=s.Li=s.Lo=null;}
 {const g=merge([{T:base.done(),x:0,y:0,z:0}],21);const m=new THREE.Mesh(g,mi);scene.add(m);stn.base=m;}
 stn.sg=A.mesh();scene.add(stn.sg);stn.tag=A.tag;stn.ix=stn.sg.geometry.index.array.slice();
 {const p=[],q=[],ii=[];for(const[a,c,y0,y1]of stn.gl){const i=p.length/3,nx=-(c[1]-a[1]),nz=c[0]-a[0],l=Math.hypot(nx,nz);p.push(a[0],y0,a[1],c[0],y0,c[1],c[0],y1,c[1],a[0],y1,a[1]);for(let k=0;k<4;k++)q.push(nx/l,0,nz/l);ii.push(i,i+1,i+2,i,i+2,i+3);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(q,3));g.setIndex(ii);const m=new THREE.Mesh(g,ind.glass);m.renderOrder=59;scene.add(m);stn.glm=m;stn.gix=g.index.array.slice();}
 W.decks.push((x,z,up)=>flo(x,z,up));W.hitSt=hitSt;W.resetSt=resetStation;nav();}
stn.gl=[];stn.spot=[];
const r0=(s,z)=>ramp(s,z);
// 斜めの細い棒
function tube(b,x0,y0,z0,x1,y1,z1,r,col){const L=Math.hypot(x1-x0,z1-z0)||1,nx=(z1-z0)/L*r,nz=-(x1-x0)/L*r;const q=(a,b2,c,d,n)=>b.quad(a,b2,c,d,n,col,mMet,[[0,0],[1,0],[1,1],[0,1]]);q([x0-nx,y0+r,z0-nz],[x0+nx,y0+r,z0+nz],[x1+nx,y1+r,z1+nz],[x1-nx,y1+r,z1-nz],[0,1,0]);for(const s of[-1,1]){const A=[x0+nx*s,y0-r,z0+nz*s],B=[x1+nx*s,y1-r,z1+nz*s],D=[x1+nx*s,y1+r,z1+nz*s],E=[x0+nx*s,y0+r,z0+nz*s];if(s>0)q(B,A,E,D,[nx/r,0,nz/r]);else q(A,B,D,E,[-nx/r,0,-nz/r]);}}
// ガラスの柵
function rail(x0,z0,x1,z1,y){const L=Math.hypot(x1-x0,z1-z0),ry=Math.atan2(x1-x0,z1-z0),x=(x0+x1)/2,z=(z0+z1)/2;box('o',.07,.06,L,x,y+1.12,z,SV,mMet,{ry});box('o',.05,.08,L,x,y,z,SV,mMet,{ry});for(const t of[0,1])box('o',.05,1.12,.05,lerp(x0,x1,t),y,lerp(z0,z1,t),SV,mMet);stn.gl.push([[x0,z0],[x1,z1],y+.08,y+1.1]);solid(x,z,ry,.14,L+.05,y-.2,y+1.15,{sec:sec(z)});}
// 駅名標 (独自の図柄)
function board(p,z,ry,Y){const x=(tab(p.l,z)+tab(p.r,z))/2,y=Y(z)-1.0;const yaw0=ry+Math.PI/2;box('o',3.0,.8,.12,x,y,z,DK,mMet,{ry:yaw0});for(const s of[-1,1])box('o',.05,.3,.05,x+Math.sin(ry)*s*1.1,y+.78,z+Math.cos(ry)*s*1.1,DK,mMet);if(!stn.bc){const r=A.cell(2);const g=A.g;g.fillStyle='#eceae4';g.fillRect(...r);g.fillStyle='#1c3454';g.fillRect(r[0],r[1]+44,r[2],9);g.fillStyle='#14161a';g.font=`700 34px ${FN}`;g.textAlign='center';g.fillText('渋谷',r[0]+r[2]/2-70,r[1]+22);g.font=`600 19px ${FN}`;g.fillText('しぶや　Shibuya',r[0]+r[2]/2+80,r[1]+24);g.textAlign='left';g.fillText('◀ 恵比寿　Ebisu',r[0]+40,r[1]+24);g.textAlign='right';g.fillText('Harajuku　原宿 ▶',r[0]+r[2]-40,r[1]+24);g.textAlign='left';stn.bc=r;}
 at(sec(z),()=>{for(const s of[-1,1]){const yaw=ry+s*Math.PI/2;A.quad(stn.bc,x+Math.sin(yaw)*.066,y+.02,z+Math.cos(yaw)*.066,yaw,2.94,.18*1);}});
 // 大きい文字
 if(!stn.bd){const r=A.cell();const g=A.g;g.fillStyle='#eceae4';g.fillRect(...r);g.fillStyle='#14161a';g.textAlign='center';g.font=`700 46px ${FN}`;g.fillText('渋谷',r[0]+r[2]/2-60,r[1]+33);g.font=`600 24px ${FN}`;g.fillText('SHIBUYA',r[0]+r[2]/2+90,r[1]+36);g.textAlign='left';stn.bd=r;}at(sec(z),()=>{for(const s of[-1,1]){const yaw=ry+s*Math.PI/2;A.quad(stn.bd,x+Math.sin(yaw)*.066,y+.2,z+Math.cos(yaw)*.066,yaw,2.94,.56);}});}
// ---- ホームドア
const DR=[];function doors(scene){const N=[];const lines=[0,1,2,3].map(k=>infra.trains.find(t=>t.k===k));for(const p of P)p.k.forEach((k,si)=>{const t=lines[k];if(!t)return;const L=t.line,half=t.n*10,mid=t.stop;const a=new V(),b=new V();const pos=s=>{L.at(s-.4,a);L.at(s+.4,b);const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1;const x=(a.x+b.x)/2,z=(a.z+b.z)/2,ed=si===0?tab(p.l,z)+.18:tab(p.r,z)-.18;return{x:ed,z,y:py(z),ry:Math.atan2(dx,dz)};};const op=[];for(let i=0;i<t.n;i++)for(let j=0;j<4;j++)op.push(mid-half+10+i*20-7.2+j*4.8);let s0=L.sAt(p.z0+.2),s1=L.sAt(p.z1-.2);if(s0>s1)[s0,s1]=[s1,s0];const D={t,L:[],o:0,op};
   const fix=(u,v)=>{const n=Math.max(1,Math.ceil((v-u)/3));for(let i=0;i<n;i++){const c=u+(v-u)*(i+.5)/n,l=(v-u)/n;const q=pos(c);if(q.z<p.z0||q.z>p.z1)continue;box('o',.2,1.22,l+.02,q.x,q.y,q.z,C(0xd6d8d8),[.4,.2,.05,0],{ry:q.ry});box('o',.23,.08,l+.02,q.x,q.y+1.22,q.z,DK,mMet,{ry:q.ry});box('o',.215,.07,l+.02,q.x,q.y+.86,q.z,C(k<2?0x80b52e:0x1f9e62),[.4,0,.3,0],{ry:q.ry,f:'lr'});}};let u=s0;for(const c of op){if(c-1<s0+.1||c+1>s1-.1)continue;if(c-1>u)fix(u,c-1);u=c+1;const q=pos(c);D.L.push(q);const q2=pos(c+3.2*(si?1:1));N.push(D);stn.wait.push([k,q.x+(si===0?1.7:-1.7)*Math.cos(q.ry),q.y,q.z,q.ry+(si===0?-1:1)*Math.PI/2,q.z]);}fix(u,s1);D.i0=DR.reduce((s,d)=>s+d.L.length*2,0);DR.push(D);});
 const n=DR.reduce((s,d)=>s+d.L.length*2,0);const g=new THREE.BoxGeometry(.09,1.16,1);g.translate(0,.6,0);const m=std({color:0xaeb6bb,roughness:.25,metalness:.35},{key:'pdoor'});const I=stn.door=new THREE.InstancedMesh(g,m,n);I.frustumCulled=false;I.castShadow=false;I.receiveShadow=true;scene.add(I);for(const d of DR){d.o=-1;setDoor(d,0);}}
stn.wait=[];const M0=new THREE.Matrix4(),q0=new THREE.Quaternion(),UPV=new V(0,1,0),s0=new V(1,1,1),v0=new V();
function setDoor(d,o){if(Math.abs(d.o-o)<.002)return;d.o=o;d.L.forEach((q,i)=>{const go=sec(q.z).gone;for(const s of[-1,1]){const u=s*(.5+o*.96);v0.set(q.x+Math.sin(q.ry)*u,q.y,q.z+Math.cos(q.ry)*u);q0.setFromAxisAngle(UPV,q.ry);M0.compose(v0,q0,go?s0.setScalar(0):s0.setScalar(1));stn.door.setMatrixAt(d.i0+i*2+(s>0?1:0),M0);}});stn.door.instanceMatrix.needsUpdate=true;}
// ---- 壊れる: 16m ごとの区画
export function hitSt(x,y,z,r,o={}){if(!XW||z<Z0-r||z>Z1+r||y>27+r||y<14-r)return 0;let n=0;for(const s of stn.sec){if(s.gone||z<s.z0-r||z>s.z1+r)continue;const c=(s.z0+s.z1)/2,xl=tab(XW,c),xr=tab(XE,c);if(x<xl-r||x>xr+r)continue;s.hp+=r*r;n+=3;if(s.hp<150)continue;s.gone=true;n+=20;for(const m of s.ms)m.visible=false;tags();for(const d of DR){const o1=d.o;d.o=-1;setDoor(d,Math.max(0,o1));}for(let i=0;i<4;i++)rubble(lerp(xl,xr,(i+.5)/4),21,c,14,9,1.1,{dy:3,dx:(o.dx||0)*.4,dz:(o.dz||0)*.4});glass((xl+xr)/2,22,c,20,10);dust((xl+xr)/2,16,c,16,12);snd.crash((xl+xr)/2,20,c,1);shakeAt((xl+xr)/2,20,c,.3);for(const p of SR.npc)if(p.z>s.z0&&p.z<s.z1&&p.in===SR)fling(p,(Math.random()-.5)*8,3+Math.random()*4,(Math.random()-.5)*8);}return n;}
function tags(){const a=stn.sg.geometry.index;a.array.set(stn.ix);for(const[s,i,j]of stn.tag)if(s.gone)a.array.fill(0,i,j);a.needsUpdate=true;const b=stn.glm.geometry.index;b.array.set(stn.gix);stn.gl.forEach((g,i)=>{if(sec((g[0][1]+g[1][1])/2).gone)b.array.fill(0,i*6,i*6+6);});b.needsUpdate=true;}
export function resetStation(){let c=0;for(const s of stn.sec){s.hp=0;if(s.gone){s.gone=false;c=1;for(const m of s.ms)m.visible=true;}}if(c){tags();for(const d of DR){d.o=-1;setDoor(d,0);}}}
// ---- 人
const SR=stn.SR=region();
function nav(){const N=[],E=[];const ok=(x,y,z)=>{for(let i=0;i<8;i++){const a=i*.785;if(solidAt(x+Math.cos(a)*.42,y+.9,z+Math.sin(a)*.42))return false;}return!solidAt(x,y+.9,z);};
 for(let z=20.5;z<CZ;z+=2.8)for(let x=tab(XW,z)-1.5;x<tab(XE,z)+1.5;x+=2.8){const y=floorAt(x,15.6,z,.6).y;if(y<17&&ok(x,y,z))N.push([x,y,z]);}
 for(const[x0,x1,z0,z1]of[[22,60,19,57],[88,127,16,82]])for(let z=z0;z<z1;z+=3.6)for(let x=x0;x<x1;x+=3.6){if(x>tab(XW,z)-2&&x<tab(XE,z)+2)continue;const h=heightAt(x,z),y=floorAt(x,h+.4,z,.4).y;if(Math.abs(y-h)<.15&&ok(x,y,z)&&!solidAt(x,y+2.4,z))N.push([x,y,z]);}
 for(const s of ST)for(let z=s.z0-.8;z<=s.z1+1;z+=2.4)for(const o of[-.8,.8]){const x=s.c(clamp(z,s.z0,s.z1))+o,q=clamp(z,s.z0+.05,s.z1-.05);N.push([x,z<s.z0?fy(x,z):z>s.z1?py(z):ramp(s,q),z]);}
 for(const p of P)for(let z=p.z0+1.5;z<p.z1-1;z+=5)for(const s of[0,1]){const x=s?tab(p.r,z)-1.4:tab(p.l,z)+1.4,y=py(z);if(ok(x,y,z))N.push([x,y,z]);}
 for(const p of P)for(let z=p.z0+4;z<p.z1-2;z+=5){const x=(tab(p.l,z)+tab(p.r,z))/2,y=py(z);if(ok(x,y,z)&&floorAt(x,y,z,.3).y>y-.1)N.push([x,y,z]);}
 for(const g of ug.gates.slice(stn.g0)){const n=Math.round((g.w*2-.2)/.8);for(let i=0;i<n;i++)for(const s of[-1.35,1.35]){const u=-g.w+.1+(i+.5)*.8;N.push([g.x+g.cx*u+g.nx*s,g.y,g.z+g.cz*u+g.nz*s,1]);}}
 const los=(a,b)=>{const L=Math.hypot(b[0]-a[0],b[2]-a[2]),n=Math.ceil(L/.12);let y=a[1];const e=a[3]&&b[3]?.24:.4,nx=(b[2]-a[2])/L*e,nz=-(b[0]-a[0])/L*e;for(let i=1;i<=n;i++){const x=lerp(a[0],b[0],i/n),z=lerp(a[2],b[2],i/n),f=floorAt(x,y,z,.35).y;if(Math.abs(f-y)>.3)return false;y=f;for(const s of[-1,1])if(solidAt(x+nx*s,y+.9,z+nz*s))return false;}return Math.abs(y-b[1])<.4;};
 for(let i=0;i<N.length;i++)for(let j=i+1;j<N.length;j++){const d=Math.hypot(N[i][0]-N[j][0],N[i][2]-N[j][2]);if(d<6.1&&Math.abs(N[i][1]-N[j][1])<2.6&&los(N[i],N[j]))E.push(i,j);}
 SR.set(N.flatMap(q=>[q[0],q[1],q[2]]),E,(x,z,y)=>{const f=floorAt(x,y,z,.4).y;return Math.abs(f-y)<.8?f:null;},()=>.45);}
export function stepStation(dt,pl,day){const p=pl.pos;G.uRn.value[21].z=day;let dz=clamp(p.z,Z0,Z1),dx=clamp(p.x,tab(XW,dz),tab(XE,dz));const d=Math.hypot(p.x-dx,p.z-dz);const inC=p.z>Z0&&p.z<CZ&&p.x>tab(XW,p.z)&&p.x<tab(XE,p.z)&&p.y<18.8&&p.y>fy(p.x,p.z)-1.2&&!sec(p.z).gone&&!W.low;W.ins=inC;const inP=!inC&&P.some(q=>p.z>q.z0&&p.z<q.z1&&p.x>tab(q.l,p.z)-.2&&p.x<tab(q.r,p.z)+.2)&&p.y>20.5&&p.y<py(p.z)+3&&!sec(p.z).gone;W.pn=inC?'渋谷駅 改札階':inP?'渋谷駅 '+(p.x<tab(P[0].r,p.z)+1?'1・2 番線':'3・4 番線')+' ホーム':null;if(inC)G.uInL.value.set(3.3,3.2,3,1);
 for(const q of SR.npc)q.si=q.y<18.6&&q.x>tab(XW,q.z)-.4&&q.x<tab(XE,q.z)+.4?21:-1;const near=d<85&&p.y<70&&!W.low;SR.step(dt,p,near,near?d<30?125:70:0,(q,i)=>{if(i<stn.spot.length*.7&&Math.random()<.35){const s=stn.spot[Math.floor(Math.random()*stn.spot.length)];return s;}if(Math.random()<.45){const s=stn.wait[Math.floor(Math.random()*stn.wait.length)];return[s[1]+(Math.random()-.5)*.8,s[2],s[3]+(Math.random()-.5)*.6,s[4],'wait'];}return null;},q=>q[2]>Z0&&!sec(q[2]).gone);
 for(const d1 of DR){const t=d1.t;setDoor(d1,clamp((t.w>8?9-t.w:t.w>1?1:t.w>0&&t.done?t.w:0),0,1)*(t.done&&t.w>0&&t.w<=9?1:0));}}
