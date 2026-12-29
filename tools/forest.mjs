// 代々木公園・明治神宮の森と、代々木競技場の 2 つの体育館 (OpenStreetMap の輪郭) → data/forest.json.gz
import fs from 'fs';import zlib from 'zlib';import path from 'path';import {fileURLToPath} from 'url';
const R=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');const d=JSON.parse(fs.readFileSync(R+'/raw/osm2/park.json'));
const P=p=>[(p.lon-139.7005)*90550,-(p.lat-35.6595)*110950];const E=d.elements;const by=id=>E.find(e=>e.id===id);
const rings=e=>{if(e.type==='way')return[e.geometry.map(P)];const w=e.members.filter(m=>m.role!=='inner'&&m.geometry).map(m=>m.geometry.map(P)),o=[];while(w.length){let r=w.shift(),go=true;while(go){go=false;for(let i=0;i<w.length;i++){const a=r.at(-1),b=w[i][0],c=w[i].at(-1);const D=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<.5;if(D(a,b)){r=r.concat(w[i].slice(1));}else if(D(a,c)){r=r.concat(w[i].slice().reverse().slice(1));}else continue;w.splice(i,1);go=true;break;}}o.push(r);}return o;};
const area=r=>{let a=0;for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length];a+=p[0]*q[1]-q[0]*p[1];}return Math.abs(a/2);};
const inP=(r,x,z)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
const pick=f=>E.filter(e=>(e.geometry||e.members)&&f(e.tags||{})).flatMap(rings).filter(r=>area(r)>300);
const wood=pick(t=>t.landuse==='forest'||t.natural==='wood'),water=pick(t=>t.natural==='water'),park=rings(by(19862716)),big=pick(t=>t.leisure==='park'||t.leisure==='garden');
const g1=rings(by(101925760))[0],g2=rings(by(72541058))[0];
let sd=5;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
const T=[];let n=[0,0,0];const bld=[g1,g2];for(let z=-560,sp;z>-3250;z-=sp){const far=z<-1500;sp=far?14:10.5;for(let x=-1100;x<420;x+=sp){const X=x+(rnd()-.5)*sp*.8,Z=z+(rnd()-.5)*sp*.8;if(Math.max(Math.abs(X),Math.abs(Z))<640)continue;if(water.some(r=>inP(r,X,Z))||bld.some(r=>inP(r,X,Z)))continue;let k=-1;if(wood.some(r=>inP(r,X,Z)))k=Z<-1090&&X>-520?0:rnd()<.45?0:1;else if(park[0]&&park.some(r=>inP(r,X,Z))){if(rnd()<.3)k=rnd()<.35?0:1;}else if(big.some(r=>inP(r,X,Z)))if(rnd()<.4)k=rnd()<.6?0:1;if(k<0)continue;n[k]++;T.push(Math.round(X),Math.round(Z),Math.round((far?15:11)*(.8+.5*rnd())),k);}}
const q=r=>r.map(p=>p.map(v=>+v.toFixed(1)));const ex=[...wood,...park,...big].filter(r=>area(r)>4000).map(q);
fs.writeFileSync(R+'/game/site/data/forest.json.gz',zlib.gzipSync(JSON.stringify({t:T,ex,g1:q(g1),g2:q(g2)}),{level:9}));console.log('木',T.length/4,n,'区画',ex.length,fs.statSync(R+'/game/site/data/forest.json.gz').size);
