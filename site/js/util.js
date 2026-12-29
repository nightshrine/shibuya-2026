import * as THREE from 'three';
// 通信が一瞬切れても始められるように、3 回まで取り直す
const get=async(u,o)=>{for(let i=0;;i++)try{const r=await fetch(u,o);if(!r.ok)throw new Error(u+' '+r.status);return r;}catch(e){if(i>2)throw e;await new Promise(r=>setTimeout(r,300*(i+1)));}};
export const HR=640;                 // 作り込む範囲の半径 (m)
export const V3=THREE.Vector3;
export function rng(s){s=(s*2654435761)>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
export const h1=(a,b=0,c=0)=>{const s=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return s-Math.floor(s);};
export const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
export const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
const VER='3';
export async function loadBin(u){const r=await get('data/'+u+'.gz?v='+VER);if(!r.ok)throw new Error(u+' '+r.status);const ab=await r.arrayBuffer();const b=new Uint8Array(ab);if(b[0]!==0x1f||b[1]!==0x8b)return ab;return new Response(new Blob([ab]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();}
export async function loadJSON(u){return JSON.parse(new TextDecoder().decode(await loadBin(u)));}
const tl=new THREE.TextureLoader();
export function tex(u,{srgb=false,rep=true,aniso=8,mip=true,flip=false}={}){return new Promise((ok,ng)=>tl.load(u,t=>{if(srgb)t.colorSpace=THREE.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=aniso;t.flipY=flip;t.generateMipmaps=mip;if(!mip)t.minFilter=THREE.LinearFilter;ok(t);},undefined,ng));}
export async function texArray(urls,size,srgb){const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d',{willReadFrequently:true});const d=new Uint8Array(size*size*4*urls.length);await Promise.all(urls.map(async(u,i)=>{const im=await createImageBitmap(await(await get(u)).blob(),{colorSpaceConversion:'none'});g.drawImage(im,0,0,size,size);d.set(g.getImageData(0,0,size,size).data,i*size*size*4);}));const t=new THREE.DataArrayTexture(d,size,size,urls.length);t.format=THREE.RGBAFormat;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t;}
export const area2=r=>{let s=0;for(let i=0,n=r.length;i<n;i++){const a=r[i],b=r[(i+1)%n];s+=a[0]*b[1]-b[0]*a[1];}return s/2;};
export const inPoly=(p,x,z)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
// 頂点をためて BufferGeometry にする
export class Geo{constructor(at){this.at=at;this.d={};for(const k in at)this.d[k]=[];this.i=[];this.n=0;}
 v(o){for(const k in this.at){const s=o[k];const n=this.at[k];if(n===1)this.d[k].push(s);else for(let i=0;i<n;i++)this.d[k].push(s[i]);}return this.n++;}
 q(a,b,c,d){this.i.push(a,b,c,a,c,d);}
 build(){const g=new THREE.BufferGeometry();for(const k in this.at)g.setAttribute(k,new THREE.Float32BufferAttribute(this.d[k],this.at[k]));g.setIndex(this.n>65535?new THREE.Uint32BufferAttribute(this.i,1):new THREE.Uint16BufferAttribute(this.i,1));return g;}}
