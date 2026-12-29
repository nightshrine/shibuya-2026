import sharp from 'sharp';import fs from 'fs';const R='./work/raw/ph/',O='./work/game/site/tex/';fs.mkdirSync(O,{recursive:true});
const jobs=[];
const pack=async(id,sz,q)=>{ // d: 色 / n: RG=法線, B=粗さ
 jobs.push(sharp(R+id+'_d.jpg').resize(sz,sz).webp({quality:q}).toFile(O+id+'_d.webp'));
 const n=await sharp(R+id+'_n.jpg').resize(sz,sz).removeAlpha().raw().toBuffer();const a=fs.existsSync(R+id+'_a.jpg')?await sharp(R+id+'_a.jpg').resize(sz,sz).removeAlpha().raw().toBuffer():null;
 const o=Buffer.alloc(sz*sz*3);for(let i=0;i<sz*sz;i++){o[i*3]=n[i*3];o[i*3+1]=n[i*3+1];o[i*3+2]=a?a[i*3+1]:200;}
 jobs.push(sharp(o,{raw:{width:sz,height:sz,channels:3}}).webp({quality:q+4,smartSubsample:true}).toFile(O+id+'_n.webp'));};
await pack('asphalt_02',2048,82);for(const id of ['large_grey_tiles','concrete_pavement','concrete_wall_008','concrete_wall_006','brick_wall_006','beige_wall_001','painted_plaster_wall','plastered_wall_04','corrugated_iron_02','grey_roof_01','forrest_ground_01','rubble','broken_wall','gravel_floor'])await pack(id,1024,80);
// 空: 上半球だけ、対数で 8bit に
function readHDR(f){const b=fs.readFileSync(f);let p=0;const line=()=>{let s='';while(b[p]!==10)s+=String.fromCharCode(b[p++]);p++;return s;};let l;while((l=line())!=='');const[,h,,w]=line().split(' ');const W=+w,H=+h;const o=new Float32Array(W*H*3);const sc=new Uint8Array(W*4);for(let y=0;y<H;y++){p+=4;for(let c=0;c<4;c++){let x=0;while(x<W){let n=b[p++];if(n>128){n-=128;const v=b[p++];while(n--)sc[c*W+x++]=v;}else while(n--)sc[c*W+x++]=b[p++];}}for(let x=0;x<W;x++){const e=Math.pow(2,sc[3*W+x]-136);const k=(y*W+x)*3;o[k]=sc[x]*e;o[k+1]=sc[W+x]*e;o[k+2]=sc[2*W+x]*e;}}return{W,H,o};}
const skies={dusk:'qwantani_dusk_2_puresky',day:'kloofendal_48d_partly_cloudy_puresky',night:'qwantani_night_puresky',sunset:'belfast_sunset_puresky',dusk1:'qwantani_dusk_1_puresky',table:'table_mountain_2_puresky'};const meta={};
for(const[k,id]of Object.entries(skies)){const{W,H,o}=readHDR(R+id+'.hdr');let mx=0,mi=0,avg=[0,0,0],n=0;const HH=Math.round(H*.53);const lum=[];for(let i=0;i<W*HH;i++){const l=o[i*3]*.2126+o[i*3+1]*.7152+o[i*3+2]*.0722;if(l>mx){mx=l;mi=i;}if(i%97===0)lum.push(l);const wt=Math.cos((((i/W|0)+.5)/H-.0)*Math.PI-Math.PI/2);avg[0]+=o[i*3]*wt;avg[1]+=o[i*3+1]*wt;avg[2]+=o[i*3+2]*wt;n+=wt;}lum.sort((a,b)=>a-b);
 const med=lum[lum.length>>1],p99=lum[lum.length*.995|0];const S0=1/med*.18; // 中央値を 0.18 に
 const out=Buffer.alloc(W*HH*3);for(let i=0;i<W*HH*3;i++){const v=o[i]*S0;const e=(Math.log2(Math.max(v,1/1024))+10)/16*255;out[i]=Math.max(0,Math.min(255,Math.round(e+(Math.random()-.5)*.9)));}
 await sharp(out,{raw:{width:W,height:HH,channels:3}}).webp({quality:90,smartSubsample:true}).toFile(O+'sky_'+k+'.webp');
 const u=(mi%W)/W,v=(mi/W|0)/H;meta[k]={sunU:+u.toFixed(4),sunElev:+(90-v*180).toFixed(2),maxOverMed:Math.round(mx/med),p995:+(p99/med).toFixed(2),avg:avg.map(a=>+(a/n*S0).toFixed(3))};
 await sharp(O+'sky_'+k+'.webp').resize(900).png().toFile(R+'../../sky_'+k+'.png');}
await Promise.all(jobs);console.log(meta);console.log(fs.readdirSync(O).map(f=>f+' '+(fs.statSync(O+f).size/1024|0)+'K').join('\n'));
const ks=Object.keys(skies);await sharp({create:{width:900,height:6*239,channels:3,background:'#000'}}).composite(await Promise.all(ks.map(async(k,i)=>({input:await sharp(R+'../../sky_'+k+'.png').resize(900,238,{fit:'fill'}).toBuffer(),left:0,top:i*239})))).png().toFile(R+'../../skies.png');
