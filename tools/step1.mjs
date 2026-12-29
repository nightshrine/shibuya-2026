// PLATEAU 建物・橋・地形 → 中間 JSON
import fs from 'fs';import pc from 'polygon-clipping';import {RAW,readU,read,blocks,polys,area2,toX,toZ} from './geo.mjs';
const P=RAW+'/plateau/',OUT=RAW+'/../work/';fs.mkdirSync(OUT,{recursive:true});
const M=['53393585','53393586','53393595','53393596'];
const xz=p=>p.map(q=>[q[0],q[2]]);
function simp(r,t=0.12){ // 近接点・同一直線の点を落とす
  let p=r.slice();let ch=true;while(ch&&p.length>3){ch=false;for(let i=0;i<p.length&&p.length>3;i++){const a=p[(i+p.length-1)%p.length],b=p[i],c=p[(i+1)%p.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);const d=L<1e-6?0:Math.abs((c[0]-a[0])*(a[1]-b[1])-(a[0]-b[0])*(c[1]-a[1]))/L;if(d<t||Math.hypot(b[0]-a[0],b[1]-a[1])<0.08){p.splice(i,1);ch=true;i--;}}}return p;}
const near=[],far=[];const cnt={};
for(const m of M){const s=readU(P+m+'_bldg_6697_op.gml');
 for(const b of blocks(s,'bldg:Building')){
  const id=/gml:id="([^"]+)"/.exec(b)[1];const usage=+(/<bldg:usage[^>]*>(\d+)</.exec(b)?.[1]||0);let h=+(/measuredHeight[^>]*>([-\d.]+)</.exec(b)?.[1]||0);const st=+(/storeysAboveGround>(\d+)</.exec(b)?.[1]||0);const name=/<gml:name[^>]*>([^<]+)</.exec(b)?.[1]||'';
  const li=b.indexOf('<bldg:lod1Solid'),le=b.indexOf('</bldg:lod1Solid');if(li<0)continue;
  let ymin=1e9,ymax=-1e9,foot=null;for(const p of polys(b.slice(li,le))){for(const q of p.ext){ymin=Math.min(ymin,q[1]);ymax=Math.max(ymax,q[1]);}if(!foot){const a=xz(p.ext);if(Math.abs(area2(a))>1)foot=[a,...p.holes.map(xz)];}}
  if(!foot)continue;let cx=0,cz=0;for(const q of foot[0]){cx+=q[0];cz+=q[1];}cx/=foot[0].length;cz/=foot[0].length;
  const A=Math.abs(area2(foot[0]));const R=Math.max(Math.abs(cx),Math.abs(cz));
  const o={id,usage,st,name,base:ymin,h:ymax-ymin,mh:h,A,cx,cz};
  if(R>600){ // 遠景は箱
    // 最小外接に近い向き: 最長辺方向
    let bl=0,an=0;for(let i=0;i<foot[0].length;i++){const a=foot[0][i],c=foot[0][(i+1)%foot[0].length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L>bl){bl=L;an=Math.atan2(c[1]-a[1],c[0]-a[0]);}}
    const co=Math.cos(an),si=Math.sin(an);let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const q of foot[0]){const u=q[0]*co+q[1]*si,v=-q[0]*si+q[1]*co;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);}
    const cu=(u0+u1)/2,cv=(v0+v1)/2;const k=Math.sqrt(Math.min(1,A/((u1-u0)*(v1-v0)+.01)));if(A>18)far.push([cu*co-cv*si,cu*si+cv*co,(u1-u0)*k,(v1-v0)*k,an,o.base,Math.max(3,o.h),usage].map(v=>Math.round(v*100)/100));continue;}
  // LOD2 屋根面 → 高さごとの塊
  let parts=[],boxes=[];const roofs=[];
  for(const r of blocks(b,'bldg:RoofSurface'))for(const p of polys(r)){const a=xz(p.ext);const ar=Math.abs(area2(a));if(ar<0.5)continue;let y=0,mx=-1e9;for(const q of p.ext){y+=q[1];mx=Math.max(mx,q[1]);}y/=p.ext.length;roofs.push({poly:[a,...p.holes.map(xz)],y:(y+mx)/2,ar});}
  if(roofs.length){roofs.sort((a,b)=>b.y-a.y);const gr=[];for(const r of roofs){let g=gr.find(g=>Math.abs(g.y-r.y)<1.6);if(!g){g={y:r.y,ar:0,ps:[]};gr.push(g);}g.y=(g.y*g.ar+r.y*r.ar)/(g.ar+r.ar);g.ar+=r.ar;g.ps.push(r.poly);}
   for(const g of gr){let u;try{u=pc.union(...g.ps.map(p=>[p.map(r=>r.map(q=>[Math.round(q[0]*50)/50,Math.round(q[1]*50)/50]))]));}catch(e){u=g.ps;}
     for(const pl of u){const rings=pl.map((r,i)=>{r=r.slice();const a=r[0],z=r[r.length-1];if(r.length>1&&a[0]===z[0]&&a[1]===z[1])r.pop();return simp(r);}).filter((r,i)=>r.length>=3&&Math.abs(area2(r))>(i?4:1));if(!rings.length)continue;const ar=Math.abs(area2(rings[0]));parts.push({r:rings,top:g.y,ar});}}
   const cover=parts.reduce((s,p)=>s+p.ar,0);const mt=parts.filter(p=>p.ar>Math.max(20,A*.12));
   const main=mt.length?Math.max(...mt.map(p=>p.top)):0;
   if(cover<A*.6||!mt.length){parts=[];}else{const keep=[];for(const p of parts){if(p.ar<Math.max(9,A*.03)||(p.ar<A*.12&&p.top>main+.5&&p.top<main+9&&p.ar<90)){if(p.ar>2&&p.top>ymin+2.5)boxes.push(p);}else if(p.top>ymin+2.2)keep.push(p);}parts=keep;}
  }
  if(!parts.length)parts=[{r:foot.map(r=>simp(r)).filter(r=>r.length>=3),top:ymax,ar:A}];
  cnt[parts.length]=(cnt[parts.length]||0)+1;
  const rd=r=>r.map(q=>[Math.round(q[0]*100),Math.round(q[1]*100)]);
  o.parts=parts.map(p=>({r:p.r.map(rd),t:Math.round(p.top*100)}));o.boxes=boxes.map(p=>({r:[rd(p.r[0])],t:Math.round(p.top*100)}));near.push(o);
 }}
console.log('near',near.length,'far',far.length,'parts/bldg',cnt);
near.sort((a,b)=>b.h-a.h);console.log(near.slice(0,25).map(o=>[o.name,o.h.toFixed(0),o.mh,o.st,o.usage,o.parts.length,o.boxes.length,o.cx.toFixed(0),o.cz.toFixed(0),o.A.toFixed(0)].join(' ')).join('\n'));
fs.writeFileSync(OUT+'near.json',JSON.stringify(near));fs.writeFileSync(OUT+'far.json',JSON.stringify(far));
// 橋
const br=[];for(const m of M){const s=readU(P+m+'_brid_6697_op.gml');for(const b of blocks(s,'brid:Bridge')){const ps=[];for(const p of polys(b.slice(b.indexOf('<brid:lod2Solid'))))ps.push(p.ext.map(q=>q.map(v=>Math.round(v*100)/100)));let bb=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(const p of ps)for(const q of p)for(let i=0;i<3;i++){bb[i]=Math.min(bb[i],q[i]);bb[i+3]=Math.max(bb[i+3],q[i]);}br.push({name:/<gml:name[^>]*>([^<]+)</.exec(b)?.[1]||'',ps,bb});}}
fs.writeFileSync(OUT+'bridges.json',JSON.stringify(br));console.log(br.map(b=>b.name+' '+b.ps.length+' '+b.bb.map(v=>v.toFixed(0)).join(',')).join('\n'));
// 地形 (TIN 頂点を格子へ)
const N=513,SP=4.5,H=N*SP/2;const sum=new Float64Array(N*N),n=new Uint32Array(N*N);
{const s=read(P+'533935_dem_6697_op.gml');const re=/<gml:posList>([^<]*)</g;let m;let c=0;while((m=re.exec(s))){const a=m[1].trim().split(/\s+/);for(let i=0;i+2<a.length;i+=3){const x=toX(+a[i+1]),z=toZ(+a[i]);const gx=Math.round((x+H)/SP),gz=Math.round((z+H)/SP);if(gx<0||gz<0||gx>=N||gz>=N)continue;const k=gz*N+gx;sum[k]+=+a[i+2];n[k]++;c++;}}console.log('dem pts',c);}
const ht=new Float32Array(N*N).fill(NaN);let miss=0;for(let i=0;i<N*N;i++)if(n[i])ht[i]=sum[i]/n[i];else miss++;console.log('miss',miss);
for(let it=0;it<600&&miss;it++){const c=ht.slice();miss=0;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const k=y*N+x;if(!isNaN(ht[k]))continue;let s=0,w=0;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=N||Y>=N)continue;const v=ht[Y*N+X];if(!isNaN(v)){s+=v;w++;}}if(w)c[k]=s/w;else miss++;}ht.set(c);}
let mn=1e9,mx=-1e9;for(const v of ht){mn=Math.min(mn,v);mx=Math.max(mx,v);}console.log('height',mn,mx);
fs.writeFileSync(OUT+'dem.bin',Buffer.from(ht.buffer));
