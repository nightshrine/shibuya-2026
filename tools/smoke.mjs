// 煙の粒 16 種を焼く。右・上・左から照らした明るさ (RGB) と濃さ (A)
import sharp from 'sharp';import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';import {fileURLToPath} from 'node:url';import path from 'node:path';
const K=256,G=112;
function bake(v){
 const hh=(x,y,z)=>{let n=(Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,1440662683))|0;n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296;};
 const vn=(x,y,z)=>{const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z);let a=x-X,b=y-Y,c=z-Z;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);const l=(p,q,t)=>p+(q-p)*t;return l(l(l(hh(X,Y,Z),hh(X+1,Y,Z),a),l(hh(X,Y+1,Z),hh(X+1,Y+1,Z),a),b),l(l(hh(X,Y,Z+1),hh(X+1,Y,Z+1),a),l(hh(X,Y+1,Z+1),hh(X+1,Y+1,Z+1),a),b),c);};
 const wl=(x,y,z)=>{const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z);let m=9;for(let k=-1;k<2;k++)for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const a=X+i+hh(X+i,Y+j,Z+k)-x,b=Y+j+hh(X+i+57,Y+j,Z+k)-y,c=Z+k+hh(X+i,Y+j+91,Z+k)-z;m=Math.min(m,a*a+b*b+c*c);}return 1-Math.min(1,Math.sqrt(m));};
 const den=new Float32Array(G*G*G),o=v*13.7;
 for(let z=0;z<G;z++)for(let y=0;y<G;y++)for(let x=0;x<G;x++){const X=x/G*2-1,Y=y/G*2-1,Z=z/G*2-1;const r=Math.hypot(X,Y,Z);if(r>1)continue;
  const wx=vn(X*2+o,Y*2,Z*2+5)-.5,wy=vn(X*2,Y*2+o,Z*2+9)-.5,wz=vn(X*2+3,Y*2+7,Z*2+o)-.5;const a=X+wx*.5,b=Y+wy*.5,c=Z+wz*.5;
  const w=wl(a*2.1+o,b*2.1+o*2,c*2.1+9)*.55+wl(a*4.4+o,b*4.4,c*4.4+o)*.28+wl(a*9+o,b*9+4,c*9)*.17;const f=vn(a*17,b*17+o,c*17);
  den[(z*G+y)*G+x]=Math.max(0,Math.min(1,((1-r*1.03)*1.5+(w-.52)*3.1+(f-.5)*.35)*1.9));}
 const D=(x,y,z)=>x<0||y<0||z<0||x>=G||y>=G||z>=G?0:den[((z|0)*G+(y|0))*G+(x|0)];
 const sh=(x,y,z,dx,dy,dz)=>{let s=0;for(let k=1;k<15;k++){const q=k*k*.32+k;s+=D(x+dx*q,y+dy*q,z+dz*q)*(.64*k+1);}return Math.exp(-s*.085)*.8+Math.exp(-s*.02)*.2;};
 const out=new Uint8Array(K*K*4);for(let py=0;py<K;py++)for(let px=0;px<K;px++){let T=1,r=0,t=0,l=0;const x=(px+.5)/K*G,y=(py+.5)/K*G;for(let z=G-1;z>=0;z-=1){const d=D(x,y,z);if(d<.01)continue;const a=1-Math.exp(-d*.17);r+=T*a*sh(x,y,z,1,0,0);l+=T*a*sh(x,y,z,-1,0,0);t+=T*a*sh(x,y,z,0,-1,0);T*=1-a;if(T<.02)break;}
  const A=1-T,q=A>.003?1/A:0,k=(py*K+px)*4;out[k]=Math.min(255,r*q*255);out[k+1]=Math.min(255,t*q*255);out[k+2]=Math.min(255,l*q*255);out[k+3]=Math.min(255,A*255);}
 return out;}
if(!isMainThread){parentPort.postMessage(bake(workerData));}else{const R=path.dirname(fileURLToPath(import.meta.url))+'/../';const S=K*4,buf=Buffer.alloc(S*S*4);await Promise.all([...Array(16).keys()].map(v=>new Promise((ok,ng)=>{const w=new Worker(fileURLToPath(import.meta.url),{workerData:v});w.on('message',o=>{for(let y=0;y<K;y++)buf.set(o.subarray(y*K*4,(y+1)*K*4),(((v>>2)*K+y)*S+(v&3)*K)*4);ok();});w.on('error',ng);})));
 const im=sharp(buf,{raw:{width:S,height:S,channels:4}});await im.clone().webp({quality:86,alphaQuality:90}).toFile(R+'game/site/tex/smoke.webp');await im.clone().flatten({background:'#334'}).png().toFile(R+'smoke.png');}
