// 裏通りの電柱と電線、道玄坂・宮益坂・ハチ公前の街路樹の冬の電飾。電柱の置き場所は道幅と建物から決めた想像
import * as THREE from 'three';import {W,groundY,heightAt} from './world.js';import {h1,rng} from './util.js';import {loadJSON} from './util.js';import {Kit,kitMat,Inst,mat4} from './kit.js';
export const street={J:null,n:0};export async function loadStreet(){street.J=await loadJSON('poles.json');}
const CO=[.42,.41,.39],DK=[.05,.052,.055],GY=[.36,.38,.39],WH=[.72,.72,.7];
function poleGeo(tr){const k=new Kit(),m=[.85,0,0,0],s=[.5,.6,0,0];k.cyl(.17,.1,11.2,12,mat4(0,5.6,0),CO,m);
 for(const y of[10.5,9.55]){k.box(1.7,.085,.085,mat4(0,y,.12),GY,s);for(const x of[-.72,0,.72]){k.cyl(.035,.05,.17,8,mat4(x,y+.12,.12),WH,[.25,0,0,0]);}}
 for(const y of[7.7,7.45,7.2])k.cyl(.04,.04,.1,8,mat4(0,y,.17),WH,[.25,0,0,0]);k.box(.5,.06,.06,mat4(0,6.35,.14),GY,s);k.box(.2,.32,.16,mat4(.16,6.05,.16),DK,[.6,0,0,0]);
 for(let i=0;i<12;i++)k.cyl(.011,.011,.16,5,mat4((i%2?1:-1)*.2,2.6+i*.42,0,0,0,Math.PI/2),GY,s);
 k.cyl(.182,.18,1.1,12,mat4(0,1.15,0),[.62,.42,.03],[.6,0,0,0],true);for(let i=0;i<3;i++)k.cyl(.184,.183,.16,12,mat4(0,.8+i*.36,0),DK,[.6,0,0,0],true);k.box(.13,.34,.012,mat4(0,2.25,.165),WH,[.5,0,0,0]);
 if(tr){for(const x of[-.42,.42]){k.cyl(.25,.25,.72,16,mat4(x,8.55,.3),GY,[.5,.25,0,0]);k.cyl(.2,.26,.08,16,mat4(x,8.95,.3),GY,[.5,.25,0,0]);for(const q of[-.1,.1])k.cyl(.025,.035,.16,6,mat4(x+q,9.05,.3),WH,[.25,0,0,0]);}k.box(1.3,.07,.5,mat4(0,8.15,.24),GY,s);}
 return k.build();}
// 電線: 断面が三角の細い管。遠くでも消えないよう、画面で 1 点ほどの太さを保つ
class Wire{constructor(){this.p=[];this.n=[];this.c=[];this.m=[];this.i=[];}
 run(a,b,sag,r,col,seg){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],L=Math.hypot(dx,dz)||1,sx=-dz/L,sz=dx/L;const o=this.p.length/3;for(let i=0;i<=seg;i++){const t=i/seg,y=a[1]+dy*t-sag*4*t*(1-t),x=a[0]+dx*t,z=a[2]+dz*t;for(let k=0;k<3;k++){const A=k*2.0944+1.5708,cs=Math.cos(A),sn=Math.sin(A);const nx=sx*cs,ny=sn,nz=sz*cs;this.p.push(x+nx*r,y+ny*r,z+nz*r);this.n.push(nx,ny,nz);this.c.push(...col);this.m.push(.7,0,0,0);}}
  for(let i=0;i<seg;i++)for(let k=0;k<3;k++){const q=o+i*3+k,w=o+i*3+(k+1)%3;this.i.push(q,q+3,w,w,q+3,w+3);}}}
function illumGeo(){const k=new Kit(),r=rng(77);const g=new THREE.TetrahedronGeometry(.04);g.setIndex([0,1,2,3,4,5,6,7,8,9,10,11]);const put=(x,y,z)=>k.add(g.clone(),mat4(x,y,z,r()*6,r()*6,0),[1,.62,.26],[.4,0,9,0]);
 for(let i=0;i<60;i++){const a=i*.62;put(Math.cos(a)*.2,.5+i*.045,Math.sin(a)*.2);}
 for(let b=0;b<9;b++){const A=b*.698+r()*.4,R=1.5+r()*.9,Y=4.7+r()*2.1;for(let i=0;i<22;i++){const t=(i+r()*.5)/22,q=i*1.1;put(Math.cos(A)*R*t+Math.cos(q)*.09,3.1+(Y-3.1)*t+Math.sin(q)*.07,Math.sin(A)*R*t+Math.sin(q)*.09);}}return k.build();}
export function buildStreet(scene){const J=street.J,mt=kitMat();const w=new Wire(),sp=[];const Y=J.p.map(p=>groundY(p[0],p[1]));const at=(i,x,y,z)=>{const[px,pz,a]=J.p[i],c=Math.cos(a),s=Math.sin(a);return[px+x*c+z*s,Y[i]+y,pz-x*s+z*c];};
 const of=J.p.map(()=>[]);const span=(f,...ids)=>{const i0=w.i.length;f();const S={i0,i1:w.i.length,d:0};sp.push(S);for(const i of ids)of[i].push(S);};const BK=[.018,.018,.02];
 J.w.forEach(([a,b],q)=>span(()=>{const ca=Math.cos(J.p[a][2]-J.p[b][2])<0?-1:1,L=Math.hypot(J.p[a][0]-J.p[b][0],J.p[a][1]-J.p[b][1]),g=L*.012;for(const x of[-.72,0,.72])w.run(at(a,x,10.68,.12),at(b,x*ca,10.68,.12),g,.009,BK,8);for(const y of[7.7,7.45,7.2])w.run(at(a,0,y,.2),at(b,0,y,.2),g*1.1,.01,BK,8);w.run(at(a,-.2,6.4,.16),at(b,-.2*ca,6.4,.16),g*1.4,.022,BK,8);if(h1(q,3)<.6)w.run(at(a,.2,6.4,.16),at(b,.2*ca,6.4,.16),g*1.7,.016,BK,8);},a,b));
 J.d.forEach(([i,x,z])=>span(()=>w.run(at(i,0,7.3,.2),[x,heightAt(x,z)+5.1+h1(x,z)*.8,z],.22,.008,BK,5),i));
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(w.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(w.n,3));g.setAttribute('aCol',new THREE.Float32BufferAttribute(w.c,3));g.setAttribute('aM',new THREE.Float32BufferAttribute(w.m,4));g.setIndex(new THREE.BufferAttribute(new Uint32Array(w.i),1));const src=g.index.array.slice();
 const M=new THREE.Mesh(g,kitMat({key:'wire',vert:'transformed+=normal*max(0.,length(cameraPosition-position)*.00045-.009);'}));M.frustumCulled=false;scene.add(M);street.wire=M;
 const cut=(i,v)=>{for(const S of of[i]){const was=S.d>0;S.d=Math.max(0,S.d+(v?1:-1));const now=S.d>0;if(was===now)continue;if(now)g.index.array.fill(0,S.i0,S.i1);else g.index.array.set(src.subarray(S.i0,S.i1),S.i0);g.index.addUpdateRange(S.i0,S.i1-S.i0);g.index.needsUpdate=true;}};
 M.onAfterRender=()=>{if(g.index.updateRanges.length)g.index.clearUpdateRanges();};
 for(const v of[0,1]){const I=new Inst('pole'+v,poleGeo(v),mt,{far:420,mass:3,snd:'metal'});J.p.forEach((p,i)=>{if(p[3]!==v)return;const st={v:false};I.at(p[0],Y[i],p[1],p[2],1,undefined,null,{off:q=>{if(q===st.v)return;st.v=q;cut(i,q);}});});I.build(scene);}
 // 電飾
 {const t=W.net.trees,N=t.length,ids=[...J.t];for(let i=N-8;i<N-2;i++)ids.push(i);const I=new Inst('illum',illumGeo(),kitMat({key:'illum',vPars:'uniform float uNight;',vert:'transformed*=step(.5,uNight);'}),{far:380,nogrid:true,mass:1,snd:'glass'});for(const i of ids){const[x,z,k]=t[i];const s=(k===1?1.05:k===2?.85:1)*(.8+.45*h1(i,2.2));I.at(x,groundY(x,z),z,h1(i,1)*6.28,s);}I.build(scene);street.il=I;}
 street.n=J.p.length;}
