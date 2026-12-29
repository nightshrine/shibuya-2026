import fs from 'fs';import pc from 'polygon-clipping';import earcut from 'earcut';import sharp from 'sharp';import {createCanvas} from '@napi-rs/canvas';import zlib from 'zlib';
import {RAW,readU,blocks,polys,area2,toX,toZ} from './geo.mjs';
const P=RAW+'/plateau/',W0=RAW+'/../work/',OUT=RAW+'/../game/site/data/';
const N=513,SP=4.5,H=N*SP/2;const dem=new Float32Array(fs.readFileSync(W0+'dem.bin').buffer.slice(0));
// 少しならす
for(let it=0;it<2;it++){const c=dem.slice();for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++){const k=y*N+x;dem[k]=(c[k]*4+c[k-1]*2+c[k+1]*2+c[k-N]*2+c[k+N]*2+c[k-N-1]+c[k-N+1]+c[k+N-1]+c[k+N+1])/16;}}
export function hAt(x,z){let gx=(x+H)/SP,gz=(z+H)/SP;gx=Math.max(0,Math.min(N-1.001,gx));gz=Math.max(0,Math.min(N-1.001,gz));const i=gx|0,j=gz|0,fx=gx-i,fz=gz-j;const a=dem[j*N+i],b=dem[j*N+i+1],c=dem[(j+1)*N+i],d=dem[(j+1)*N+i+1];return fx+fz<=1?a+(b-a)*fx+(c-a)*fz:d+(c-d)*(1-fx)+(b-d)*(1-fz);}
const R=640;const road=[],inter=[],walk=[],isle=[];const xz=p=>p.map(q=>[Math.round(q[0]*100)/100,Math.round(q[2]*100)/100]);
for(const m of ['53393585','53393586','53393595','53393596']){const s=readU(P+m+'_tran_6697_op.gml');for(const tag of ['tran:TrafficArea','tran:AuxiliaryTrafficArea'])for(const b of blocks(s,tag)){if(!b.includes('lod2MultiSurface'))continue;const f=+/function[^>]*>(\d+)</.exec(b)[1];const sub=b.slice(b.indexOf('<tran:lod2MultiSurface'));const e=sub.indexOf('</tran:lod2MultiSurface');for(const p of polys(sub.slice(0,e))){const r=xz(p.ext);let cx=0,cz=0;for(const q of r){cx+=q[0];cz+=q[1];}cx/=r.length;cz/=r.length;if(Math.max(Math.abs(cx),Math.abs(cz))>R+80||Math.abs(area2(r))<.3)continue;const o=[r,...p.holes.map(xz)];if(f===1000)road.push(o);else if(f===1020)inter.push(o);else if(f===2000)walk.push(o);else if(f===3000)isle.push(o);}}}
console.log('road',road.length,'inter',inter.length,'walk',walk.length,'isle',isle.length);
const osm=JSON.parse(fs.readFileSync(RAW+'/osm/shibuya.json')).elements;
// ---- クラス図: R=車道境界までの符号付き距離 G=歩道 B=線路・公園の種類 A=建物までの距離
const T=4096,PX=2*R/T;const toP=x=>(x+R)/PX;
function mask(ps,ss=1){const cv=createCanvas(T,T),g=cv.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,T,T);g.fillStyle='#fff';g.strokeStyle='#fff';g.lineWidth=.6;g.beginPath();for(const o of ps){g.beginPath();for(const r of o){r.forEach((q,i)=>i?g.lineTo(toP(q[0]),toP(q[1])):g.moveTo(toP(q[0]),toP(q[1])));g.closePath();}g.fill('evenodd');if(ss)g.stroke();}const d=g.getImageData(0,0,T,T).data;const o=new Uint8Array(T*T);for(let i=0;i<T*T;i++)o[i]=d[i*4]>127?1:0;return o;}
function edt(m){const INF=1e9;const f=new Float32Array(T*T);for(let i=0;i<T*T;i++)f[i]=m[i]?0:INF;const n=T,d=new Float32Array(n),v=new Int32Array(n),z=new Float32Array(n+1),g=new Float32Array(n);const pass=(get,set)=>{for(let q=0;q<n;q++)g[q]=get(q);let k=0;v[0]=0;z[0]=-INF;z[1]=INF;for(let q=1;q<n;q++){let s;do{const r=v[k];s=(g[q]+q*q-g[r]-r*r)/(2*q-2*r);}while(s<=z[k]&&--k>-1);k++;v[k]=q;z[k]=s;z[k+1]=INF;}k=0;for(let q=0;q<n;q++){while(z[k+1]<q)k++;d[q]=(q-v[k])**2+g[v[k]];}for(let q=0;q<n;q++)set(q,d[q]);};for(let x=0;x<n;x++)pass(q=>f[q*n+x],(q,v)=>f[q*n+x]=v);for(let y=0;y<n;y++)pass(q=>f[y*n+q],(q,v)=>f[y*n+q]=v);return f;}
function sdf(m){const a=edt(m),inv=new Uint8Array(T*T);for(let i=0;i<T*T;i++)inv[i]=m[i]?0:1;const b=edt(inv);const o=new Float32Array(T*T);for(let i=0;i<T*T;i++)o[i]=(m[i]?-(Math.sqrt(b[i])-.5):(Math.sqrt(a[i])-.5))*PX;return o;}
const near=JSON.parse(fs.readFileSync(W0+'near.json'));
const bp=[];for(const b of near)for(const p of b.parts)bp.push([p.r[0].map(q=>[q[0]/100,q[1]/100])]);
const mRoad=mask([...road,...inter]),mWalk=mask(walk),mIsle=mask(isle),mB=mask(bp),mInter=mask(inter);
for(let i=0;i<T*T;i++){if(mIsle[i]){mRoad[i]=0;}if(mWalk[i]&&mRoad[i])mWalk[i]=0;}
const sR=sdf(mRoad),sW=sdf(mWalk),sB=sdf(mB);
const parks=[],rails=[];for(const e of osm){const t=e.tags||{};if(e.type!=='way')continue;const g=e.geometry.map(p=>[toX(p.lon),toZ(p.lat)]);if((t.leisure==='park'||t.leisure==='garden'||t.landuse==='grass'||t.landuse==='forest')&&g.length>3)parks.push([g]);}
const mPark=mask(parks);const sP=sdf(mPark);
const enc=(v,s)=>Math.max(0,Math.min(255,Math.round(128+v*s)));
const img=Buffer.alloc(T*T*4);for(let i=0;i<T*T;i++){img[i*4]=enc(sR[i],28);img[i*4+1]=enc(sW[i],28);img[i*4+2]=enc(sP[i],28);img[i*4+3]=255;}
await sharp(img,{raw:{width:T,height:T,channels:4}}).removeAlpha().png({compressionLevel:9}).toFile(OUT+'class.png');
// CPU用 1024 縮小: 車道/歩道/建物
const CN=1280,CPX=2*R/CN;const cpu=Buffer.alloc(CN*CN);for(let y=0;y<CN;y++)for(let x=0;x<CN;x++){const X=Math.min(T-1,Math.round((x+.5)*T/CN)),k=Math.min(T-1,Math.round((y+.5)*T/CN))*T+X;cpu[y*CN+x]=(mInter[k]&&mRoad[k]?3:mRoad[k]?1:mWalk[k]?2:mPark[k]?5:0)|(mB[k]?8:0);}
const S=(f,x,z)=>{const i=Math.max(0,Math.min(T-1,toP(x)|0)),j=Math.max(0,Math.min(T-1,toP(z)|0));return f[j*T+i];};
// ---- 歩道の板 (DEM 格子で切る)
const wp=[],wn=[];let wtri=0;const verts=[],idx=[],side=[];
const slabs=[...walk.map(p=>[p,0]),...isle.map(p=>[p,1])];
const SLAB=.14;const addPoly=(rings,up,cls)=>{const flat=[],holes=[];rings.forEach((r,i)=>{if(i)holes.push(flat.length/2);for(const q of r)flat.push(q[0],q[1]);});const t=earcut(flat,holes);const b=verts.length/4;for(let i=0;i<flat.length;i+=2)verts.push(flat[i],hAt(flat[i],flat[i+1])+up,flat[i+1],cls);for(let i=0;i<t.length;i+=3)idx.push(b+t[i],b+t[i+1],b+t[i+2]);};
for(const[p,cls]of slabs){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const q of p[0]){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1]);}
 const i0=Math.floor((x0+H)/SP),i1=Math.floor((x1+H)/SP),j0=Math.floor((z0+H)/SP),j1=Math.floor((z1+H)/SP);
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const a=i*SP-H,c=j*SP-H;const cell=[[a,c],[a+SP,c],[a+SP,c+SP],[a,c+SP]];let r;try{r=pc.intersection([p],[[cell]]);}catch(e){continue;}for(const pl of r){const rr=pl.map(q=>q.slice(0,-1)).filter(q=>q.length>2);if(rr.length&&Math.abs(area2(rr[0]))>.02)addPoly(rr,cls?SLAB+.06:SLAB,cls);}}}
// 縁石の側面: 歩道全体の外周
let un;try{un=pc.union(...[...walk,...isle].map(p=>[p]));}catch(e){console.log('union err',e.message);un=[...walk,...isle];}
let curbLen=0;for(const pl of un)for(const r of pl){const q=r.slice();const a=q[0],b=q[q.length-1];if(a[0]!==b[0]||a[1]!==b[1])q.push(a);for(let i=0;i+1<q.length;i++){const p0=q[i],p1=q[i+1];const L=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]);if(L<.03)continue;const n=Math.ceil(L/4.5);curbLen+=L;for(let k=0;k<n;k++){const a=[p0[0]+(p1[0]-p0[0])*k/n,p0[1]+(p1[1]-p0[1])*k/n],b=[p0[0]+(p1[0]-p0[0])*(k+1)/n,p0[1]+(p1[1]-p0[1])*(k+1)/n];side.push(a[0],a[1],b[0],b[1]);}}}
console.log('slab verts',verts.length/4,'tris',idx.length/3,'curb',curbLen|0,'m sides',side.length/4);
// ---- 道路グラフ
const HW=new Set(['trunk','primary','secondary','tertiary','unclassified','residential','trunk_link','primary_link','secondary_link','tertiary_link','living_street']);
const FW=new Set(['footway','pedestrian','path','residential','unclassified','service','living_street','tertiary']);
const ways=osm.filter(e=>e.type==='way'&&e.tags?.highway);
const ground=t=>!t.tunnel&&!(+t.layer)&&!t.bridge&&t.indoor!=='yes'&&t.covered!=='yes'&&!(t.level&&t.level!=='0');
function graph(sel,step){const id=new Map(),nodes=[],edges=[];for(const w of ways){const t=w.tags;if(!sel(t))continue;const g=w.geometry;let prev=-1;for(let i=0;i<g.length;i++){const x=toX(g[i].lon),z=toZ(g[i].lat);if(Math.abs(x)>R-15||Math.abs(z)>R-15){prev=-1;continue;}const nid=w.nodes[i];let k=id.get(nid);if(k===undefined){k=nodes.length;id.set(nid,k);nodes.push([Math.round(x*100)/100,Math.round(z*100)/100]);}if(prev>=0&&prev!==k)edges.push([prev,k,w]);prev=k;}}return{nodes,edges};}
const cg=graph(t=>HW.has(t.highway)&&ground(t));const rank={trunk:5,primary:5,secondary:4,tertiary:3,unclassified:2,residential:1,living_street:1};
const width=(x,z,dx,dz)=>{const nx=-dz,nz=dx;let l=0,r=0;for(;l<22&&S(sR,x+nx*l,z+nz*l)<0;l+=.25);for(;r<22&&S(sR,x-nx*r,z-nz*r)<0;r+=.25);return[l,r];}; // l: 進行方向の右(+n) r: 左
const carE=cg.edges.map(([a,b,w])=>{const t=w.tags,A=cg.nodes[a],B=cg.nodes[b];const L=Math.hypot(B[0]-A[0],B[1]-A[1])||1;const dx=(B[0]-A[0])/L,dz=(B[1]-A[1])/L;const[ri,le]=width((A[0]+B[0])/2,(A[1]+B[1])/2,dx,dz);const ow=t.oneway==='yes'?1:0;return[a,b,ow,rank[t.highway.replace('_link','')]||1,Math.round((ri+le)*10)/10,Math.round((ri-le)/2*10)/10,+(t.lanes||0)];});
const pg=graph(t=>FW.has(t.highway)&&ground(t)&&t.access!=='private');
const pedE=pg.edges.map(([a,b,w])=>{const A=pg.nodes[a],B=pg.nodes[b];const cr=w.tags.footway==='crossing'||w.tags.crossing?1:0;const mx=(A[0]+B[0])/2,mz=(A[1]+B[1])/2;if(S(sB,mx,mz)<-1.2)return null;return[a,b,cr,w.tags.highway==='pedestrian'||w.tags.highway==='footway'?1:0];}).filter(Boolean);
console.log('car nodes',cg.nodes.length,'edges',carE.length,'ped nodes',pg.nodes.length,'edges',pedE.length);
// ---- 白線 (帯: x0,z0,x1,z1,幅,色)
const marks=[];const paint=new Uint8Array(T*T);
const cross=[];for(const w of ways){const t=w.tags;if(t.footway!=='crossing'&&t.crossing!=='zebra'&&t.crossing!=='traffic_signals')continue;if(!ground(t))continue;const g=w.geometry.map(p=>[toX(p.lon),toZ(p.lat)]);if(g.some(p=>Math.abs(p[0])>R-10||Math.abs(p[1])>R-10))continue;let L=0;for(let i=1;i<g.length;i++)L+=Math.hypot(g[i][0]-g[i-1][0],g[i][1]-g[i-1][1]);if(L<3.5)continue;cross.push({g,L,sc:Math.hypot(g[0][0]+4,g[0][1])<38});}
const mCross=new Uint8Array(T*T);
for(const c of cross){let s0=0;const big=c.sc?(c.L>30?6:7.5):c.L>14?4.2:3.4;for(let i=1;i<c.g.length;i++){const a=c.g[i-1],b=c.g[i];const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.01)continue;const dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L;for(let s=(0.45-(s0%0.9)+.9)%.9;s<L;s+=.9){const x=a[0]+dx*s,z=a[1]+dz*s;let ok=S(sR,x,z)<-.25;if(!ok)continue;const hw=big/2;let lo=-hw,hi=hw;while(lo<0&&S(sR,x-dz*lo,z+dx*lo)>-.15)lo+=.2;while(hi>0&&S(sR,x-dz*hi,z+dx*hi)>-.15)hi-=.2;if(hi-lo<1)continue;marks.push([x-dz*lo,z+dx*lo,x-dz*hi,z+dx*hi,.45,0]);}
  for(let s=0;s<L;s+=.25)for(let v=-big/2-1.2;v<=big/2+1.2;v+=.25){const X=toP(a[0]+dx*s-dz*v)|0,Z=toP(a[1]+dz*s+dx*v)|0;if(X>=0&&Z>=0&&X<T&&Z<T)mCross[Z*T+X]=1;}s0+=L;}}
console.log('crossings',cross.length,'bars',marks.length);
const has=(m,x,z)=>{const i=toP(x)|0,j=toP(z)|0;return i>=0&&j>=0&&i<T&&j<T&&m[j*T+i];};
const lampPts=[];
const roadWays=ways.filter(w=>HW.has(w.tags.highway)&&ground(w.tags)).sort((a,b)=>(rank[b.tags.highway]||0)-(rank[a.tags.highway]||0));
for(const w of roadWays){const t=w.tags;const g=w.geometry.map(p=>[toX(p.lon),toZ(p.lat)]);const pts=[];let acc=0;for(let i=1;i<g.length;i++){const a=g[i-1],b=g[i];const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.01)continue;const dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L;for(let s=0;s<L;s+=1){const x=a[0]+dx*s,z=a[1]+dz*s;if(Math.abs(x)>R-8||Math.abs(z)>R-8){pts.push(null);continue;}const inX=has(mInter,x,z)||S(sR,x,z)>0||(x>-32&&x<45&&z>62&&z<175);if(inX){pts.push(null);continue;}const[ri,le]=width(x,z,dx,dz);pts.push({x,z,dx,dz,ri,le});}}
 // 区間に割って平滑化
 let i=0;while(i<pts.length){if(!pts[i]){i++;continue;}let j=i;while(j<pts.length&&pts[j]&&(j===i||Math.abs((pts[j].ri+pts[j].le)-(pts[j-1].ri+pts[j-1].le))<1.2))j++;const seg=pts.slice(i,j);i=Math.max(j,i+1);if(seg.length<8)continue;
  const med=seg.map(p=>p.ri+p.le).sort((a,b)=>a-b)[seg.length>>1];if(med<5.4||med>25)continue;
  const sm=seg.map((p,k)=>{let s=0,n=0,dx=0,dz=0;for(let q=Math.max(0,k-5);q<=Math.min(seg.length-1,k+5);q++){s+=(seg[q].ri-seg[q].le)/2;dx+=seg[q].dx;dz+=seg[q].dz;n++;}const l=Math.hypot(dx,dz);return{x:p.x,z:p.z,dx:dx/l,dz:dz/l,c:s/n};});
  const ow=t.oneway==='yes';let nl=Math.max(1,Math.round(med/3.25));if(med<7)nl=ow?1:2;const lw=(med-1)/nl;
  const line=(off,wd,dash,gap,colr)=>{let on=0;for(let k=0;k+1<sm.length;k++){on=(on+1)%(dash+gap);if(gap&&on>=dash)continue;const p=sm[k],q=sm[k+1];const f=o=>[o.x-o.dz*(o.c+off),o.z+o.dx*(o.c+off)];const a=f(p),b=f(q);const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;if(S(sR,mx,mz)>-.2||has(mCross,mx,mz)||has(mInter,mx,mz))continue;const X=toP(mx)|0,Z=toP(mz)|0;let dup=false;for(let v=-3;v<=3&&!dup;v++)for(let u=-3;u<=3;u++){const vv=paint[(Z+v)*T+X+u];if(vv&&vv!==(w.id%250+1)){dup=true;break;}}if(dup)continue;marks.push([a[0],a[1],b[0],b[1],wd,colr]);paint[Z*T+X]=w.id%250+1;}};
  const edge=med/2-.45;line(edge,.15,1,0,0);line(-edge,.15,1,0,0);
  for(let l=1;l<nl;l++){const off=-edge+l*(2*edge/nl);const mid=!ow&&nl%2===0&&l===nl/2;if(mid)line(off,nl>=4?.2:.15,nl>=4?1:1,0,nl>=4?1:0);else line(off,.15,5,5,0);}
  // 街灯・街路樹の候補
  if(med>7.5){for(let k=12;k<sm.length-6;k+=26)for(const sgn of[-1,1]){const p=sm[k];const o=p.c+sgn*(med/2+.7);const x=p.x-p.dz*o,z=p.z+p.dx*o;if(S(sB,x,z)>.7&&S(sR,x,z)>.25&&!has(mCross,x,z)&&!lampPts.some(q=>Math.hypot(q[0]-x,q[1]-z)<15))lampPts.push([x,z,Math.atan2(-sgn*-p.dz*1,-sgn*p.dx)]);}}
  else if(med>4){for(let k=10;k<sm.length;k+=30){const p=sm[k],sgn=k%60?1:-1;const o=p.c+sgn*(med/2+.35);const x=p.x-p.dz*o,z=p.z+p.dx*o;if(S(sB,x,z)>.4&&!lampPts.some(q=>Math.hypot(q[0]-x,q[1]-z)<14))lampPts.push([x,z,Math.atan2(sgn*p.dz,-sgn*p.dx)]);}}
 }}
// 停止線
const nm=new Map();for(const e of osm)if(e.type==='node'&&e.tags?.highway)nm.set(e.id,e.tags.highway);
const sig=[];for(const w of roadWays){const g=w.geometry;for(let i=0;i<g.length;i++){const nd=osmNode(w.nodes[i]);if(!nd)continue;const x=toX(g[i].lon),z=toZ(g[i].lat);if(Math.abs(x)>R-20||Math.abs(z)>R-20)continue;const a=g[Math.max(0,i-1)],b=g[Math.min(g.length-1,i+1)];let dx=toX(b.lon)-toX(a.lon),dz=toZ(b.lat)-toZ(a.lat);const L=Math.hypot(dx,dz)||1;dx/=L;dz/=L;if(nd==='crossing')for(const s of w.tags.oneway==='yes'?[1]:[1,-1]){const X=x-dx*s*5.2,Z=z-dz*s*5.2;if(S(sR,X,Z)>-.5||has(mInter,X,Z))continue;const[ri,le]=width(X,Z,dx*s,dz*s);const c=(ri-le)/2;const l=-le+.6,r=w.tags.oneway==='yes'?ri-.6:c-.2;marks.push([X-dz*s*l,Z+dx*s*l,X-dz*s*r,Z+dx*s*r,.45,0]);}}}
function osmNode(id){return nm.get(id);}



// 信号・木
const signals=[],trees=[];
for(const c of cross){if(c.L<7)continue;for(const[e,o]of[[c.g[0],c.g[c.g.length-1]],[c.g[c.g.length-1],c.g[0]]]){const L=Math.hypot(o[0]-e[0],o[1]-e[1]);const dx=(o[0]-e[0])/L,dz=(o[1]-e[1])/L;let x=e[0],z=e[1];for(let k=0;k<40&&S(sR,x,z)<.5;k++){x-=dx*.25;z-=dz*.25;}x-=dz*2.4;z+=dx*2.4;if(S(sR,x,z)<.3||S(sB,x,z)<.3)continue;if(signals.some(q=>Math.hypot(q[0]-x,q[1]-z)<4))continue;signals.push([x,z,Math.atan2(dx,dz)]);}}
for(const e of osm)if(e.type==='node'&&e.tags?.natural==='tree'){const x=toX(e.lon),z=toZ(e.lat);if(Math.abs(x)<R-20&&Math.abs(z)<R-20&&S(sB,x,z)>1)trees.push([x,z,1]);}
for(const l of lampPts){const a=l[2];const tx=Math.cos(a),tz=-Math.sin(a);for(const k of[9,-9]){const x=l[0]+tx*k,z=l[1]+tz*k;if(S(sR,x,z)>.45&&S(sW,x,z)<-.4&&S(sB,x,z)>1.6&&!has(mCross,x,z)&&!trees.some(q=>Math.hypot(q[0]-x,q[1]-z)<6)&&!signals.some(q=>Math.hypot(q[0]-x,q[1]-z)<4))trees.push([x,z,0]);}}
for(const p of parks){const r=p[0];let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const q of r){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1]);}for(let x=x0;x<x1;x+=7)for(let z=z0;z<z1;z+=7){const X=x+Math.sin(x*12.9+z)*2.5,Z=z+Math.sin(z*7.3+x)*2.5;if(Math.abs(X)<R-20&&Math.abs(Z)<R-20&&S(sP,X,Z)<-1.2&&S(sB,X,Z)>1.8&&S(sR,X,Z)>1&&!trees.some(q=>Math.hypot(q[0]-X,q[1]-Z)<5))trees.push([X,Z,2]);}}
console.log('marks',marks.length,'lamps',lampPts.length,'signals',signals.length,'trees',trees.length);
// ガードパイプ: 車道と歩道の境
const fence=[];for(const pl of un)for(const r of pl){for(let i=0;i+1<r.length;i++){const p0=r[i],p1=r[i+1];const L=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]);if(L<4)continue;const dx=(p1[0]-p0[0])/L,dz=(p1[1]-p0[1])/L;for(let s=1;s+2<L;s+=2){const x=p0[0]+dx*(s+1),z=p0[1]+dz*(s+1);let nx=-dz,nz=dx;if(S(sW,x+nx,z+nz)>0){nx=-nx;nz=-nz;}if(S(sR,x-nx*.5,z-nz*.5)>-.1||S(sR,x-nx*4,z-nz*4)>0)continue;const X=x+nx*.32,Z=z+nz*.32;if(has(mCross,X-nx*1.5,Z-nz*1.5)||has(mInter,X-nx*2,Z-nz*2)||S(sB,X,Z)<1.4)continue;const h=Math.sin(Math.floor(p0[0]/9)*13.7+Math.floor(p0[1]/9)*7.1);if(h<-.35)continue;fence.push([X,Z,Math.atan2(-dz,dx)]);}}}
console.log('fence',fence.length);
// 線路・高架
const rail=[],motor=[];for(const e of osm){const t=e.tags||{};if(e.type!=='way')continue;const g=(e.geometry||[]).map(p=>[Math.round(toX(p.lon)*100)/100,Math.round(toZ(p.lat)*100)/100]);if((t.railway==='rail'||t.railway==='subway')&&!t.tunnel&&(+t.layer||0)>=0)rail.push({n:t.name||'',l:+t.layer||0,g});if((t.highway==='motorway'||t.highway==='motorway_link')&&!t.tunnel)motor.push({n:t.name||'',l:+t.layer||0,link:t.highway!=='motorway'?1:0,g});}
const r2=a=>a.map(v=>Math.round(v*100)/100);
fs.writeFileSync(OUT+'../../../work/net.json',JSON.stringify({car:{n:cg.nodes,e:carE},ped:{n:pg.nodes,e:pedE},lamps:lampPts.map(r2),signals:signals.map(r2),trees:trees.map(r2),fence:fence.map(r2),rail,motor}));
const f32=a=>Buffer.from(new Float32Array(a).buffer),u32=a=>Buffer.from(new Uint32Array(a).buffer);
fs.writeFileSync(W0+'slab_v.bin',f32(verts));fs.writeFileSync(W0+'slab_i.bin',u32(idx));fs.writeFileSync(W0+'side.bin',f32(side));fs.writeFileSync(W0+'marks.bin',f32(marks.flat()));fs.writeFileSync(W0+'cpu.bin',cpu);fs.writeFileSync(W0+'dem2.bin',Buffer.from(dem.buffer));
// 確認図
if(process.argv[2]==='v'){const cv=createCanvas(1600,1600),g=cv.getContext('2d');const q=170;const sx=x=>(x+q+10)/(2*q)*1600,sz=z=>(z+q)/(2*q)*1600;g.fillStyle='#222';g.fillRect(0,0,1600,1600);const dr=(ps,c)=>{for(const o of ps){g.beginPath();for(const r of o){r.forEach((k,i)=>i?g.lineTo(sx(k[0]),sz(k[1])):g.moveTo(sx(k[0]),sz(k[1])));g.closePath();}g.fillStyle=c;g.fill('evenodd');}};dr(road,'#444');dr(inter,'#4c4c4c');dr(walk,'#7a6a50');dr(isle,'#383');dr(bp,'#223a55');g.lineCap='butt';for(const m of marks){g.strokeStyle=m[5]?'#fb0':'#fff';g.lineWidth=m[4]/(2*q)*1600;g.beginPath();g.moveTo(sx(m[0]),sz(m[1]));g.lineTo(sx(m[2]),sz(m[3]));g.stroke();}
const dt=(a,c,r)=>{g.fillStyle=c;for(const p of a)g.fillRect(sx(p[0])-r,sz(p[1])-r,2*r,2*r);};dt(lampPts,'#ff0',4);dt(signals,'#0f0',4);dt(trees,'#3c3',5);dt(fence,'#0cf',2);g.strokeStyle='rgba(255,0,255,.5)';g.lineWidth=1;for(const e of pedE){const a=pg.nodes[e[0]],b=pg.nodes[e[1]];g.beginPath();g.moveTo(sx(a[0]),sz(a[1]));g.lineTo(sx(b[0]),sz(b[1]));g.stroke();}
fs.writeFileSync(RAW+'/../v2.png',cv.toBuffer('image/png'));}
