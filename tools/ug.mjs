// 地下街: 国のデータの面 → 描画用の三角形と、歩ける場所の地図 (0.25m のます目ごとに [床, 天井] の組)
import fs from 'fs';import zlib from 'zlib';import earcut from 'earcut';const S=process.env.S;const U=JSON.parse(fs.readFileSync(S+'/research/ub.json'));
const CS=.25,X0=-186,Z0=-206,NX=1680,NZ=1344;
const nrm=p=>{let x=0,y=0,z=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];x+=(a[1]-b[1])*(a[2]+b[2]);y+=(a[2]-b[2])*(a[0]+b[0]);z+=(a[0]-b[0])*(a[1]+b[1]);}const l=Math.hypot(x,y,z);return[x/l,y/l,z/l,l/2];};
const T=[];// {a,b,c,n,t}
const key=q=>q.map(v=>Math.round(v*100)).join();let drop=0;const seen=new Set();
for(const u of U){if(['?','GroundSurface','WallSurface','RoofSurface','ClosureSurface'].includes(u.t))continue;const n=nrm(u.p);if(!(n[3]>2e-4))continue;const ax=Math.abs(n[0]),ay=Math.abs(n[1]),az=Math.abs(n[2]);const pr=ay>=ax&&ay>=az?q=>[q[2],q[0]]:ax>=az?q=>[q[1],q[2]]:q=>[q[0],q[1]];const all=[u.p,...(u.h||[])].flat();const fl=all.flatMap(pr);const hi=[];let k=u.p.length;for(const h of u.h||[]){hi.push(k);k+=h.length;}const ix=earcut(fl,hi);
 const ty={FloorSurface:1,CeilingSurface:2,InteriorWallSurface:3,Door:4,Window:5}[u.t]||(n[1]>.7?6:n[1]<-.7?8:7);
 for(let i=0;i<ix.length;i+=3){let a=all[ix[i]],b=all[ix[i+1]],c=all[ix[i+2]];const m=nrm([a,b,c]);if(!(m[3]>1e-4)){drop++;continue;}if(m[0]*n[0]+m[1]*n[1]+m[2]*n[2]<0)[b,c]=[c,b];const kk=[key(a),key(b),key(c)].sort().join('|');if(seen.has(kk)){drop++;continue;}seen.add(kk);T.push({p:[a,b,c],n:nrm([a,b,c]),t:ty});}}
const C={};for(const t of T)C[t.t]=(C[t.t]||0)+1;console.log('三角形',T.length,C,'捨てた',drop);
// ---- ます目ごとに、真上・真下に通る面の高さを集める
const N=NX*NZ;const surf=new Map(),blk=new Map();const push=(m,k,v)=>{const a=m.get(k);a?a.push(v):m.set(k,[v]);};
for(const t of T){const[a,b,c]=t.p;const d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);const x0=Math.min(a[0],b[0],c[0]),x1=Math.max(a[0],b[0],c[0]),z0=Math.min(a[2],b[2],c[2]),z1=Math.max(a[2],b[2],c[2]);
 if(Math.abs(t.n[1])>.3){for(let j=Math.max(0,Math.ceil((z0-Z0)/CS-.5));j<=(z1-Z0)/CS-.5&&j<NZ;j++)for(let i=Math.max(0,Math.ceil((x0-X0)/CS-.5));i<=(x1-X0)/CS-.5&&i<NX;i++){const x=X0+(i+.5)*CS,z=Z0+(j+.5)*CS;const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/d,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/d;if(u<-1e-3||v<-1e-3||u+v>1.001)continue;push(surf,j*NX+i,[u*a[1]+v*b[1]+(1-u-v)*c[1],t.t===2||t.t===8?-1:t.t===1||t.t===6?1:t.n[1]>0?1:-1]);}}
 else{// 立っている面: 通るます目に、ふさぐ高さを書く
  const E=[[a,b],[b,c],[c,a]].sort((p,q)=>Math.hypot(q[0][0]-q[1][0],q[0][2]-q[1][2])-Math.hypot(p[0][0]-p[1][0],p[0][2]-p[1][2]))[0];const L=Math.hypot(E[0][0]-E[1][0],E[0][2]-E[1][2]);const n=Math.ceil(L/.1)+1;const y0=Math.min(a[1],b[1],c[1]),y1=Math.max(a[1],b[1],c[1]);let last=-1;for(let k=0;k<=n;k++){const i=Math.floor((E[0][0]+(E[1][0]-E[0][0])*k/n-X0)/CS),j=Math.floor((E[0][2]+(E[1][2]-E[0][2])*k/n-Z0)/CS);const q=j*NX+i;if(q===last||i<0||j<0||i>=NX||j>=NZ)continue;last=q;push(blk,q,[y0,y1]);}}}
const cell=new Map();let open=0,bl=0;for(const[k,L]of surf){L.sort((a,b)=>a[0]-b[0]);const B=blk.get(k)||[];const o=[];for(let i=0;i<L.length;i++){if(L[i][1]<0)continue;if(i+1<L.length&&L[i+1][1]>0&&L[i+1][0]-L[i][0]<.6)continue;let c=99;for(let j=i+1;j<L.length;j++)if(L[j][0]-L[i][0]>.6){c=L[j][0];break;}const f=L[i][0];if(c-f<1.85)continue;if(B.some(b=>b[0]<f+1.6&&b[1]>f+.55)){bl++;continue;}o.push([f,c]);if(c===99)open++;}if(o.length)cell.set(k,o);}
console.log('歩けるます',cell.size,'空が見える',open,'柱や壁でふさがる',bl);
// ---- つながり: 段差 0.45m 以内で隣へ移れる
const id=new Map();const comp=[];for(const[k0,o0]of cell)o0.forEach((q0,s0)=>{const kk=k0*8+s0;if(id.has(kk))return;const c=comp.length;let n=0,x=0,z=0,op=0;const st=[kk];id.set(kk,c);while(st.length){const a=st.pop(),k=a>>3,s=a&7;n++;const q=cell.get(k)[s];x+=k%NX;z+=(k/NX)|0;if(q[1]===99)op++;for(const d of[1,-1,NX,-NX]){const m=cell.get(k+d);if(m)m.forEach((r,i)=>{const b=(k+d)*8+i;if(!id.has(b)&&Math.abs(r[0]-q[0])<.45){id.set(b,c);st.push(b);}});}}comp.push({n,x:X0+x/n*CS,z:Z0+z/n*CS,op});});
console.log('かたまり',comp.map((c,i)=>({i,...c})).sort((a,b)=>b.n-a.n).slice(0,14).map(c=>`${c.i}: ${(c.n*CS*CS).toFixed(0)}m² (${c.x.toFixed(0)},${c.z.toFixed(0)}) 開口${c.op}`).join('\n '));
fs.writeFileSync(S+'/research/ug_t.json',JSON.stringify(T.map(t=>[t.t,...t.p.flat().map(v=>+v.toFixed(3))])));
fs.writeFileSync(S+'/research/ug_c.json',JSON.stringify([...cell].map(([k,o])=>[k,o.map((q,s)=>[+q[0].toFixed(3),+q[1].toFixed(2),id.get(k*8+s)])])));
