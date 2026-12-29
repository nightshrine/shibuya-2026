// MIYASHITA PARK の屋上: 端から端へ渡した鉄のアーチ、つる草、芝生、植え込み。アーチの本数と植物の位置は写真の印象に合わせた想像
import * as THREE from 'three';import {W} from './world.js';import {rng} from './util.js';import {Kit,kitMat,Inst,mat4} from './kit.js';
const ST=[.44,.47,.49],sm=[.45,.6,0,0];const W0=32,H0=7.6;export const park={};
// 葉: ひし形 1 枚。小さく、房にまとめて散らす
function leafGeo(l,w){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,-l/2,0,w/2,0,.02,0,l/2,0,-w/2,0,.02],3));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();return g;}
function archGeo(vine){const k=new Kit(),r=rng(vine?41:42);const at=(t,z)=>[-Math.cos(t*Math.PI)*W0/2,Math.pow(Math.sin(t*Math.PI),.8)*H0,z];const pts=[];for(let i=0;i<=16;i++)pts.push(at(i/16,0));k.tube(pts,.16,8,ST,sm,40);
 for(const t of[.14,.32,.5,.68,.86]){const a=at(t,-3.25);k.box(.09,.09,6.5,mat4(a[0],a[1],0),ST,sm);}
 if(vine){const g=leafGeo(.3,.15);for(let q=0;q<150;q++){const s=r()<.5,t=Math.pow(r(),1.3)*.36+.01,A=at(s?t:1-t,(r()-.5)*6.4),D=r()*r()*1.1,C=r();for(let i=0;i<13;i++){const a=[A[0]+(r()-.5)*.6,A[1]+(r()-.5)*.6,A[2]+(r()-.5)*.6],d=D+r()*.3,c=C*.8+r()*.2;const col=c<.7?[.09+.06*r(),.15+.08*r(),.05]:c<.92?[.24,.2,.08]:[.3,.15,.06];k.add(g,mat4(a[0],a[1]-d+.1,a[2],r()*6,r()*6,r()*6,.8+.7*r()),col,[.85,0,0,0]);}}}
 return k.build();}
function hedgeGeo(){const k=new Kit(),r=rng(43);k.box(3.6,.45,1.1,mat4(0,.22,0),[.4,.39,.37],[.85,0,0,0]);const g=leafGeo(.2,.1);for(let i=0;i<900;i++){const x=(r()-.5)*3.5,z=(r()-.5)*1.1,y=.45+r()*.85*(1-Math.abs(x)*.12);k.add(g,mat4(x,y,z,r()*6,r()*6,r()*6,.8+.6*r()),[.08+.06*r(),.14+.08*r(),.05],[.85,0,0,0]);}return k.build();}
export function buildPark(scene){const mt=kitMat({key:'park',p:{side:THREE.DoubleSide}}),r=rng(44);const lk=new Kit();lk.box(1,1,1,mat4(0,.5,0),[.1,.12,.045],[.95,0,0,0]);
 const o={mass:2,snd:'metal'};const A=[new Inst('arch0',archGeo(false),mt,{...o,far:900}),new Inst('arch1',archGeo(true),mt,{...o,far:900})],L=new Inst('lawn',lk.build(),mt,{...o,far:900,snd:'glass'}),H=new Inst('hedge',hedgeGeo(),mt,{...o,far:420,mass:1,snd:'glass'});let n=0;
 for(const P of W.parts){if(P.b.id!==928||P.A<1000)continue;const R=P.rings[0],y=P.top-P.par;const span=z=>{const x=[];for(let i=0;i<R.length;i++){const a=R[i],b=R[(i+1)%R.length];if((a[1]>z)!==(b[1]>z))x.push(a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]));}x.sort((a,b)=>a-b);return x.length<2?null:[x[0],x[x.length-1]];};
  const link=(I,i,x,z)=>(P.sg=P.sg||[]).push([I,i,x,y-1.6,z]);let k=0;for(let z=P.z1-5;z>P.z0+4;z-=6.5,k++){const s=span(z);if(!s||s[1]-s[0]<14)continue;const w=s[1]-s[0]-.6,c=(s[0]+s[1])/2,v=k%5<3?1:0;link(A[v],A[v].add(mat4(c,y,z,0,0,0,w/W0,.85+.15*w/W0,1)),c,z);n++;
   if(k%4!==3){link(L,L.add(mat4(c-w*.08,y,z,0,0,0,w*.46,.14,6.5)),c-w*.08,z);}for(const q of[-.36,.36])if(r()<.8){const x=c+q*w;link(H,H.at(x,y,z,Math.PI/2+(r()-.5)*.1,1),x,z);}}}
 for(const I of[...A,L,H])I.build(scene);park.n=n;}
