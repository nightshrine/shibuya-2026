import fs from 'fs';import zlib from 'zlib';const D=zlib.gunzipSync(fs.readFileSync(new URL('../game/site/data/dem.bin.gz',import.meta.url)));const d=new Uint16Array(D.buffer.slice(D.byteOffset,D.byteOffset+D.length));const N=Math.round(Math.sqrt(d.length));export const demN=N;
const SP=4.5,H=N*SP/2;
export function demAt(x,z){let gx=Math.min(N-1.001,Math.max(0,(x+H)/SP)),gz=Math.min(N-1.001,Math.max(0,(z+H)/SP));const i=gx|0,j=gz|0,fx=gx-i,fz=gz-j;const a=d[j*N+i]/200,b=d[j*N+i+1]/200,c=d[(j+1)*N+i]/200,e=d[(j+1)*N+i+1]/200;return fx+fz<=1?a+(b-a)*fx+(c-a)*fz:e+(c-e)*(1-fx)+(b-e)*(1-fz);}
if(process.argv[2]==='t')console.log(N,H,SP,demAt(17,33),demAt(-25,88),demAt(0,0));
