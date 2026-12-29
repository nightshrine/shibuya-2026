// 北の森 (代々木公園・明治神宮) と代々木競技場。輪郭と場所は地図データ、木の 1 本 1 本と屋根の高さの付き方は想像
import * as THREE from 'three';import {W,heightAt} from './world.js';import {loadJSON,rng,h1} from './util.js';import {std} from './shade.js';import {Kit,kitMat,mat4} from './kit.js';
export const forest={J:null};export async function loadForest(){const J=forest.J=await loadJSON('forest.json');forest.close=[];for(let i=0;i<J.t.length;i+=4)if(isClose(J.t[i],J.t[i+1]))forest.close.push([J.t[i],J.t[i+1],J.t[i+3]?1:2]);}
// 街の端から見える近い木は、街路樹と同じ作りの木にする
const isClose=(x,z)=>z>-880&&x>-420;
const inP=(r,x,z)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
// 遠くの街の箱を置いてはいけない所
export const inForest=(x,z)=>{const J=forest.J;if(z>-560||!J)return false;for(const r of[J.g1,J.g2])if(inP(r,x,z))return true;return z<-1090&&J.ex.some(r=>inP(r,x,z));};
const gy=(x,z)=>Math.max(Math.abs(x),Math.abs(z))<W.H-4?heightAt(x,z):20;
function crown(d){const g=new THREE.IcosahedronGeometry(.5,d),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);const k=.82+.36*h1(Math.round(x*50)+Math.round(y*50)*7,Math.round(z*50));p.setXYZ(i,x*k,y*k*.92+.62,z*k);}g.deleteAttribute('uv');g.computeVertexNormals();return g;}
// 吊り屋根: 外周から棟へ、反り上がる曲面
function roof(k,ring,ax,edge,ridge,col){const n=ring.length-1,S=9,pos=[],ix=[];const cx=(ax[0][0]+ax[1][0])/2,cz=(ax[0][1]+ax[1][1])/2,dx=ax[1][0]-ax[0][0],dz=ax[1][1]-ax[0][1],L2=dx*dx+dz*dz||1;const pts=[];for(let i=0;i<n;i++){const a=ring[i],b=ring[i+1],m=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/5));for(let j=0;j<m;j++)pts.push([a[0]+(b[0]-a[0])*j/m,a[1]+(b[1]-a[1])*j/m]);}
 const m=pts.length;for(let i=0;i<m;i++){const[x,z]=pts[i];const t=Math.min(1,Math.max(0,((x-ax[0][0])*dx+(z-ax[0][1])*dz)/L2)),X=ax[0][0]+dx*t,Z=ax[0][1]+dz*t,Y=ridge(t);for(let s=0;s<=S;s++){const q=s/S;pos.push(x+(X-x)*q,edge+(Y-edge)*Math.pow(q,2.1),z+(Z-z)*q);}}
 for(let i=0;i<m;i++)for(let s=0;s<S;s++){const a=i*(S+1)+s,b=((i+1)%m)*(S+1)+s;ix.push(a,b,a+1,b,b+1,a+1);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();if(g.attributes.normal.getY(4)<0){const N=g.attributes.normal;for(let i=0;i<N.array.length;i++)N.array[i]*=-1;for(let i=0;i<ix.length;i+=3)[ix[i+1],ix[i+2]]=[ix[i+2],ix[i+1]];g.setIndex(ix);}k.add(g,null,col,[.5,.35,0,0]);
 const y0=Math.min(...pts.map(p=>gy(p[0],p[1])))-1;for(let i=0;i<m;i++){const a=pts[i],b=pts[(i+1)%m],L=Math.hypot(b[0]-a[0],b[1]-a[1]);k.box(L+.1,edge-y0,.6,mat4((a[0]+b[0])/2,(edge+y0)/2,(a[1]+b[1])/2,0,-Math.atan2(b[1]-a[1],b[0]-a[0])),[.5,.49,.46],[.85,0,0,0]);}}
export function buildForest(scene){const J=forest.J,r=rng(61);const m=std({roughness:.95},{key:'forest',vPars:'varying float vTy;',vert:'vTy=position.y;',fPars:'varying float vTy;',map:'float fn=vn(vWP.xz*.9+vWP.y*.7)*.6+vn(vWP.xz*2.7+vWP.y*2.)*.4;diffuseColor.rgb=vec3(1.)*(.45+.75*fn)*mix(.4,1.,smoothstep(.1,.9,vTy));'});
 const near=[],far=[];for(let i=0;i<J.t.length;i+=4){const q=J.t.slice(i,i+4);if(isClose(q[0],q[1]))continue;(Math.hypot(q[0],q[1])<1150?near:far).push(q);}
 const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),U=new THREE.Vector3(0,1,0),C=new THREE.Color();for(const[L,d]of[[near,1],[far,0]]){const I=new THREE.InstancedMesh(crown(d),m,L.length);L.forEach(([x,z,s,k],i)=>{Q.setFromAxisAngle(U,r()*6.28);const h=s*(k?1:1.15)*(.9+.3*r());M.compose(new THREE.Vector3(x,gy(x,z)-.5,z),Q,new THREE.Vector3(s*1.25,h,s*1.25));I.setMatrixAt(i,M);const v=.8+.45*r();k?C.setRGB(.16*v,.115*v,.055*v):C.setRGB(.055*v,.085*v,.032*v);I.setColorAt(i,C);});I.frustumCulled=false;I.castShadow=false;I.receiveShadow=false;scene.add(I);forest[d?'near':'far']=I;}
 // 競技場: 大きいほうは 2 本の柱の間に棟、小さいほうは 1 本の柱へ巻き上がる
 const k=new Kit(),col=[.115,.13,.13];{const g=J.g1,y=gy(-33,-903);roof(k,g,[[-96,-911],[29,-895]],y+9,t=>y+25+9*Math.pow(Math.abs(t*2-1),2),col);for(const[x,z]of[[-96,-911],[29,-895]])k.cyl(1.6,2.4,40,12,mat4(x,y+20,z),[.52,.51,.48],[.85,0,0,0]);}
 {const g=J.g2,x=-158,z=-772,y=gy(x,z);roof(k,g,[[x,z],[x+.1,z]],y+7,()=>y+31,col);k.cyl(1.2,2,36,12,mat4(x,y+18,z),[.52,.51,.48],[.85,0,0,0]);}
 const mesh=new THREE.Mesh(k.build(),kitMat({key:'gym',p:{side:THREE.DoubleSide}}));mesh.frustumCulled=false;scene.add(mesh);forest.gym=mesh;}
