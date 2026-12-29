// 小物づくりの道具: 部品を 1 つの形にまとめる Kit、吹き飛ばせる置物の集まり Inst、その物理 loose
import * as THREE from 'three';import {std,G} from './shade.js';import {heightAt,solidAt,cls} from './world.js';import {clamp} from './util.js';
const M4=THREE.Matrix4,V=THREE.Vector3,Q=THREE.Quaternion,E=THREE.Euler;
export const mat4=(x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>new M4().compose(new V(x,y,z),new Q().setFromEuler(new E(rx,ry,rz,'YXZ')),new V(sx,sy,sz));
export class Kit{constructor(){this.p=[];this.n=[];this.c=[];this.m=[];this.i=[];}
 // m = [粗さ, 金属, 発光, 色替え]
 add(g,M,c,m){const b=this.p.length/3,P=g.attributes.position,N=g.attributes.normal,v=new V(),nm=new THREE.Matrix3().getNormalMatrix(M||new M4());const fl=M&&M.determinant()<0;for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);if(M)v.applyMatrix4(M);this.p.push(v.x,v.y,v.z);v.fromBufferAttribute(N,i).applyMatrix3(nm).normalize();this.n.push(v.x,v.y,v.z);this.c.push(...c);this.m.push(...m);}
  const I=g.index;const n=I?I.count:P.count;for(let i=0;i<n;i+=3){const a=I?I.getX(i):i,q=I?I.getX(i+1):i+1,r=I?I.getX(i+2):i+2;if(fl)this.i.push(b+a,b+r,b+q);else this.i.push(b+a,b+q,b+r);}g.dispose();return this;}
 box(w,h,d,M,c,m){return this.add(new THREE.BoxGeometry(w,h,d),M,c,m);}
 rbox(w,h,d,r,M,c,m){ // 角を落とした箱
  const s=new THREE.Shape(),x=w/2-r,y=h/2-r;s.moveTo(-x-r,-y);s.lineTo(-x,-y-r);s.lineTo(x,-y-r);s.lineTo(x+r,-y);s.lineTo(x+r,y);s.lineTo(x,y+r);s.lineTo(-x,y+r);s.lineTo(-x-r,y);const g=new THREE.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelSize:r*.98,bevelThickness:r,bevelSegments:1,curveSegments:1});g.translate(0,0,-(d-2*r)/2);g.deleteAttribute('uv');return this.add(g,M,c,m);}
 cyl(r0,r1,h,s,M,c,m,open=false){return this.add(new THREE.CylinderGeometry(r1,r0,h,s,1,open),M,c,m);}
 sph(r,a,b,M,c,m){return this.add(new THREE.SphereGeometry(r,a,b),M,c,m);}
 tube(pts,r,s,c,m,seg){return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new V(...p))),seg||pts.length*3,r,s),null,c,m);}
 build(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('aCol',new THREE.Float32BufferAttribute(this.c,3));g.setAttribute('aM',new THREE.Float32BufferAttribute(this.m,4));g.setIndex(this.i);return g;}}
// 小物共通の材質
export function kitMat(o={}){return std({color:0xffffff,...(o.p||{})},{key:'kit'+(o.key||''),defines:{SSR:1,...(o.dyn?{DYN:'0.'}:{}),...(o.def||{})},uniforms:o.uniforms,
 vPars:'attribute vec3 aCol;attribute vec4 aM;varying vec3 vCo;varying vec4 vMm;varying vec3 vLp;\n#ifdef USE_INSTANCING\nattribute vec4 iT;\n#endif\n'+(o.vPars||''),
 vert:'vCo=aCol;vMm=aM;vLp=position;\n#ifdef USE_INSTANCING\nvCo=mix(vCo,vCo*iT.rgb,aM.w);vMm.z*=iT.a;\n#endif\n'+(o.vert||''),
 fPars:'varying vec3 vCo;varying vec4 vMm;varying vec3 vLp;'+(o.fPars||''),
 map:'float gr=vn3(vLp*3.1)*.6+vn3(vLp*11.)*.4;diffuseColor.rgb=vCo*(o_gr);'.replace('o_gr',o.clean?'.94+.1*gr':'.62+.62*gr')+(o.map||''),
 rough:'roughnessFactor=clamp(vMm.x*(.8+.4*gr)*mix(1.,.75,uWet),.03,1.);',metal:'metalnessFactor=vMm.y;',...(o.normal?{normal:o.normal}:{}),emis:'totalEmissiveRadiance=vCo*vMm.z*max(uNight,.35)*uLit;'+(o.emis||'')});}
// ---- 吹き飛ばせる置物
export const all=[];const CS=10;export const pgrid=new Map();const key=(x,z)=>Math.floor(x/CS)*8192+Math.floor(z/CS);
const tm=new M4(),tp=new V(),tq=new Q(),ts=new V(),to=new V();
export class Inst{
 constructor(name,geo,mat,o={}){this.name=name;this.geo=geo;this.mat=mat;this.o=o;this.d=[];this.t=[];this.ex=o.extra||{};this.exd={};for(const k in this.ex)this.exd[k]=[];geo.computeBoundingBox();const b=geo.boundingBox;this.com=o.com||new V((b.min.x+b.max.x)/2,(b.min.y+b.max.y)/2,(b.min.z+b.max.z)/2);this.hx=new V().subVectors(b.max,b.min).multiplyScalar(.5);all.push(this);}
 add(M,tint=[1,1,1,1],ex,link){const i=this.d.length/16;this.d.push(...M.elements);this.t.push(...tint);for(const k in this.ex)this.exd[k].push(...ex[k]);(this.link||(this.link=[])).push(link||null);return i;}
 at(x,y,z,ry=0,s=1,tint,ex,link){return this.add(mat4(x,y,z,0,ry,0,s),tint,ex,link);}
 build(scene,cap){const n=this.n=this.d.length/16;const o=this.o,ks=Object.keys(this.ex);this.scene=scene;const TS=o.tile||160;
  // 区画ごとの描画 (動かない分)
  const by=new Map();if(!o.nogrid2)for(let i=0;i<n;i++){const k=o.one?0:Math.floor(this.d[i*16+12]/TS)*512+Math.floor(this.d[i*16+14]/TS);let a=by.get(k);if(!a)by.set(k,a=[]);a.push(i);}
  this.lt=new Int32Array(n);this.lj=new Int32Array(n);this.tiles=[];
  const mk=(N,cnt)=>{const g=new THREE.BufferGeometry();for(const k in this.geo.attributes)g.setAttribute(k,this.geo.attributes[k]);g.setIndex(this.geo.index);const m=new THREE.InstancedMesh(g,this.mat,N);m.count=cnt;const t=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4);g.setAttribute('iT',t);for(const k of ks)g.setAttribute(k,new THREE.InstancedBufferAttribute(new Float32Array(N*this.ex[k]),this.ex[k]));m.castShadow=o.cast!==false;m.receiveShadow=true;if(o.depth)m.customDepthMaterial=o.depth;scene.add(m);return m;};
  for(const ids of by.values()){const m=mk(ids.length,ids.length);const T={m,ids,x:0,z:0,r:0};const ti=this.tiles.length;ids.forEach((i,j)=>{this.lt[i]=ti;this.lj[i]=j;for(let q=0;q<16;q++)m.instanceMatrix.array[j*16+q]=this.d[i*16+q];for(let q=0;q<4;q++)m.geometry.attributes.iT.array[j*4+q]=this.t[i*4+q];for(const k of ks)for(let q=0;q<this.ex[k];q++)m.geometry.attributes[k].array[j*this.ex[k]+q]=this.exd[k][i*this.ex[k]+q];});m.computeBoundingSphere();m.frustumCulled=!o.one;T.x=m.boundingSphere.center.x;T.y=m.boundingSphere.center.y;T.z=m.boundingSphere.center.z;T.r=m.boundingSphere.radius;T.orig=m.instanceMatrix.array.slice();this.tiles.push(T);}
  // 吹き飛んだ分
  this.cap=cap||Math.min(o.pool||120,Math.max(n,1));this.pool=mk(this.cap,this.cap);this.pool.instanceMatrix.array.fill(0);this.pool.instanceMatrix.setUsage(THREE.DynamicDrawUsage);this.pool.frustumCulled=false;this.pool.visible=false;this.pn=0;this.alive=new Uint8Array(n+this.cap);this.d=null;this.t=null;this.exd=null;
  if(o.compact)for(const m of[this.tiles[0].m,this.pool]){m.userData.M=m.instanceMatrix.array.slice();m.userData.T=m.geometry.attributes.iT.array.slice();m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.geometry.attributes.iT.setUsage(THREE.DynamicDrawUsage);}
  this.alive.fill(1,0,n);if(!o.nogrid)for(let i=0;i<n;i++)this.reg(i);return this;}
 // 見える分だけを詰めて描く (車)
 compact(c,d,ct){for(const m of[this.tiles[0].m,this.pool]){const M=m.userData.M,T=m.userData.T,A=m.instanceMatrix.array,B=m.geometry.attributes.iT.array;let n=0;for(let k=0;k<M.length;k+=16){if(M[k+15]===0||M[k+13]<-300)continue;const x=M[k+12]-c.x,y=M[k+13]-c.y,z=M[k+14]-c.z,l=Math.hypot(x,y,z);if(l>520||l<3.6)continue;if(l>38&&(x*d.x+y*d.y+z*d.z)/l<ct)continue;for(let q=0;q<16;q++)A[n*16+q]=M[k+q];for(let q=0;q<4;q++)B[n*4+q]=T[k/4+q];n++;}m.count=n;m.visible=n>0;if(n){const a=m.instanceMatrix,b=m.geometry.attributes.iT;a.clearUpdateRanges();a.addUpdateRange(0,n*16);a.needsUpdate=true;b.clearUpdateRanges();b.addUpdateRange(0,n*4);b.needsUpdate=true;}}}
 tint(i,a){const[m,j]=this.loc(i);const T=m.userData.T||m.geometry.attributes.iT.array;if(T[j*4+3]===a)return;T[j*4+3]=a;if(!m.userData.T)m.geometry.attributes.iT.needsUpdate=true;}
 loc(i){return i>=this.n?[this.pool,i-this.n]:[this.tiles[this.lt[i]].m,this.lj[i]];}
 arr(i){const p=i>=this.n,m=p?this.pool:this.tiles[this.lt[i]].m;return[m.userData.M||m.instanceMatrix.array,(p?i-this.n:this.lj[i])*16];}
 pos(i,o=new V()){const[e,k]=this.arr(i);return o.set(e[k+12]+e[k]*this.com.x+e[k+4]*this.com.y+e[k+8]*this.com.z,e[k+13]+e[k+1]*this.com.x+e[k+5]*this.com.y+e[k+9]*this.com.z,e[k+14]+e[k+2]*this.com.x+e[k+6]*this.com.y+e[k+10]*this.com.z);}
 reg(i){const p=this.pos(i,to);const k=key(p.x,p.z);let a=pgrid.get(k);if(!a)pgrid.set(k,a=[]);a.push({s:this,i,x:p.x,y:p.y,z:p.z});}
 setM(i,M){const[a,k]=this.arr(i);M.toArray(a,k);this.mark(i);}
 mark(i){if(this.o.compact)return;if(i>=this.n)this.pd=true;else{const m=this.tiles[this.lt[i]].m,j=this.lj[i];m.instanceMatrix.addUpdateRange(j*16,16);m.instanceMatrix.needsUpdate=true;}}
 flush(){if(this.pd){this.pd=false;this.pool.visible=true;this.pool.instanceMatrix.needsUpdate=true;}}
 cull(cx,cy,cz,k){const f=this.o.far*k;if(!f)return;for(const T of this.tiles)T.m.visible=Math.hypot(T.x-cx,T.y-cy,T.z-cz)-T.r<f;}
 shadow(on){for(const T of this.tiles)T.m.castShadow=on;this.pool.castShadow=on;}
 hide(i){this.alive[i]=0;const[a,k]=this.arr(i);a.fill(0,k,k+16);this.mark(i);const l=i<this.n&&this.link&&this.link[i];if(l&&l.off)l.off(true);}
 // 動かない分から外して、飛ぶ分の枠へ移す
 lift(i){if(i>=this.n)return i;const s=this.pn++%this.cap,j=this.n+s;for(let q=loose.length-1;q>=0;q--)if(loose[q].s===this&&loose[q].i===j){loose[q]=loose[loose.length-1];loose.pop();}const[a,k]=this.arr(i);const P=this.pool;(P.userData.M||P.instanceMatrix.array).set(a.subarray(k,k+16),s*16);const m=this.tiles[this.lt[i]].m,lj=this.lj[i];const cp=(n,w)=>{const cm=n==='iT'&&P.userData.T;const A=cm?m.userData.T:m.geometry.attributes[n].array,B=P.geometry.attributes[n],Z=cm||B.array;for(let q=0;q<w;q++)Z[s*w+q]=A[lj*w+q];B.needsUpdate=true;};cp('iT',4);for(const n in this.ex)cp(n,this.ex[n]);this.hide(i);this.pd=!this.o.compact;return j;}
 launch(i,v,w){if(!this.alive[i])return null;const lk=i<this.n&&this.link&&this.link[i];i=this.lift(i);this.alive[i]=0;const[a,k]=this.arr(i);tm.fromArray(a,k).decompose(tp,tq,ts);const b={s:this,i,p:this.pos(i),q:tq.clone(),sc:ts.clone(),v:v.clone(),w:w.clone(),t:0,rest:0,hx:this.hx.clone().multiply(ts)};loose.push(b);if(lk&&lk.leaf&&!lk.leafGone){const[L,j]=lk.leaf;b.fol=[L,j];}return b;}
 reset(){if(this.o.compact)this.pool.userData.M.fill(0);for(const T of this.tiles){(T.m.userData.M||T.m.instanceMatrix.array).set(T.orig);T.m.instanceMatrix.clearUpdateRanges();T.m.instanceMatrix.needsUpdate=true;}this.pool.instanceMatrix.array.fill(0);this.pool.instanceMatrix.needsUpdate=true;this.pn=0;this.alive.fill(0);this.alive.fill(1,0,this.n);if(!this.o.nogrid)for(let i=0;i<this.n;i++)this.reg(i);for(const l of this.link||[])if(l&&l.off)l.off(false);}
}
export function cullProps(c,k=1){for(const s of all)if(s.tiles)s.cull(c.x,c.y,c.z,k);}
export function smallShadows(on){for(const s of all)if(s.tiles&&s.o.cast!==false&&s.o.small)s.shadow(on);}
export function resetProps(){loose.length=0;pgrid.clear();for(const s of all)if(s.tiles)s.reset();}
export const loose=[];export const hooks={impact:null};
const R=new M4(),dq=new Q(),ax=new V();
export function writeBody(b){R.makeRotationFromQuaternion(b.q);to.copy(b.s.com).multiply(b.sc).applyMatrix4(R);tm.compose(tp.copy(b.p).sub(to),b.q,b.sc);b.s.setM(b.i,tm);if(b.fol)b.fol[0].setM(b.fol[1],tm);}
export function stepLoose(dt){let k=0;for(let j=0;j<loose.length;j++){const b=loose[j];b.t+=dt;if(b.rest>.6&&!b.held){if(b.s.o.onRest)b.s.o.onRest(b);continue;}
  if(!b.held){b.v.y-=18*dt;const sp=b.v.length();if(sp>.1){const dr=1-Math.min(.5,sp*.0016*dt*(b.s.o.drag||1));b.v.multiplyScalar(dr);}
   const n=Math.min(4,Math.ceil(sp*dt/2.5)||1),h=dt/n;let hit=null;for(let q=0;q<n;q++){const ox=b.p.x,oy=b.p.y,oz=b.p.z;b.p.addScaledVector(b.v,h);if(sp>2.5&&b.t>.05){const P=solidAt(b.p.x,b.p.y,b.p.z);if(P){hit=P;b.p.set(ox,oy,oz);break;}}}
   if(hit){if(hooks.impact)hooks.impact(b,sp,hit);if(b.p.y>hit.top-1.2&&b.v.y<0){b.v.y*=-.3;b.v.x*=.7;b.v.z*=.7;}else{b.v.x*=-.35;b.v.z*=-.35;b.v.y*=.7;}b.w.multiplyScalar(.7);}
  }else b.p.addScaledVector(b.v,dt);
  const wl=b.w.length();if(wl>1e-3){dq.setFromAxisAngle(ax.copy(b.w).divideScalar(wl),Math.min(wl*dt,1.2));b.q.premultiply(dq).normalize();}
  R.makeRotationFromQuaternion(b.q);const e=R.elements;const su=Math.abs(e[1])*b.hx.x+Math.abs(e[5])*b.hx.y+Math.abs(e[9])*b.hx.z;const g=heightAt(b.p.x,b.p.z)+(b.s.o.sink?-b.s.o.sink:0);
  if(b.p.y-su<g&&!b.held){const vy=b.v.y;b.p.y=g+su;if(vy<-3){if(hooks.impact)hooks.impact(b,-vy,null);b.v.y=-vy*(b.s.o.bounce||.28);b.w.multiplyScalar(.75);b.w.x+=(Math.random()-.5)*-vy*.12;b.w.z+=(Math.random()-.5)*-vy*.12;}else b.v.y=Math.max(0,vy);const f=Math.exp(-dt*(b.s.o.fric||2.2));b.v.x*=f;b.v.z*=f;b.w.multiplyScalar(Math.exp(-dt*3));
   // 一番低い姿勢へ倒す
   const hs=[b.hx.x,b.hx.y,b.hx.z];let mi=0;for(let a=1;a<3;a++)if(hs[a]<hs[mi])mi=a;const uy=e[mi*4+1];if(b.s.o.upright){}else if(Math.abs(uy)<.995){const sg=uy<0?-1:1;ax.set(e[mi*4]*sg,e[mi*4+1]*sg,e[mi*4+2]*sg);const cx=-ax.z,cz=ax.x;b.w.x+=cx*14*dt;b.w.z+=cz*14*dt;}
   if(b.v.lengthSq()<.5&&b.w.lengthSq()<.35)b.rest+=dt;else b.rest=Math.max(0,b.rest-dt);}
  writeBody(b);if(b.p.y<-60)b.rest=9;k++;}
 // 寝た物は外す
 for(let j=loose.length-1;j>=0;j--)if(loose[j].rest>.6&&!loose[j].held){const b=loose[j];if(!b.s.o.keep){b.s.alive[b.i]=1;if(b.s.o.nogrid!==true)b.s.reg(b.i);}loose[j]=loose[loose.length-1];loose.pop();}
 for(const s of all)if(s.tiles)s.flush();return k;}
// 半径内の置物を集める
export function propsNear(x,y,z,r,f){const a0=Math.floor((x-r)/CS),a1=Math.floor((x+r)/CS),b0=Math.floor((z-r)/CS),b1=Math.floor((z+r)/CS);for(let a=a0;a<=a1;a++)for(let b=b0;b<=b1;b++){const l=pgrid.get(a*8192+b);if(!l)continue;for(let j=l.length-1;j>=0;j--){const o=l[j];if(!o.s.alive[o.i]){l[j]=l[l.length-1];l.pop();continue;}const dx=o.x-x,dy=o.y-y,dz=o.z-z;const d=Math.hypot(dx,dy,dz);if(d<r+Math.min(3,o.s.hx.y*.5))f(o,d,dx,dy,dz);}}}
const vv=new V(),ww=new V();
export function blastProps(x,y,z,r,f,up=.5){let n=0;propsNear(x,y,z,r,(o,d,dx,dy,dz)=>{const k=1-d/(r+3);const m=f*(.35+.65*k)/(o.s.o.mass||1)*(.7+.6*Math.random());const L=Math.max(d,.5);vv.set(dx/L*m,(dy/L*.5+up)*m,dz/L*m);ww.set((Math.random()-.5),(Math.random()-.5),(Math.random()-.5)).multiplyScalar(m*.35/(1+o.s.hx.y*.3));o.s.launch(o.i,vv,ww);n++;});return n;}
