// 国の建物データ (数年前の測量) を今の渋谷に合わせる: 工事区画の古い建物を外し、測量後に完成した建物を足す
import fs from 'fs';import zlib from 'zlib';import pc from 'polygon-clipping';import {toX,toZ,area2} from './geo.mjs';
const R=process.env.S||'.';const rd=f=>JSON.parse(fs.readFileSync(R+'/'+f)),gz=f=>JSON.parse(zlib.gunzipSync(fs.readFileSync(R+'/'+f)));
const near=rd('work/near.json'),ids0=rd('work/ids.json'),city=gz('ed/data_bak5/city.json.gz'),J=rd('research/now/now.json').elements;const el=id=>J.find(e=>e.id===id).geometry.map(p=>[toX(p.lon),toZ(p.lat)]);
const inP=(p,x,z)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
const N0=2765;if(!city.b[N0].n.includes('アッパー'))throw 'ならびが違う';city.b.length=N0;const ids=ids0.slice(0,N0);
// 工事区画
const SITE={marui:136730009,marui2:136730044,toyoko:904652296,east:1333409432,dogen:1159013859,upper:1194193924,mitake:1558469714};const P={};for(const k in SITE){P[k]=el(SITE[k]);if(Math.hypot(P[k][0][0]-P[k].at(-1)[0],P[k][0][1]-P[k].at(-1)[1])<.01)P[k].pop();}
// 区画の中の建物 (pid で持つ: 並びを変えないため)
const gone=[],log=[];let pid=0;for(let i=0;i<city.b.length;i++){const b=city.b[i];for(const p of b.p){const r=[];for(let k=0;k<p.r[0].length;k+=2)r.push([p.r[0][k]/100,p.r[0][k+1]/100]);const A=Math.abs(area2(r));if(A<2)continue;let cx=0,cz=0;for(const q of r){cx+=q[0]/r.length;cz+=q[1]/r.length;}let n=0,m=0;for(const k in P){let q=0;for(const v of[...r,[cx,cz]])if(inP(P[k],...v))q++;if(q/(r.length+1)>.55){n=1;log.push([k,i,pid,b.n||'-',((p.t-b.b)/100).toFixed(0),cx.toFixed(0),cz.toFixed(0),A|0].join(' '));}}if(n)gone.push(pid);pid++;}}
console.log(log.join('\n'));
// 外していた建物を戻す (再開発で本当に無くなったものは戻さない)
const lost=near.filter(b=>!new Set(ids0).has(b.id));const NO=['07a23c05','def2e2f7','b2acb0ac','27afc0e5','754ca2cd','f2683b87','d7fb4726','e82b2cff','3fde5d0f'];let nr=0;const flat=r=>r.flat();
for(const b of lost){if(NO.includes(b.id.slice(5,13)))continue;nr++;ids.push(b.id);city.b.push({b:Math.round(b.base*100),u:b.usage,s:b.st>200?0:b.st,n:b.name||undefined,p:b.parts.map(p=>({t:p.t,r:p.r.map(flat),l:p.l?Math.round(p.l*100):undefined})),x:b.boxes.length?b.boxes.map(p=>({t:p.t,r:flat(p.r[0])})):undefined});}
// 測量後に完成した建物
const dem=new Float32Array(fs.readFileSync(R+'/work/dem2.bin').buffer.slice(0));const H0=(x,z)=>{const n=513,sp=4.5,H=n*sp/2;const i=Math.round((x+H)/sp),j=Math.round((z+H)/sp);return dem[j*n+i];};
const cen=p=>{let a=0,x=0,z=0;for(let i=0;i<p.length;i++){const q=p[i],r=p[(i+1)%p.length],c=q[0]*r[1]-r[0]*q[1];a+=c;x+=(q[0]+r[0])*c;z+=(q[1]+r[1])*c;}return[x/(3*a),z/(3*a)];};
const open=p=>{p=p.slice();if(Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.01)p.pop();return area2(p)<0?p.reverse():p;};const sc=(p,k,d=[0,0])=>{const c=cen(p);return p.map(q=>[c[0]+(q[0]-c[0])*k+d[0],c[1]+(q[1]-c[1])*k+d[1]]);};
const cm=p=>[p.flatMap(q=>[Math.round(q[0]*100),Math.round(q[1]*100)])];
const add=(id,n,u,st,parts,bs)=>{const ps=parts.map(q=>open(q[0]));const base=bs??Math.min(...ps[0].map(q=>H0(...q)));ids.push('now:'+id);city.b.push({b:Math.round(base*100),u,s:st,n,p:parts.map((q,i)=>({t:Math.round((base+q[1])*100),r:cm(ps[i]),l:q[2]?Math.round(q[2]*100):undefined}))});console.log('追加',id,'base',base.toFixed(1),ps.map(p=>Math.abs(area2(p))|0));};
const orient=near[0].parts[0].r[0].map(q=>[q[0]/100,q[1]/100]);console.log('向き',Math.sign(area2(orient)));
const ax=open(el(1031373713));add('axsh','渋谷アクシュ',401,23,[[ax,20],[sc(ax,.7,[4,-3]),120]]);
add('indigo','ホテルインディゴ東京渋谷',412,28,[[sc(open(el(1246201081)),.985),118.7,51]],city.b[44].b/100);
add('cross','渋谷クロスタワー',401,32,[[open(el(55441047)),131,10]],city.b[1838].b/100);
const bk=open(el(137083600));add('bunkamura','Bunkamura',403,6,[[bk,30]]);
// 道玄坂二丁目南地区: 2026 年末は外装まで進んだ 2 棟。区画の中の置き場所は推測
{const rc=(o,d,n,a0,a1,b0,b1)=>[[a0,b0],[a1,b0],[a1,b1],[a0,b1]].map(q=>[o[0]+d[0]*q[0]+n[0]*q[1],o[1]+d[1]*q[0]+n[1]*q[1]]);const clip=p=>pc.intersection([p],[sc(P.dogen,.985)])[0][0];
 const o=[-246.8,66.2],d=[.432,.902],n=[-.902,.432];add('dogenA','道玄坂二丁目南地区 オフィス棟（建設中）',401,30,[[clip(rc(o,d,n,4,70,3,46)),22],[clip(rc(o,d,n,9,64,6,42)),155]]);
 const o2=[-322.8,186.5],d2=[.944,-.33],n2=[-.33,-.944];add('dogenB','道玄坂二丁目南地区 ホテル棟（建設中）',412,11,[[clip(rc(o2,d2,n2,8,52,5,25)),60]]);}

// ---- 部品の番号 (pid) で決めていた「外す・持ち上げる」をデータに焼き込む
{const G=new Set([3622,3623,4617,4817,4802,4847,3200,3111,2632,2633,2634,4012,4392,...gone]),UP={2630:27.2,2631:27.2},LIFT={3606:4,4598:4.6,2253:6,4327:5};let id=0;
 const roads=rd('work/roads.json'),osm=rd('raw/osm/shibuya.json').elements;const un=r=>{const o=[];for(let i=0;i<r.length;i+=2)o.push([r[i]/100,r[i+1]/100]);return o;};
 const bbx=r=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const q of r){a=Math.min(a,q[0]);b=Math.max(b,q[0]);c=Math.min(c,q[1]);d=Math.max(d,q[1]);}return[a,b,c,d];};const hit=(a,b)=>a[0]<b[1]&&a[1]>b[0]&&a[2]<b[3]&&a[3]>b[2];
 const drive=[...roads.road,...roads.inter].map(p=>({p,b:bbx(p[0])})),walk=roads.walk.map(p=>({p,b:bbx(p[0])}));
 // 建物の下を抜ける通り (OSM の building_passage)
 const pas=[];for(const e of osm)if(e.type==='way'&&e.tags?.highway&&e.tags.tunnel==='building_passage'&&e.geometry&&!(+e.tags.layer>0)&&!(+e.tags.level>0)&&e.tags.highway!=='steps'){const g=e.geometry.map(q=>[toX(q.lon),toZ(q.lat)]);const h=e.tags.highway,car=/unclass|service|terti|resid/.test(h);const w=car?(h==='service'?3.6:5.2):h==='pedestrian'?3:2;const qs=[];for(let i=1;i<g.length;i++){const a=g[i-1],b=g[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.3)continue;const dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L,x=i===1||i===g.length-1?3:w*.6;const A=[a[0]-dx*x,a[1]-dz*x],B=[b[0]+dx*x,b[1]+dz*x];qs.push([[[A[0]-dz*w,A[1]+dx*w],[B[0]-dz*w,B[1]+dx*w],[B[0]+dz*w,B[1]-dx*w],[A[0]+dz*w,A[1]-dx*w]]]);}if(qs.length)for(const p of pc.union(...qs.map(q=>[q])))pas.push({p,b:bbx(p[0]),h:car?5.6:4.4});}
 let nc=0,ng=0;for(const b of city.b){const np=[];for(const p of b.p){const r=p.r.map(un),A=Math.abs(area2(r[0]));if(A<2){continue;}const k=id++;if(G.has(k)){ng++;continue;}if(UP[k]){p.l=Math.round(UP[k]*100-b.b);np.push(p);continue;}if(LIFT[k]){p.l=Math.min(LIFT[k]*100,p.t-b.b-120);np.push(p);continue;}if(p.l){np.push(p);continue;}
   const B=bbx(r[0]);let cut=[],h=0;let ra=0;for(const q of drive)if(hit(q.b,B)){let x;try{x=pc.intersection(r,q.p);}catch(e){continue;}for(const pl of x)ra+=Math.abs(area2(pl[0]));}
   if(ra>30&&k!==2630){for(const q of[...drive,...walk])if(hit(q.b,B))cut.push(q.p);h=6;}for(const q of pas)if(hit(q.b,B)){cut.push(q.p);h=Math.max(h,q.h);}
   if(!cut.length||(p.t-b.b)/100<h+1){np.push(p);continue;}let U,inn,out;try{U=pc.union(...cut.map(c=>[c]));inn=pc.intersection([r],U);out=pc.difference([r],U);}catch(e){console.log('くり抜き失敗',k,e.message);np.push(p);continue;}
   const ia=inn.reduce((s,q)=>s+Math.abs(area2(q[0])),0);if(ia<3){np.push(p);continue;}nc++;console.log('くり抜き p'+k,b.n||'',ia.toFixed(0)+'m2','高さ',h,'残り',out.map(q=>Math.abs(area2(q[0]))|0).join(','));
   const enc=(pl,l)=>{const rs=pl.map((q,i)=>{q=q.slice(0,-1);const f=area2(q)>0;if(i===0?!f:f)q.reverse();return q.flatMap(v=>[Math.round(v[0]*100),Math.round(v[1]*100)]);}).filter((q,i)=>i===0||q.length>5);return{t:p.t,r:rs,l};};
   for(const q of out)if(Math.abs(area2(q[0]))>3)np.push(enc(q));for(const q of inn)if(Math.abs(area2(q[0]))>2)np.push(enc(q,h*100));}
  b.p=np;}
 console.log('外した部品',ng,'くり抜き',nc);}
for(const p of city.b[1784].p){p.l=530;p.t=city.b[1784].b+600;}
fs.writeFileSync(R+'/work/ids2.json',JSON.stringify(ids));fs.writeFileSync(R+'/work/gone.json',JSON.stringify({gone,site:Object.fromEntries(Object.entries(P).map(([k,p])=>[k,p.map(q=>q.map(v=>+v.toFixed(2)))]))}));
const z=zlib.gzipSync(Buffer.from(JSON.stringify(city)),{level:9});fs.writeFileSync(R+'/game/site/data/city.json.gz',z);console.log('戻した',nr,'外す面',gone.length,'棟数',city.b.length,(z.length/1e3)|0,'KB',JSON.stringify(gone));
