// 超人の操作と動き
import * as THREE from 'three';import {W,groundY,heightAt,solidAt,floorAt,rayCity} from './world.js';import {clamp,lerp,damp,smooth} from './util.js';import {hero,poseHero,placeHero,stepCape,joint} from './hero.js';import {cam,shakeAt} from './cam.js';import {puff,ring,dust,shell,wave as warp,rubble,glass,sparks,light,explode} from './fx.js';import {damage} from './destroy.js';import {blastPeople,scare} from './people.js';import {blastProps,propsNear} from './kit.js';import {hitCars,cars} from './cars.js';import {scar} from './ground.js';import {snd} from './sound.js';
const V=THREE.Vector3;const UP=new V(0,1,0);
export const pl={pos:new V(4,0,16),vel:new V(),mode:'ground',yaw:Math.PI,charge:0,chg:false,land:0,landT:0,act:null,actT:9,alt:false,aim:new V(0,0,1),boost:false,sp:0,wall:new V(),air:0,sb:false,sd:1,stun:0,smash:0,wk:0,fl:0,on:{},alt0:0};
export const HU={walk:1.45,run:5.2,g:9.8,jump:3.3};
export const key={};export const inp={x:0,z:0};
const f=new V(),r=new V(),w=new V(),n=new V(),t1=new V(),t2=new V();
export function normalAt(x,y,z,R=1){n.set(0,0,0);for(let i=0;i<16;i++){const a=i*.3927;const c=Math.cos(a),s=Math.sin(a);if(solidAt(x+c*R,y,z+s*R)){n.x-=c;n.z-=s;}}const l=n.length();return l>.01?n.divideScalar(l):n.set(0,0,0);}
const solid2=(x,y,z)=>solidAt(x,y+.55,z)||solidAt(x,y+1.55,z);
function punchThrough(p,v,sp){const k=Math.min(1,sp/200);const d=t1.copy(v).normalize();const R=3.6+k*3.4;const x=p.x+d.x*1.6,y=p.y+1+d.y*1.6,z=p.z+d.z*1.6;const c=damage(x,y,z,R,{dx:v.x*.22,dy:v.y*.2,dz:v.z*.22,fx:.8});if(!c)return false;shell(x,y,z,R*2.4,.35,[.7,.85,1],1.4,d.clone(),.4);glass(x,y,z,16,16,{dx:v.x*.2,dy:3,dz:v.z*.2});dust(x,y,z,R*.9,4);if(pl.smash<=0){snd.crash(x,y,z,.9);shakeAt(x,y,z,.42);warp(x,y,z,18,.4,.03);pl.smash=.09;if(pl.on.smash)pl.on.smash();}v.multiplyScalar(.965);return true;}
// 人の速さのとき: 進む向きを少しずつ振って、壁や改札機に沿って抜ける
const SA=[0,.35,-.35,.7,-.7,1.05,-1.05,1.35,-1.35];
function slide(p,v,h){for(const e of[.22,0])for(const a of SA){const k=Math.cos(a),q=Math.sin(a),x=(v.x*k-v.z*q)*k,z=(v.x*q+v.z*k)*k,l=Math.hypot(x,z);if(l<.01)return 0;const dx=x/l,dz=z/l,X=p.x+x*h,Z=p.z+z*h;if(solid2(X,p.y,Z)||solid2(X+dx*.34,p.y,Z+dz*.34)||e&&(solid2(X-dz*e,p.y,Z+dx*e)||solid2(X+dz*e,p.y,Z-dx*e)))continue;p.x=X;p.z=Z;if(!e){const q=normalAt(X,p.y+.9,Z,.34);if(!solid2(X+q.x*.02,p.y,Z+q.z*.02)){p.x+=q.x*.02;p.z+=q.z*.02;}}p.y+=v.y*h;if(a){v.x=x;v.z=z;}return Math.abs(a)>1?2:1;}return 0;}
function move(dt){const p=pl.pos,v=pl.vel;const L=v.length()*dt;const st=Math.max(1,Math.ceil(L/.55));const h=dt/st;let hit=false;const fast=()=>Math.hypot(v.x,v.z)>38&&pl.boost&&!pl.climb||v.length()>62;
 for(let i=0;i<st;i++){const nx=p.x+v.x*h,ny=p.y+v.y*h,nz=p.z+v.z*h;const ly=Math.max(ny,p.y);
  if(solid2(nx+Math.sign(v.x)*.3,ly,nz+Math.sign(v.z)*.3)||solid2(nx,ly,nz)){
   if(v.y<-1&&!solid2(p.x+v.x*h,p.y+.4,p.z+v.z*h)){p.set(nx,ny,nz);continue;}// 上から降りた
   if(fast()){const sp=v.length();if(punchThrough(p,v,sp)){p.set(nx,ny,nz);continue;}}
   if(!pl.climb&&pl.mode==='ground'&&Math.hypot(v.x,v.z)<15){const k=slide(p,v,h);if(k){hit=hit||k>1;if(k>1)pl.wall.copy(normalAt(nx,p.y+.9,nz,1.1));continue;}}
   hit=true;const q=normalAt(nx,p.y+.9,nz,1.1);if(q.lengthSq()<.1){// 埋まった
    q.copy(v).multiplyScalar(-1);q.y=0;if(q.lengthSq()<.01)q.set(0,0,1);q.normalize();}
   pl.wall.copy(q);const d=v.x*q.x+v.z*q.z;if(d<0){v.x-=q.x*d;v.z-=q.z*d;}const mx=p.x+v.x*h+q.x*.03,mz=p.z+v.z*h+q.z*.03;if(!solid2(mx,p.y,mz)){p.x=mx;p.z=mz;}else for(let k=1;k<9;k++){if(!solid2(p.x+q.x*.25*k,p.y,p.z+q.z*.25*k)){p.x+=q.x*.25*k;p.z+=q.z*.25*k;break;}}
   // 天井
   if(v.y>0&&solidAt(p.x,p.y+1.95+v.y*h,p.z)){if(v.y>30&&punchThrough(p,v,v.length())){p.y+=v.y*h;}else v.y=0;}else p.y+=v.y*h;
  }else p.set(nx,ny,nz);}
 return hit;}
function landing(vy,part){const p=pl.pos;const k=clamp((vy-16)/80,0,1.6);pl.landT=k>0?.28+.3*Math.min(1,k):.0;if(k<=0){snd.step(.6);return;}pl.land=1;const R=5+k*13;const y=p.y;snd.boom(p.x,y,p.z,.35+.6*k);shakeAt(p.x,y,p.z,.25+.55*k);ring(p.x,p.z,R,Math.min(36,14+k*22)|0,undefined,.9);warp(p.x,y+.5,p.z,R*2.4,.5,.03+.02*k);shell(p.x,y,p.z,R*1.3,.4,[.6,.8,1],1,null,.35);rubble(p.x,y+.3,p.z,(8+k*34)|0,9+10*k,.3+.25*k);if(!part)scar(p.x,p.z,R*.3,.9);blastPeople(p.x,y,p.z,R*1.6,13+14*k);hitCars(p.x,y,p.z,R*1.25,12+15*k);blastProps(p.x,y+.5,p.z,R*1.2,13+12*k);scare(p.x,p.z,60+60*k);if(part&&k>.35)damage(p.x,y-1.5,p.z,3+5*k,{fx:.6});if(pl.on.land)pl.on.land(k);}
export function jump(k){const v=pl.vel;const u=k<.12?13.5:18+k*76;v.y=u;f.set(Math.sin(cam.yaw),0,Math.cos(cam.yaw));if(k>.12&&(inp.x||inp.z)){wish();v.addScaledVector(w,k*34);}pl.mode='air';pl.air=0;pl.pos.y+=.12;const p=pl.pos;if(k>.12){snd.leap(k);ring(p.x,p.z,3+k*9,(10+k*18)|0,undefined,1);warp(p.x,p.y,p.z,8+k*22,.4,.03);shell(p.x,p.y,p.z,4+k*12,.35,[.6,.8,1],.9,UP,.3);if(floorAt(p.x,p.y,p.z).p==null)scar(p.x,p.z,2+k*4,.7);rubble(p.x,p.y+.2,p.z,(k*16)|0,7+6*k,.5);blastPeople(p.x,p.y,p.z,5+k*9,10+12*k);hitCars(p.x,p.y,p.z,3+k*7,10+10*k);blastProps(p.x,p.y+.5,p.z,4+k*7,10+8*k);shakeAt(p.x,p.y,p.z,.15+.3*k);}else snd.step(.8);}
function wish(){f.set(Math.sin(cam.yaw),0,Math.cos(cam.yaw));r.set(-f.z,0,f.x);w.set(0,0,0).addScaledVector(f,inp.z).addScaledVector(r,inp.x);if(w.lengthSq()>1)w.normalize();return w;}
// 車・街灯・木・自販機・柵は、よけて通る
const SR={lamp:.36,signal:.36};
function box(p,x,z,cx,cz,sx,sz,hw,hl){const dx=p.x-x,dz=p.z-z,a=dx*cz-dz*cx,b=dx*cx+dz*cz;const q=hw-Math.abs(a),w=hl-Math.abs(b);if(q<=0||w<=0)return;if(q<w){const m=q*Math.sign(a||1);p.x+=cz*m;p.z-=cx*m;}else{const m=w*Math.sign(b||1);p.x+=cx*m;p.z+=cz*m;}}
function avoid(){const p=pl.pos,ox=p.x,oz=p.z;for(const c of cars.list){if(!c.on||Math.abs(c.x-p.x)+Math.abs(c.z-p.z)>12||p.y>c.y+1.3||p.y<c.y-2)continue;box(p,c.x,c.z,Math.sin(c.h),Math.cos(c.h),0,0,c.I.K.W+.26,c.L/2+.26);}
 propsNear(p.x,p.y+1,p.z,5,o=>{const n=o.s.name;const[a,k]=o.s.arr(o.i);if(p.y>a[k+13]+2.2)return;if(n==='vend'||n==='fence'){if(n==='fence'&&pl.mode==='air')return;const s=Math.hypot(a[k+8],a[k+10])||1;const cx=a[k+8]/s,cz=a[k+10]/s,m=o.s.com;box(p,a[k+12]+a[k]*m.x+a[k+8]*m.z,a[k+14]+a[k+2]*m.x+a[k+10]*m.z,cx,cz,0,0,o.s.hx.x*Math.hypot(a[k],a[k+2])+.22,o.s.hx.z*s+.22);return;}
  const r=SR[n]||(n.startsWith('tree')?.42:0);if(!r)return;const dx=p.x-a[k+12],dz=p.z-a[k+14],d=Math.hypot(dx,dz);if(d<r&&d>1e-3){p.x+=dx/d*(r-d);p.z+=dz/d*(r-d);}});
 if((ox!==p.x||oz!==p.z)&&solid2(p.x,p.y+.3,p.z)){p.x=ox;p.z=oz;}}
// ふつうの人: 歩く・走る・軽く跳ぶ。壁も人も壊さない
function stepHuman(dt){const p=pl.pos,v=pl.vel;pl.actT+=dt;pl.stun=Math.max(0,pl.stun-dt);pl.boost=pl.climb=pl.dive=false;inp.x=(key.r?1:0)-(key.l?1:0);inp.z=(key.f?1:0)-(key.b?1:0);if(pl.stun>0)inp.x=inp.z=0;wish();const mv=w.lengthSq()>.01;const hs=Math.hypot(v.x,v.z);const run=mv&&!!key.shift;pl.run=run;
 if(pl.mode==='wall'||pl.mode==='fly'){pl.mode='air';pl.air=0;}
 if(pl.mode==='ground'){const tg=mv?(run?HU.run:HU.walk):0;let s=tg>hs?Math.min(tg,hs+(run?9:6)*dt):Math.max(tg,hs-11*dt);if(mv){const a=Math.atan2(w.x,w.z);let c=hs>.4?Math.atan2(v.x,v.z):a;const d=Math.atan2(Math.sin(a-c),Math.cos(a-c));if(Math.abs(d)>2.2&&hs<2)c=a;else c+=clamp(d,-11*dt,11*dt);v.x=Math.sin(c)*s;v.z=Math.cos(c)*s;}else if(hs>.001){v.x*=s/hs;v.z*=s/hs;}
  v.y=0;move(dt);avoid();const fl=floorAt(p.x,p.y,p.z,.5);const drop=p.y-fl.y;if(drop<.5){p.y=damp(p.y,fl.y,18,dt);if(p.y<fl.y-.3)p.y=fl.y;pl.part=fl.p;}else{pl.mode='air';pl.air=0;}
  pl.stp=(pl.stp||0)+hs*dt;if(pl.stp>(run?1.35:.74)){pl.stp=0;snd.step(run?.42:.2);}}
 else{pl.air+=dt;v.y=Math.max(v.y-HU.g*dt,-52);if(mv){v.addScaledVector(w,3*dt);const q=Math.hypot(v.x,v.z),m=Math.max(hs,HU.walk*1.4);if(q>m){v.x*=m/q;v.z*=m/q;}}const vy=-v.y;move(dt);const fl=floorAt(p.x,p.y,p.z,.4);if(p.y<=fl.y&&v.y<=0){p.y=fl.y;v.y=0;pl.mode='ground';pl.part=fl.p;snd.step(.45);if(vy>11){// 高い所から落ちた: しばらく動けない
    pl.stun=Math.min(1.3,.3+vy*.025);v.x=v.z=0;shakeAt(p.x,p.y,p.z,.22);}}}
 const lim=628;if(Math.max(Math.abs(p.x),Math.abs(p.z))>lim){p.x=clamp(p.x,-lim,lim);p.z=clamp(p.z,-lim,lim);if(pl.on.edge)pl.on.edge();}const gg=heightAt(p.x,p.z)-2;if(p.y<gg&&!W.cur&&W.sx(p.x,p.y+.5,p.z)!==1)p.y=gg+2;
 pl.sb=false;const h2=pl.sp=Math.hypot(v.x,v.z);const fp=cam.want<.8;const ty=fp?cam.yaw:h2>.25?Math.atan2(v.x,v.z):pl.yaw;const d=Math.atan2(Math.sin(ty-pl.yaw),Math.cos(ty-pl.yaw));pl.yaw+=d*(1-Math.exp(-dt*(fp?30:9)));hero.yaw=pl.yaw;hero.pos.copy(p);hero.tilt=hero.roll=0;}
export function hop(){if(pl.mode!=='ground'||pl.stun>0)return;const cy=Math.sin(pl.yaw),cz=Math.cos(pl.yaw),P0=pl.pos;let up=0;for(const q of[.5,.75,1]){const X=P0.x+cy*q,Z=P0.z+cz*q,y=floorAt(X,P0.y+1.5,Z,.1).y-P0.y;if(y>.55&&y<1.5&&!solidAt(X,P0.y+y+.5,Z)&&!solidAt(X,P0.y+y+1.5,Z)){up=y;break;}}pl.vel.y=up?Math.sqrt(2*HU.g*(up+.22)):HU.jump;if(up){pl.vel.x+=cy*1.2;pl.vel.z+=cz*1.2;}pl.mode='air';pl.air=0;pl.pos.y+=.03;snd.step(.3);}
export function stepPlayer(dt,T){if(pl.hu){stepHuman(dt);return;}const p=pl.pos,v=pl.vel;pl.smash-=dt;pl.actT+=dt;pl.landT=Math.max(0,pl.landT-dt);pl.stun=Math.max(0,pl.stun-dt);inp.x=(key.r?1:0)-(key.l?1:0);inp.z=(key.f?1:0)-(key.b?1:0);if(pl.stun>0||pl.lock){inp.x=inp.z=0;}wish();const mv=w.lengthSq()>.01;pl.boost=!!key.shift&&mv;pl.climb=false;
 const hs=Math.hypot(v.x,v.z);let hit=false;
 if(pl.mode==='ground'){const top=pl.boost?112:9.5;const sl=pl.landT>.12?.15:1;if(pl.chg){pl.charge=Math.min(1,pl.charge+dt/.95);}
  const tgt=mv?top*sl*(pl.chg?.4:1):0;let s=hs;if(tgt>s)s=Math.min(tgt,s+(pl.boost?58+s*.4:70)*dt);else s=Math.max(tgt,s-(s>20?150:80)*dt);
  if(mv){const a=Math.atan2(w.x,w.z);let c=hs>1?Math.atan2(v.x,v.z):a;let d=Math.atan2(Math.sin(a-c),Math.cos(a-c));const tr=hs>25?4.6:16;c+=clamp(d,-tr*dt,tr*dt);if(hs<2)c=a;v.x=Math.sin(c)*s;v.z=Math.cos(c)*s;}else if(hs>.01){v.x*=s/hs;v.z*=s/hs;}
  v.y=0;pl.want=mv&&!pl.boost;hit=move(dt);if(hit&&mv&&w.dot(pl.wall)<-.35&&!pl.chg){pl.mode='wall';pl.wt=0;v.y=pl.boost?60:13;if(pl.boost){snd.whoosh(.6);}}
  else{const fl=floorAt(p.x,p.y,p.z,.75+hs*dt*.8);const drop=p.y-fl.y;if(drop<.45+hs*dt*.9){p.y=drop>0?Math.max(fl.y,p.y-Math.max(4,hs)*dt*1.2):damp(p.y,fl.y,30,dt);if(p.y<fl.y-.4)p.y=fl.y;pl.part=fl.p;}else{pl.mode='air';pl.air=0;pl.chg=false;pl.charge=0;}}
  if(hs>50&&pl.mode==='ground'){pl.wk-=dt;if(pl.wk<0){pl.wk=.035;const bx=p.x-v.x*.02,bz=p.z-v.z*.02;puff(bx,p.y+.4,bz,{vx:-v.x*.05+(Math.random()-.5)*9,vy:2+Math.random()*3,vz:-v.z*.05+(Math.random()-.5)*9,s:1.1,g:4.5,l:1.6,a:.42,c:[.42,.42,.44],d:1.8});if(Math.random()<.5)sparks(bx,p.y+.1,bz,3,9,{l:.35,c:[7,4,1.6],w:.016});}}}
 else if(pl.mode==='wall'){pl.climb=true;pl.wt+=dt;const into=mv&&w.dot(pl.wall)<-.2;const vy=pl.boost?74:15;if(!into){pl.mode='air';pl.air=0;v.copy(pl.wall).multiplyScalar(5);v.y=6;}else{v.x=-pl.wall.x*3;v.z=-pl.wall.z*3;v.y=damp(v.y,vy,9,dt);const y0=p.y;const h=move(dt);if(!h&&!solidAt(p.x-pl.wall.x*1.4,p.y+.4,p.z-pl.wall.z*1.4)){pl.mode='air';pl.air=.2;v.y=pl.boost?26:9;v.x=-pl.wall.x*(pl.boost?16:6);v.z=-pl.wall.z*(pl.boost?16:6);}if(pl.boost&&Math.random()<.6)glass(p.x,p.y,p.z,2,7,{dx:pl.wall.x*4,dz:pl.wall.z*4});}}
 else if(pl.mode==='air'){pl.air+=dt;const g=pl.dive?0:25;v.y-=g*dt;if(pl.dive){v.x*=Math.exp(-dt*3);v.z*=Math.exp(-dt*3);v.y=Math.max(-190,v.y-420*dt);}else{const a=mv?(pl.boost?62:30):0;v.addScaledVector(w,a*dt);const m=pl.boost?120:Math.max(24,hs-14*dt);const q=Math.hypot(v.x,v.z);if(q>m){v.x*=m/q;v.z*=m/q;}if(!mv){v.x*=Math.exp(-dt*.5);v.z*=Math.exp(-dt*.5);}}v.y=Math.max(v.y,-190);
  const y0=p.y;const vy=-v.y;hit=move(dt);if(hit&&mv&&!pl.dive&&w.dot(pl.wall)<-.35&&v.y<40&&hs<60){pl.mode='wall';pl.wt=0;}
  const fl=floorAt(p.x,Math.max(y0,p.y),p.z,.5);if(p.y<=fl.y&&v.y<=0){// 高速で落ちたら床を突き破る
   if(fl.p&&vy>95){damage(p.x,p.y-2,p.z,5.5,{fx:.7});v.y*=.93;shakeAt(p.x,p.y,p.z,.25);snd.crash(p.x,p.y,p.z,.8);dust(p.x,p.y,p.z,6,4);p.y-=.1;}else{p.y=fl.y;pl.part=fl.p;pl.mode='ground';if(pl.dive){pl.dive=false;if(pl.on.slam)pl.on.slam(vy,fl.p);}else landing(vy,fl.p);v.y=0;}}}
 else if(pl.mode==='fly'){f.set(cam.d.x,cam.d.y,cam.d.z);t1.set(0,0,0).addScaledVector(f,inp.z).addScaledVector(r,inp.x);if(t1.lengthSq()>1)t1.normalize();const m2=t1.lengthSq()>.01;const S=pl.boost?235:46;t1.multiplyScalar(S);if(key.up)t1.y+=34;if(key.down)t1.y-=34;const k=pl.boost?1.5:m2?2.4:3.2;v.lerp(t1,1-Math.exp(-k*dt));if(!m2&&!key.up&&!key.down)v.y+=Math.sin(T*1.9)*.02;move(dt);const fl=floorAt(p.x,p.y,p.z,.6);if(p.y<fl.y+.05){const sp=-v.y;p.y=fl.y+.05;if(v.length()<30||cam.pitch>.9){pl.mode='ground';pl.part=fl.p;landing(Math.max(0,sp),fl.p);v.y=0;}else{v.y=Math.max(v.y,0);if(Math.random()<dt*20){ring(p.x,p.z,4,5);snd.step(1);}}}}
 // 端と上限
 const lim=628;const D=Math.max(Math.abs(p.x),Math.abs(p.z));if(D>lim){p.x=clamp(p.x,-lim,lim);p.z=clamp(p.z,-lim,lim);if(pl.on.edge)pl.on.edge();}if(p.y>520){p.y=520;v.y=Math.min(0,v.y);}const gg=heightAt(p.x,p.z)-1;if(p.y<gg-1&&!W.cur&&W.sx(p.x,p.y+.5,p.z)!==1)p.y=gg+1;
 pl.sp=v.length();
 // 音速の壁
 if(pl.sp>98&&!pl.sb){pl.sb=true;const d=v.clone().normalize();snd.sonic();shell(p.x,p.y+1,p.z,26,.55,[.75,.88,1],2.4,d,.22);warp(p.x,p.y+1,p.z,46,.6,.06);cam.shake=Math.min(1,cam.shake+.55);for(let i=0;i<16;i++){const a=i/16*6.283;t1.set(-d.z,0,d.x).normalize();t2.crossVectors(d,t1);const c=Math.cos(a),s=Math.sin(a);puff(p.x+(t1.x*c+t2.x*s)*2,p.y+1+(t1.y*c+t2.y*s)*2,p.z+(t1.z*c+t2.z*s)*2,{vx:(t1.x*c+t2.x*s)*22,vy:(t1.y*c+t2.y*s)*22,vz:(t1.z*c+t2.z*s)*22,s:1.6,g:5,l:.9,a:.5,c:[.8,.84,.9],d:3,gr:false});}const g=p.y-heightAt(p.x,p.z);if(g<30){blastPeople(p.x,p.y,p.z,30,20);blastProps(p.x,p.y,p.z,20,14);hitCars(p.x,p.y,p.z,14,14);scare(p.x,p.z,120);}if(pl.on.sonic)pl.on.sonic();}if(pl.sp<70)pl.sb=false;
 // 通り過ぎる風圧
 pl.wd=(pl.wd||0)-dt;if(pl.sp>42&&pl.wd<0){pl.wd=.05;const k=Math.min(1,(pl.sp-42)/120);const g=p.y-heightAt(p.x,p.z);if(g<14){const c=blastPeople(p.x-v.x*.02,p.y-.6,p.z-v.z*.02,4+k*6,9+k*15,.55);blastProps(p.x,p.y+.6,p.z,2.6+k*4.5,9+k*12);hitCars(p.x,p.y+.5,p.z,1.6+k*4,10+k*16);if(Math.random()<.2)scare(p.x,p.z,60);}}
 pose(dt,mv,T);}
const L=new V(),qi=new THREE.Quaternion();
function pose(dt,mv,T){const p=pl.pos,v=pl.vel;const hs=Math.hypot(v.x,v.z);let ty=pl.yaw;const acting=pl.act&&pl.actT<(pl.act==='laser'||pl.act==='grab'||pl.act==='nova'?1e9:.55);if(pl.mode==='wall')ty=Math.atan2(-pl.wall.x,-pl.wall.z);else if(acting&&hs<30)ty=cam.yaw;else if(pl.mode==='fly'&&pl.sp<12)ty=cam.yaw;else if(hs>1)ty=Math.atan2(v.x,v.z);
 let d=Math.atan2(Math.sin(ty-pl.yaw),Math.cos(ty-pl.yaw));pl.yaw+=d*(1-Math.exp(-dt*(acting?24:13)));
 let tilt=0,roll=0;if(pl.mode==='wall')tilt=-1.42;else if(pl.mode==='fly'){const k=smooth(8,60,pl.sp);const vp=Math.atan2(v.y,Math.max(hs,.01));tilt=k*(1.42-vp);if(acting)tilt*=.35;roll=clamp(-d*1.1,-.9,.9)*k;}else if(pl.mode==='air'&&!pl.dive){tilt=clamp(hs*.012,0,.55)*(v.y<0?1:.6);}else if(pl.dive)tilt=2.75;else roll=clamp(-d*.5,-.4,.4)*smooth(10,40,hs);
 hero.tilt=damp(hero.tilt,tilt,pl.dive?16:9,dt);hero.roll=damp(hero.roll,roll,6,dt);hero.yaw=pl.yaw;hero.pos.copy(p);
 L.copy(pl.aimP||cam.d).sub(p);L.y-=1.4;L.normalize();qi.copy(hero.rot).invert();pl.aim.copy(L).applyQuaternion(qi);const at=pl.actT;
 poseHero(dt,{ground:pl.mode==='ground'||pl.mode==='wall',speed:pl.mode==='wall'?Math.abs(v.y)*.8:hs,vy:v.y,fly:pl.mode==='fly',boost:pl.mode==='fly'&&pl.sp>95,charge:pl.chg?.25+pl.charge:0,land:pl.landT>0?pl.landT*2:0,dive:pl.dive&&pl.mode==='air',act:acting?pl.act:null,at,aim:pl.aim,alt:pl.alt});placeHero();stepCape(dt,v);
 hero.uPow.value=damp(hero.uPow.value,pl.lock||pl.charge>.2?1:pl.act==='laser'&&acting?.8:clamp((pl.sp-40)/160,0,.7),6,dt);}
export function act(k){pl.act=k;pl.actT=0;}
export {joint};
