// 駅とマークシティをつなぐ連絡通路 (神宮通りをまたぐ建物)。北面のガラスの割り付け・上下の帯・下が開いている高さは、国のデータ (PLATEAU) の外壁の写真から読んだ。通路の中と柱の位置は想像
import * as THREE from 'three';import {W,heightAt} from './world.js';import {Kit,kitMat,Inst,mat4} from './kit.js';import {glassMat} from './interior.js';
export const BID=887,U0=.95,BW=3.34,NB=14,Y0=1.6,GH=8.3;const D=9;
const wh=[.82,.83,.83],ste=[.62,.64,.65],sm=[.42,.35,0,0];
// 1 区画 (3.34m) ぶんの骨組みと中: 原点は壁の線の上、床の高さ。+z が外
function bay(flip,end){const k=new Kit(),w=BW;const wall=[.66,.65,.62],in1=[.7,0,.1,0];
 k.box(w,.3,D,mat4(0,-.15,-D/2),[.36,.35,.33],[.35,0,.05,0]);k.box(w,.2,D,mat4(0,GH+.1,-D/2),[.72,.72,.7],in1);k.box(w,GH,.2,mat4(0,GH/2,-D),wall,in1);
 k.box(w,.4,3.4,mat4(0,4.3,-D+1.7),[.6,.6,.58],in1);k.box(w,.05,.06,mat4(0,5.55,-D+3.4),ste,sm);for(const x of[-1.1,0,1.1])k.box(.04,1.05,.04,mat4(x,5.02,-D+3.4),ste,sm);
 for(const[y,z,l]of[[GH-.05,-2.4,.86],[GH-.05,-4.8,.86],[4.06,-7.3,.7]])k.box(w*l,.05,.2,mat4(0,y,z),[1,.96,.88],[.5,0,2.6,0]);
 k.box(.5,GH,.5,mat4(-w/2,GH/2,-D+3.6),wh,[.5,.1,.06,0]);
 // 斜めの骨 (ガラスのすぐ内側)
 const a=Math.atan2(w,GH),L=Math.hypot(w,GH);k.box(.26,L,.26,mat4(0,GH/2,-.75,0,0,flip?a:-a),wh,[.45,.2,.04,0]);
 // 縦の太い枠、細い桟
 k.box(.2,GH+.1,.34,mat4(-w/2,GH/2,.06),wh,sm);if(end)k.box(.2,GH+.1,.34,mat4(w/2,GH/2,.06),wh,sm);for(const x of[-w/6,w/6])k.box(.05,GH,.09,mat4(x,GH/2,0),ste,sm);for(let y=1.66;y<GH-.5;y+=1.66)k.box(w,.05,.09,mat4(0,y,0),ste,sm);
 if(end)k.box(.12,GH,D,mat4(end*w/2,GH/2,-D/2),wall,in1);
 // 上下の帯の目地と、下面の桁・照明
 k.box(w,.14,.3,mat4(0,GH+.06,.08),wh,sm);k.box(w,.14,.3,mat4(0,-.05,.08),wh,sm);k.box(w,.1,.16,mat4(0,-Y0+.05,.05),ste,sm);
 k.box(.42,.62,23.4,mat4(-w/2,-Y0-.31,-12.2),[.5,.51,.51],[.6,.3,0,0]);k.box(.1,.08,1.5,mat4(0,-Y0-.05,-5),[1,.97,.9],[.5,0,2.4,0]);k.box(.1,.08,1.5,mat4(0,-Y0-.05,-16),[1,.97,.9],[.5,0,2.4,0]);
 return k.build();}
function postGeo(){const k=new Kit();k.cyl(.52,.52,1,24,mat4(0,.5,0),[.62,.63,.62],[.55,.15,0,0]);return k.build();}
export const PST=[[-36,75.5],[-35,84.5],[-34,93],[-15.4,73],[-15.2,83],[-14.6,92.4],[-2.5,72.2],[-1.6,91.4]];
export function markPassage(){const P=W.parts.find(p=>p.b.id===BID&&p.lift);if(!P)return;const e=P.edges.reduce((a,b)=>b.nz<-.9&&b.L>a.L?b:a,{L:0});if(e.L<40)return;e.hole=[U0,U0+BW*NB,Y0,Y0+GH];W.psg={P,e};}
export function buildPassage(scene){if(!W.psg)return;const{P,e}=W.psg,dx=(e.r[0]-e.l[0])/e.L,dz=(e.r[1]-e.l[1])/e.L,ry=Math.atan2(e.nx,e.nz),y=P.base+Y0;const mt=kitMat({key:'psg',clean:true}),o={mass:3,snd:'metal',far:1400};
 const B=[new Inst('psg0',bay(false),mt,o),new Inst('psg1',bay(true),mt,o),new Inst('psg2',bay(false,-1),mt,o),new Inst('psg3',bay(true,1),mt,o)];const pg=new THREE.PlaneGeometry(BW-.2,GH);const gl=glassMat();gl.opacity=.16;const Gl=new Inst('psgg',pg,gl,{mass:1,snd:'glass',far:1400,cast:false});
 for(let i=0;i<NB;i++){const u=U0+BW*(i+.5),x=e.l[0]+dx*u,z=e.l[1]+dz*u;const I=i===0?B[2]:i===NB-1?B[3]:B[i%2];const link=(I,j,Y)=>(P.sg=P.sg||[]).push([I,j,x-e.nx*.6,Y,z-e.nz*.6]);link(I,I.at(x,y,z,ry),y+3);link(Gl,Gl.at(x+e.nx*.02,y+GH/2,z+e.nz*.02,ry),y+GH/2);}
 const C=new Inst('psgp',postGeo(),mt,o);const pj=[];for(const[x,z]of PST){const h=heightAt(x,z)-.3,H=P.base-h-.4;const j=C.add(mat4(x,h,z,0,0,0,1,H,1));pj.push([x,z,j,h+H]);(P.sg=P.sg||[]).push([C,j,x,P.base+1,z]);}
 for(const I of[...B,Gl,C])I.build(scene);
 const b0=W.br;W.br=(X,Y,Z)=>{if(X>-38&&X<0&&Z>71&&Z<95)for(const q of pj)if(Y<q[3]&&(X-q[0])**2+(Z-q[1])**2<.3&&C.alive[q[2]])return true;return b0(X,Y,Z);};}
