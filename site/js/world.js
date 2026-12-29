// 地形・道路の種類・建物の当たり判定データ
import {HR,loadBin,loadJSON,area2,inPoly,h1,clamp} from './util.js';
const N=513,SP=4.5,H=N*SP/2,CN=1280;
export const W={parts:[],bldgs:[],grid:new Map(),hgrid:new Map(),far:null,net:null,N,SP,H};
W.plz=[[108,20],[108,30],[108,50],[108,60],[108,70],[119,16],[119,46],[119,56],[119,66],[119,76],[27,23],[27,33],[39,24],[39,34]];
// 駅を作り直す所で外す棟と、線路の上へ持ち上げる棟
const GONE=new Set([3622,3623,4617,4817,4802,4847,3200,3111,2632,2633,2634,4012,4392]),UP={2630:27.2,2631:27.2};
export async function loadWorld(prog){
 const [shops,city,net,bridges,dem,cpu,sv,si,side,marks]=await Promise.all([loadJSON('shops.json'),loadJSON('city.json'),loadJSON('net.json'),loadJSON('bridges.json'),loadBin('dem.bin'),loadBin('cpu.bin'),loadBin('slab_v.bin'),loadBin('slab_i.bin'),loadBin('side.bin'),loadBin('marks.bin')]);
 const d16=new Uint16Array(dem);W.dem=new Float32Array(d16.length);for(let i=0;i<d16.length;i++)W.dem[i]=d16[i]/200;
 W.cpu=new Uint8Array(cpu);W.net=net;W.bridges=bridges;for(const[x,z]of W.plz)net.trees.push([x,z,0]);bridges[30].p=bridges[30].p.filter(p=>{for(let i=2;i<p.length;i+=3)if(p[i]>18.6)return false;return true;});W.far=city.far;W.raw={sv:new Int16Array(sv),si:new Uint32Array(si),side:new Int16Array(side),marks:new Int16Array(marks)};
 W.shops=shops;let pid=0;
 for(let bi=0;bi<city.b.length;bi++){const b=city.b[bi];const B={id:bi,name:b.n||'',usage:b.u,st:b.s,base:b.b/100,parts:[],boxes:(b.x||[]).map(x=>({t:x.t/100,r:unflat(x.r)})),k:b.k,seed:h1(bi,3.3)};const q=shops.b[bi];B.look=q.w?q:null;B.bn=q.n??-1;B.ten=[];if(q.t)for(let i=0;i<q.t.length;i+=5)B.ten.push({n:q.t[i],c:q.t[i+1],f:q.t[i+2],x:q.t[i+3]/10,z:q.t[i+4]/10,b:B});
  for(const p of b.p){const rings=p.r.map(unflat);const top=p.t/100;const lift=UP[pid]?UP[pid]-b.b/100:p.l?p.l/100:0;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const q of rings[0]){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1]);}
   const A=Math.abs(area2(rings[0]));if(A<2)continue;if(GONE.has(pid)){pid++;continue;}
   const P={id:pid++,b:B,rings,top,base:B.base+lift,lift,x0,x1,z0,z1,A,cx:(x0+x1)/2,cz:(z0+z1)/2,h:top-B.base-lift,st:null,gone:false};B.parts.push(P);W.parts.push(P);
   for(let gz=Math.floor(z0/20);gz<=Math.floor(z1/20);gz++)for(let gx=Math.floor(x0/20);gx<=Math.floor(x1/20);gx++){const k=gx*4096+gz;let a=W.grid.get(k);if(!a)W.grid.set(k,a=[]);a.push(P);}}
  if(B.parts.length){B.h=Math.max(...B.parts.map(p=>p.top))-B.base;B.A=B.parts.reduce((s,p)=>s+p.A,0);W.bldgs.push(B);}}
}
const unflat=r=>{const o=[];for(let i=0;i<r.length;i+=2)o.push([r[i]/100,r[i+1]/100]);return o;};
// 地下にある物の床 (無ければ地面)
export function gAt(x,y,z){const h=heightAt(x,z);if(W.sfl&&y<h-.7&&y>-4){const f=W.sfl(x,y+.6,z);if(f>-50)return f;}return h;}
export function heightAt(x,z){let gx=(x+H)/SP,gz=(z+H)/SP;gx=clamp(gx,0,N-1.001);gz=clamp(gz,0,N-1.001);const i=gx|0,j=gz|0,fx=gx-i,fz=gz-j,D=W.dem;const a=D[j*N+i],b=D[j*N+i+1],c=D[(j+1)*N+i],d=D[(j+1)*N+i+1];return fx+fz<=1?a+(b-a)*fx+(c-a)*fz:d+(c-d)*(1-fx)+(b-d)*(1-fz);}
export function cls(x,z){const i=((x+HR)/(2*HR)*CN)|0,j=((z+HR)/(2*HR)*CN)|0;return i<0||j<0||i>=CN||j>=CN?0:W.cpu[j*CN+i]&7;}
export function isB(x,z){const i=((x+HR)/(2*HR)*CN)|0,j=((z+HR)/(2*HR)*CN)|0;return i<0||j<0||i>=CN||j>=CN?0:W.cpu[j*CN+i]&8;}
export const groundY=(x,z)=>heightAt(x,z)+(cls(x,z)===2?.14:0);
const none=[];export const near=(x,z)=>W.grid.get(Math.floor(x/20)*4096+Math.floor(z/20))||none;
export function partsIn(x,z,r){const s=new Set();for(let gz=Math.floor((z-r)/20);gz<=Math.floor((z+r)/20);gz++)for(let gx=Math.floor((x-r)/20);gx<=Math.floor((x+r)/20);gx++){const a=W.grid.get(gx*4096+gz);if(a)for(const p of a)if(p.x1>x-r&&p.x0<x+r&&p.z1>z-r&&p.z0<z+r)s.add(p);}return s;}
export function inPart(p,x,z){if(x<p.x0||x>p.x1||z<p.z0||z>p.z1)return false;if(!inPoly(p.rings[0],x,z))return false;for(let i=1;i<p.rings.length;i++)if(inPoly(p.rings[i],x,z))return false;return true;}
// 点が建物の中か。壊れた建物はセル単位で判定する
export function solidAt(x,y,z){if(W.nr){const q=W.inq(x,y,z);if(q!==0)return q===1?null:q;}if(W.sx){const q=W.sx(x,y,z);if(q!==0)return q===1?null:q;}for(const p of near(x,z)){if(p.gone||y>p.top||y<p.base-.5)continue;if(!inPart(p,x,z))continue;if(p.st&&!p.st.alive(x,y,z))continue;return p;}return null;}
// 足もとの高さ (屋上を含む)
export function floorAt(x,y,z,up=.8){let g=groundY(x,z);let part=null;if(W.nr){const r=W.inf(x,y,z,up);if(r)return{y:r.y0,p:r.P};}if(W.sf){const s=W.sf(x,y,z,up);if(s!==null)g=s;}for(const p of near(x,z)){if(p.gone||p.base>y+up)continue;if(!inPart(p,x,z))continue;let t;if(p.st)t=p.st.topAt(x,z,y+up);else t=p.top-(p.par||0);if(t!==null&&t<=y+up&&t>g){g=t;part=p;}}const hg=W.hgrid.get(Math.floor(x/20)*4096+Math.floor(z/20));if(hg)for(const h of hg){const t=h.dk(x,z,y+up);if(t!==null&&t<=y+up&&t>g){g=t;part=null;}}for(const d of W.decks||none){const t=d(x,z,y+up);if(t!==null&&t<=y+up&&t>g){g=t;part=null;}}return{y:g,p:part};}
// 視線・攻撃用のレイ。きざみで進め、当たったら二分探索
export function rayCity(o,d,max){let t=0;const st=1.0;let px,py,pz;while(t<max){px=o.x+d.x*t;py=o.y+d.y*t;pz=o.z+d.z*t;if(py<heightAt(px,pz)&&!(W.sx&&(W.low||W.sx(px,py,pz)===1)))return{t,p:null,ground:true};const p=solidAt(px,py,pz);if(p){let a=Math.max(0,t-st),b=t;for(let i=0;i<6;i++){const m=(a+b)/2;if(solidAt(o.x+d.x*m,o.y+d.y*m,o.z+d.z*m))b=m;else a=m;}return{t:a,p,ground:false};}t+=st;}return null;}
