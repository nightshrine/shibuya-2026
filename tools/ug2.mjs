import fs from 'fs';import zlib from 'zlib';const S=process.env.S;const CS=.25,X0=-186,Z0=-206,NX=1680,NZ=1344;
const T=JSON.parse(fs.readFileSync(S+'/research/ug_t.json')),C=JSON.parse(fs.readFileSync(S+'/research/ug_c.json'));
const cnt={};for(const[,o]of C)for(const q of o)cnt[q[2]]=(cnt[q[2]]||0)+1;const main=+Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0][0];
// 出入口 (中心, 角度, 幅, 名前)
const EX=[['A4',-51.8,4,3,7.6,2.6],['X2',133.2,66.7,72,14.9,2.3],['A5a',-32.1,21.5,4,3.5,7.2],['H1',53.6,45.6,83,4.5,5],['A7a',25.6,-10.2,46,5.7,3],['A7b',41.3,-3.9,6,5.8,3],['A5b',-35.1,42.5,10,3.2,6.4],['A6a',-29.3,-17.4,81,3.2,6.1],['A6b',-3.9,-21.5,81,3.2,5.8],['B3',177.7,-50.3,87,7.5,2.2],['B7',98.9,38.1,74,6.4,5.8],['A8',34.4,45.8,81,9.9,11.5]];
const M=new Map();for(const[k,o]of C)for(const q of o)if(q[2]===main){if(!M.has(k))M.set(k,[]);M.get(k).push(q);}
const at=(x,z)=>M.get(Math.floor((z-Z0)/CS)*NX+Math.floor((x-X0)/CS));
const inEx=(x,z,m=.15)=>EX.find(e=>{const c=Math.cos(e[3]*Math.PI/180),s=Math.sin(e[3]*Math.PI/180),dx=x-e[1],dz=z-e[2];return Math.abs(dx*c+dz*s)<e[4]/2+m&&Math.abs(-dx*s+dz*c)<e[5]/2+m;});
for(const e of EX){const c=Math.cos(e[3]*Math.PI/180),s=Math.sin(e[3]*Math.PI/180);const row=(ax)=>[-.95,-.5,0,.5,.95].map(t=>{let v=[];for(let w=-.9;w<=.9;w+=.1){const u=(ax?w:t)*e[4]/2,q=(ax?t:w)*e[5]/2;const m=at(e[1]+u*c-q*s,e[2]+u*s+q*c);if(m)v.push(m.at(-1)[0]);}return v.length?Math.min(...v).toFixed(1)+'~'+Math.max(...v).toFixed(1):'-';}).join(' ');console.log(e[0],'幅方向',row(false),' | 奥行方向',row(true));}
let bad=0;const bx=[];for(const[k,o]of M)for(const q of o)if(q[1]===99){const x=X0+(k%NX+.5)*CS,z=Z0+(Math.floor(k/NX)+.5)*CS;if(!inEx(x,z)){q[1]=q[0]+3;bad++;if(bad%60===1)bx.push(x.toFixed(0)+','+z.toFixed(0)+' y'+q[0].toFixed(1));}}
console.log('出入口でないのに天井がない所',bad,bx.slice(0,14).join(' / '));
// 壁までの距離 (柱は無視)
const fl=new Uint8Array(NX*NZ);// 1: 床がある
const nodes=[];M.forEach((o,k)=>o.sort((a,b)=>a[0]-b[0]).forEach((q,s)=>{q.k=k;q.d=1e9;nodes.push(q);}));
const nb=(q,d)=>{const m=M.get(q.k+d);if(!m)return null;let b=null;for(const r of m)if(Math.abs(r[0]-q[0])<.6&&(!b||Math.abs(r[0]-q[0])<Math.abs(b[0]-q[0])))b=r;return b;};
// 小さな島 (柱) を埋める: 8 方向に 1.6m 以内でまた床に戻るますは、壁とみなさない
const wall=q=>{for(const d of[1,-1,NX,-NX])if(!nb(q,d)){let t=false;for(let i=2;i<=8;i++){const m=M.get(q.k+d*i);if(m&&m.some(r=>Math.abs(r[0]-q[0])<.6)){t=true;break;}}if(!t)return true;}return false;};
let H=[];for(const q of nodes)if(wall(q)){q.d=.12;H.push(q);}
while(H.length){const nx=[];for(const q of H)for(const[d,w]of[[1,1],[-1,1],[NX,1],[-NX,1],[NX+1,1.414],[NX-1,1.414],[-NX+1,1.414],[-NX-1,1.414]]){let r=nb(q,d);let ww=w*CS;if(!r){for(let i=2;i<=8&&!r;i++){const m=M.get(q.k+d*i);if(m)r=m.find(r=>Math.abs(r[0]-q[0])<.6)||null;ww=w*CS*i;}if(!r)continue;}if(q.d+ww<r.d-1e-6){r.d=q.d+ww;nx.push(r);}}H=nx;}
console.log('壁までの最大距離',nodes.reduce((a,q)=>Math.max(a,q.d<1e8?q.d:0),0).toFixed(1),'届かない',nodes.filter(q=>q.d>1e8).length);
// ---- 書き出し
const nt=T.length,nc=nodes.length;const buf=Buffer.alloc(8+nt*18+nt+nc*2+nc*2+nc+nc+4);let p=0;buf.writeUInt32LE(nt,0);buf.writeUInt32LE(nc,4);p=8;
// 位置は x・y・z を分けて並べ、前の頂点との差にすると小さくなる
T.sort((a,b)=>{const g=t=>Math.floor((t[1]+200)/30)*100+Math.floor((t[3]+220)/30);return g(a)-g(b);});
const pos=new Int16Array(nt*9);T.forEach((t,i)=>{for(let j=0;j<9;j++)pos[i*9+j]=Math.round(t[1+j]*100);});for(let a=0;a<3;a++){let l=0;for(let i=a;i<nt*9;i+=3){buf.writeInt16LE(((pos[i]-l+32768)&65535)-32768,p);l=pos[i];p+=2;}}
for(const t of T)buf[p++]=t[0];nodes.sort((a,b)=>a.k-b.k||a[0]-b[0]);let l=0;for(const q of nodes){const d=q.k-l;if(d>65535)throw d;buf.writeUInt16LE(d,p);p+=2;l=q.k;}for(const q of nodes){buf.writeInt16LE(Math.round(q[0]*100),p);p+=2;}for(const q of nodes)buf[p++]=q[1]===99?255:Math.min(254,Math.round((q[1]-q[0])*20));for(const q of nodes)buf[p++]=Math.min(255,Math.round(q.d*20));
const z=zlib.gzipSync(buf.subarray(0,p),{level:9});fs.writeFileSync(S+'/game/site/data/ug.bin.gz',z);console.log('ug.bin',p,'→',z.length,'ます',nc);
