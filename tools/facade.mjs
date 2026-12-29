// 航空写真の外壁から、壁の色・ガラスの色・窓の並びの型を数値で取り出す (画像そのものは使わない)
import sharp from 'sharp';import fs from 'fs';const S='./work/';
const near=JSON.parse(fs.readFileSync(S+'work/near.json')),tx=JSON.parse(fs.readFileSync(S+'work/tex.json'));
const G=[1.2,1.05,.96];// 空気の青みを戻す
const raw=async f=>{const r=await sharp(S+'raw/ptex/'+f).removeAlpha().raw().toBuffer({resolveWithObject:true});return{d:r.data,w:r.info.width,h:r.info.height};};
const boxes=(uv,w,h)=>uv.map(u=>{const a=u[2];let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let i=0;i<a.length;i+=2){x0=Math.min(x0,a[i]*w);x1=Math.max(x1,a[i]*w);y0=Math.min(y0,(1-a[i+1])*h);y1=Math.max(y1,(1-a[i+1])*h);}return[Math.max(0,Math.ceil(x0)),Math.max(0,Math.ceil(y0)),Math.min(w,Math.floor(x1)),Math.min(h,Math.floor(y1))];});
const med=a=>{a.sort((x,y)=>x-y);return a[a.length>>1];};
function ana(im,b){const[x0,y0,x1,y1]=b;const W=x1-x0,H=y1-y0;if(W<10||H<12)return null;const L=new Float32Array(W*H);let s=0,blk=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=((y+y0)*im.w+x+x0)*3;const l=(im.d[k]*G[0]*.3+im.d[k+1]*G[1]*.59+im.d[k+2]*G[2]*.11);L[y*W+x]=l;s+=l;if(l<4)blk++;}if(blk>W*H*.12)return null;const m=s/(W*H);let v=0;for(const l of L)v+=(l-m)**2;v/=W*H;
 const row=new Float32Array(H),col=new Float32Array(W);for(let y=0;y<H;y++)for(let x=0;x<W;x++){row[y]+=L[y*W+x]/W;col[x]+=L[y*W+x]/H;}const vr=row.reduce((a,l)=>a+(l-m)**2,0)/H,vc=col.reduce((a,l)=>a+(l-m)**2,0)/W;
 // 明るい側 = 壁、暗い側 = 窓
 const so=Float32Array.from(L).sort();const hi=so[W*H*.62|0],lo=so[W*H*.3|0];const cW=[[],[],[]],cG=[[],[],[]];for(let i=0;i<W*H;i++){const k=(((i/W|0)+y0)*im.w+i%W+x0)*3;const t=L[i]>=hi?cW:L[i]<=lo?cG:null;if(t)for(let c=0;c<3;c++)t[c].push(im.d[k+c]*G[c]);}
 // 縦の繰り返し (階の帯) の強さ
 let ac=0;const tr=row.map((l,i)=>{let q=0,n=0;for(let j=Math.max(0,i-9);j<=Math.min(H-1,i+9);j++){q+=row[j];n++;}return l-q/n;});const p0=tr.reduce((a,l)=>a+l*l,0)||1;for(let d=3;d<Math.min(40,H/3);d++){let q=0;for(let i=0;i+d<H;i++)q+=tr[i]*tr[i+d];ac=Math.max(ac,q/p0*H/(H-d));}
 return{W,H,m,sd:Math.sqrt(v),rr:vr/(v+1),rc:vc/(v+1),ac,wall:cW.map(med),glass:cG.map(med),sc:Math.sqrt(W*H)*(.12+vr/(v+40)+vc/(v+40)+.25*ac),b};}
const out={};let n=0;const jobs=near.filter(b=>tx[b.id]?.w);const run=async b=>{const im=await raw(tx[b.id].w.f);const r=boxes(tx[b.id].w.uv,im.w,im.h).map(q=>ana(im,q)).filter(Boolean).sort((a,c)=>c.sc-a.sc);const o={};
 if(r.length){const t=r.slice(0,3);const ws=t.reduce((a,q)=>a+q.sc,0);const mix=k=>[0,1,2].map(c=>Math.round(t.reduce((a,q)=>a+q[k][c]*q.sc,0)/ws));o.w=mix('wall');o.g=mix('glass');const q=r[0];o.m=+q.m.toFixed(0);o.sd=+q.sd.toFixed(1);o.rr=+q.rr.toFixed(3);o.rc=+q.rc.toFixed(3);o.ac=+q.ac.toFixed(2);o.b=q.b;}
 if(tx[b.id].r){const ri=await raw(tx[b.id].r.f);const c=[[],[],[]];for(const q of boxes(tx[b.id].r.uv,ri.w,ri.h))for(let y=q[1];y<q[3];y+=2)for(let x=q[0];x<q[2];x+=2){const k=(y*ri.w+x)*3;if(ri.d[k]+ri.d[k+1]+ri.d[k+2]<20)continue;for(let i=0;i<3;i++)c[i].push(ri.d[k+i]*G[i]);}if(c[0].length)o.r=c.map(a=>Math.round(med(a)));}
 out[b.id]=o;n++;};
for(let i=0;i<jobs.length;i+=24)await Promise.all(jobs.slice(i,i+24).map(run));
fs.writeFileSync(S+'work/facade.json',JSON.stringify(out));console.log(n,Object.values(out).filter(o=>o.w).length);
const V=Object.values(out).filter(o=>o.w);const q=(k,f)=>{const a=V.map(f).sort((x,y)=>x-y);console.log(k,[.05,.25,.5,.75,.95].map(p=>+a[p*(a.length-1)|0].toFixed(2)).join(' '));};q('壁R',o=>o.w[0]);q('壁G',o=>o.w[1]);q('壁B',o=>o.w[2]);q('窓/壁',o=>(o.g[1]+1)/(o.w[1]+1));q('sd',o=>o.sd);q('rr',o=>o.rr);q('rc',o=>o.rc);q('ac',o=>o.ac);q('屋根',o=>o.r?o.r[1]:0);
// 選んだ壁の確認
const L=near.filter(b=>out[b.id]?.b&&b.h>25).sort((a,b)=>Math.hypot(a.cx+20,a.cz)-Math.hypot(b.cx+20,b.cz)).slice(0,40);const cs=[];let i=0;for(const b of L){const o=out[b.id],c=o.b;const im=await sharp(S+'raw/ptex/'+tx[b.id].w.f).extract({left:c[0],top:c[1],width:c[2]-c[0],height:c[3]-c[1]}).resize(180,230,{fit:'contain',background:'#404'}).png().toBuffer();const x=(i%10)*200,y=Math.floor(i/10)*290;cs.push({input:im,left:x,top:y});cs.push({input:{create:{width:88,height:44,channels:3,background:{r:Math.min(255,o.w[0]),g:Math.min(255,o.w[1]),b:Math.min(255,o.w[2])}}},left:x,top:y+234});cs.push({input:{create:{width:88,height:44,channels:3,background:{r:Math.min(255,o.g[0]),g:Math.min(255,o.g[1]),b:Math.min(255,o.g[2])}}},left:x+92,top:y+234});console.log(i,b.id.slice(-6),b.cx.toFixed(0),b.cz.toFixed(0),'rr'+o.rr,'rc'+o.rc,'ac'+o.ac,'sd'+o.sd);i++;}
await sharp({create:{width:2000,height:1160,channels:3,background:'#222'}}).composite(cs).jpeg({quality:88}).toFile(S+'work/sheet2.jpg');
