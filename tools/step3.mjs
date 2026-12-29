import fs from 'fs';import zlib from 'zlib';import {area2} from './geo.mjs';
const R='./work/',W=R+'work/',O=R+'game/site/data/';
let near=JSON.parse(fs.readFileSync(W+'near.json'));const cpu=fs.readFileSync(W+'cpu.bin'),CN=1280,HR=640;
const cls=(x,z)=>{const i=((x+HR)/(2*HR)*CN)|0,j=((z+HR)/(2*HR)*CN)|0;return i<0||j<0||i>=CN||j>=CN?0:cpu[j*CN+i]&7;};
const inPoly=(p,x,z)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
// 道路をまたぐ建物は持ち上げる
let lifted=0;for(const b of near){for(const p of b.parts){const r=p.r[0].map(q=>[q[0]/100,q[1]/100]);let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const q of r){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1]);}let n=0,o=0;const s=Math.max(1,Math.min(x1-x0,z1-z0)/12);for(let x=x0+s/2;x<x1;x+=s)for(let z=z0+s/2;z<z1;z+=s)if(inPoly(r,x,z)){n++;const c=cls(x,z);if(c===1||c===3)o++;}
  if(n&&o/n>.22&&n>4){p.l=Math.min(6.5,Math.max(0,p.t/100-b.base-4));if(p.l<3.5)p.l=p.t/100-b.base>4?4.4:0;if(p.l)lifted++;if(p.t/100-b.base-p.l<1)p.drop=1;}}b.parts=b.parts.filter(p=>!p.drop);}
near=near.filter(b=>b.parts.length);console.log('lifted',lifted);
// 2040 年の追加
const rect=(cx,cz,w,d,a,ch=0)=>{const c=Math.cos(a),s=Math.sin(a);let p=ch?[[-w/2+ch,-d/2],[w/2-ch,-d/2],[w/2,-d/2+ch],[w/2,d/2-ch],[w/2-ch,d/2],[-w/2+ch,d/2],[-w/2,d/2-ch],[-w/2,-d/2+ch]]:[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]];return p.map(q=>[Math.round((cx+q[0]*c-q[1]*s)*100),Math.round((cz+q[0]*s+q[1]*c)*100)]);};
const F=[
 {n:'渋谷アッパー・ウエスト',x:-426,z:-124,a:-.38,s:[[92,62,42,6],[58,46,156,8]],u:404,k:5},
 {n:'渋谷二丁目西',x:372,z:39,a:-.6,s:[[62,52,48,6],[50,44,208,9]],u:401,k:5},
 {n:'駅街区 西棟',x:52,z:166,a:-.38,s:[[40,52,76,3]],u:402,k:5},
 {n:'宮益坂タワー',x:262,z:-66,a:-.2,s:[[56,46,36,4],[44,38,180,7]],u:401,k:5},
 {n:'道玄坂二丁目南',x:-310,z:155,a:-.52,s:[[54,40,30,3],[42,34,155,6]],u:403,k:5},
 {n:'スカイスパイア桜丘',x:42,z:474,a:.1,s:[[64,60,40,10],[52,50,120,12],[42,40,230,11],[30,30,318,8]],u:401,k:6},
 {n:'神南ヴァーティカルフォレスト',x:-374,z:-474,a:-.2,s:[[60,48,30,8],[46,40,150,10],[34,30,248,8]],u:412,k:6},
];
let rm=0;for(const f of F){const zone=rect(f.x,f.z,f.s[0][0]+3,f.s[0][1]+3,f.a).map(q=>[q[0]/100,q[1]/100]);let base=1e9;near=near.filter(b=>{let hit=inPoly(zone,b.cx,b.cz);if(!hit)for(const p of b.parts){for(const q of p.r[0])if(inPoly(zone,q[0]/100,q[1]/100)){hit=true;break;}if(hit)break;if(p.r[0].length>2&&inPoly(p.r[0].map(q=>[q[0]/100,q[1]/100]),f.x,f.z)){hit=true;break;}}if(hit&&b.h>150)hit=false;if(hit){base=Math.min(base,b.base);rm++;}return !hit;});
 if(base>1e8)base=20;near.push({usage:f.u,st:0,name:f.n,base,h:f.s.at(-1)[2],A:f.s[0][0]*f.s[0][1],cx:f.x,cz:f.z,k:f.k,parts:f.s.map(s=>({r:[rect(f.x,f.z,s[0],s[1],f.a,s[3])],t:Math.round((base+s[2])*100)})),boxes:[]});}
console.log('future',F.length,'removed',rm,'total',near.length,'parts',near.reduce((s,b)=>s+b.parts.length,0),'boxes',near.reduce((s,b)=>s+b.boxes.length,0));
const flat=r=>r.flat();const city={b:near.map(b=>({b:Math.round(b.base*100),u:b.usage,s:b.st>200?0:b.st,n:b.name||undefined,k:b.k,p:b.parts.map(p=>({t:p.t,r:p.r.map(flat),l:p.l?Math.round(p.l*100):undefined})),x:b.boxes.length?b.boxes.map(p=>({t:p.t,r:flat(p.r[0])})):undefined})),far:JSON.parse(fs.readFileSync(W+'far.json')).flat()};
const net=JSON.parse(fs.readFileSync(W+'net.json'));
const br=JSON.parse(fs.readFileSync(W+'bridges.json')).filter(b=>Math.abs((b.bb[0]+b.bb[3])/2)<700&&Math.abs((b.bb[2]+b.bb[5])/2)<700);
const gz=(n,b)=>{const z=zlib.gzipSync(b,{level:9});fs.writeFileSync(O+n+'.gz',z);console.log(n,(b.length/1e6).toFixed(2),'→',(z.length/1e6).toFixed(2),'MB');};
gz('city.json',Buffer.from(JSON.stringify(city)));gz('net.json',Buffer.from(JSON.stringify(net)));gz('bridges.json',Buffer.from(JSON.stringify(br.map(b=>({n:b.name,p:b.ps.map(p=>p.flat())})))));
const dem=new Float32Array(fs.readFileSync(W+'dem2.bin').buffer.slice(0));gz('dem.bin',Buffer.from(Uint16Array.from(dem,v=>Math.round(v*200)).buffer));
gz('cpu.bin',cpu);const sv=new Float32Array(fs.readFileSync(W+'slab_v.bin').buffer.slice(0));gz('slab_v.bin',Buffer.from(Int16Array.from(sv,(v,i)=>i%4===1?Math.round(v*200):i%4===3?v:Math.round(v*40)).buffer));gz('slab_i.bin',fs.readFileSync(W+'slab_i.bin'));
const f2=f=>new Float32Array(fs.readFileSync(W+f).buffer.slice(0));gz('side.bin',Buffer.from(Int16Array.from(f2('side.bin'),v=>Math.round(v*40)).buffer));gz('marks.bin',Buffer.from(Int16Array.from(f2('marks.bin'),(v,i)=>i%6===5?v:i%6===4?Math.round(v*100):Math.round(v*40)).buffer));
