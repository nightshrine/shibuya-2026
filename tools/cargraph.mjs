// 車の道の網: 区間ごとに「本当に通れる幅」を測り直す。e=[a,b,一方通行,格,幅,中心のずれ,車線数]
import fs from 'fs';import zlib from 'zlib';import {createCanvas} from '@napi-rs/canvas';import {toX,toZ,area2} from './geo.mjs';const S='./';const gz=f=>JSON.parse(zlib.gunzipSync(fs.readFileSync(S+f)));
const city=gz('game/site/data/city.json.gz'),net=JSON.parse(fs.readFileSync(S+'work/net.json')),rd=JSON.parse(fs.readFileSync(S+'work/roads2.json'));const R=640,T=5120,PX=2*R/T,toP=x=>(x+R)/PX;
const mask=(ps,lw=0)=>{const cv=createCanvas(T,T),g=cv.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,T,T);g.fillStyle='#fff';g.strokeStyle='#fff';g.lineWidth=lw;for(const o of ps){g.beginPath();for(const r of o){r.forEach((q,i)=>i?g.lineTo(toP(q[0]),toP(q[1])):g.moveTo(toP(q[0]),toP(q[1])));g.closePath();}g.fill('evenodd');if(lw)g.stroke();}const d=g.getImageData(0,0,T,T).data;const o=new Uint8Array(T*T);for(let i=0;i<T*T;i++)o[i]=d[i*4]>127?1:0;return o;};
const un=r=>{const o=[];for(let i=0;i<r.length;i+=2)o.push([r[i]/100,r[i+1]/100]);return o;};
const site=JSON.parse(fs.readFileSync(S+'work/gone.json')).site;
const bl=[];for(const b of city.b)for(const p of b.p)if(!p.l||p.l<380)bl.push(p.r.map(un));for(const k of Object.keys(site))if(k!=='east')bl.push([site[k]]);
const mB=mask(bl,1),mR=mask([...rd.road,...rd.inter],1.2),mI=mask(rd.inter),mS=mask(rd.isle);const at=(m,x,z)=>{const i=toP(x)|0,j=toP(z)|0;return i<0||j<0||i>=T||j>=T?0:m[j*T+i];};
const pil=(net.pil||[]);
const free=(x,z)=>at(mR,x,z)&&!at(mB,x,z)&&!at(mS,x,z);
const N=net.car.n,E=net.car.e,out=[];const DEF=[4,4.5,5.5,7.5,12,14];let bad=0;
const q=(a,f)=>{const s=[...a].sort((x,y)=>x-y);return s[Math.min(s.length-1,Math.floor(s.length*f))];};
const M=E.map(e=>{const a=N[e[0]],b=N[e[1]];const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L;const ls=[],rs=[];let br=30,bL=30,blocked=0,n=0,off=0;for(let s=Math.min(.5,L/2);s<L;s+=.75){n++;const x=a[0]+dx*s,z=a[1]+dz*s;
  for(let k=0;k<30;k+=.25){if(at(mB,x-dz*k,z+dx*k)){br=Math.min(br,k);break;}}for(let k=0;k<30;k+=.25){if(at(mB,x+dz*k,z-dx*k)){bL=Math.min(bL,k);break;}}
  if(at(mB,x,z))blocked++;if(!free(x,z)){off++;continue;}if(at(mI,x,z))continue;let r=0,l=0;while(r<20&&free(x-dz*r,z+dx*r))r+=.2;while(l<20&&free(x+dz*l,z-dx*l))l+=.2;rs.push(r);ls.push(l);}
 return{L,dx,dz,r:rs.length>=2||rs.length&&L<3?q(rs,.15):null,l:ls.length>=2||ls.length&&L<3?q(ls,.15):null,br,bL,blocked:blocked/n,off:off/n};});
// 交差点の中の区間は、まっすぐつながる隣の区間の幅を使う
const at0=N.map(()=>[]);E.forEach((e,i)=>{at0[e[0]].push(i);at0[e[1]].push(i);});for(let it=0;it<12;it++){const upd=[];M.forEach((m,i)=>{if(m.r!=null)return;let best=null,bs=.8;for(const k of[0,1])for(const j of at0[E[i][k]]){if(j===i||M[j].r==null)continue;const o=M[j],c=o.dx*m.dx+o.dz*m.dz;const s=Math.abs(c)+(E[j][3]===E[i][3]?.1:0)+(E[j][2]===E[i][2]?.05:0);if(s>bs){bs=s;best=c>0?[o.l,o.r]:[o.r,o.l];}}if(best)upd.push([i,best]);});if(!upd.length)break;for(const[i,b]of upd){M[i].l=b[0];M[i].r=b[1];}}
const st={};E.forEach((e,i)=>{const m=M[i];const d=DEF[e[3]]/2*(e[2]?.8:1);let l=m.l??d,r=m.r??d;l=Math.min(l,Math.max(0,m.bL-.25));r=Math.min(r,Math.max(0,m.br-.25));let w=l+r;if(m.blocked>.03||w<3.3||m.bL<.7||m.br<.7){w=0;bad++;}else if(w<4&&e[3]<2)w=w;out.push([e[0],e[1],e[2],e[3],Math.round(w*10)/10,Math.round((r-l)/2*10)/10,e[6]]);const k=w===0?'通れない':w<4?'<4':w<6?'<6':w<10?'<10':w<16?'<16':'16+';st[k]=(st[k]||0)+1;});
net.car.e=out;const z=zlib.gzipSync(Buffer.from(JSON.stringify(net)),{level:9});fs.writeFileSync(S+'game/site/data/net.json.gz',z);console.log(JSON.stringify(st),'通れない',bad,(z.length/1e3)|0,'KB');console.log(out.filter(e=>e[4]===0).map(e=>[(N[e[0]][0]+N[e[1]][0])/2|0,(N[e[0]][1]+N[e[1]][1])/2|0,'格'+e[3]].join(',')).join(' '));
