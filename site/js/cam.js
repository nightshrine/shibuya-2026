// 三人称カメラと揺れ
import * as THREE from 'three';import {W,solidAt,heightAt} from './world.js';import {clamp,damp,lerp} from './util.js';
const V=THREE.Vector3;export const cam={yaw:0,pitch:.08,dist:4.6,want:4.6,shake:0,t:0,o:new V(),d:new V(),fov:66,k:new V(),sp:0,side:.62};
export const shakeAt=(x,y,z,k)=>{const d=Math.hypot(x-cam.o.x,y-cam.o.y,z-cam.o.z);cam.shake=Math.max(cam.shake,Math.min(1.1,cam.shake*.6+k*clamp(1.15-d/(60+k*180),0,1)));};
const T=new V(),r=new V(),f=new V();
const flr=(x,y,z)=>{if(W.cur)return W.cur.y0;if(W.low){for(const k of[.5,-.4,-1.4]){const f=W.sfl(x,y+k,z);if(f>-50)return f;}return y-1;}return heightAt(x,z);};
export function stepCam(dt,c,p,sp,o={}){cam.t+=dt;cam.sp=damp(cam.sp,sp,5,dt);const cy=Math.cos(cam.yaw),sy=Math.sin(cam.yaw),cp=Math.cos(cam.pitch),spi=Math.sin(cam.pitch);f.set(sy*cp,-spi,cy*cp);r.set(-cy,0,sy);cam.d.copy(f);
 const hu=!!o.hu,fp=hu&&cam.want<.8;cam.fp=fp&&cam.dist<.5;cam.h=damp(cam.h??1.62,o.h||1.62,6,dt);T.set(p.x,p.y+cam.h,p.z);if(W.low||W.ins)for(let i=0;i<8&&solidAt(T.x,T.y+.2,T.z);i++)T.y-=.22;const cr=W.cur||W.low||W.ins;const want=fp?.02:cr?Math.min(cam.want,2.1):hu?cam.want+Math.min(.5,cam.sp*.08):cam.want+Math.min(7,cam.sp*.035)+(o.add||0);const sd=fp?0:hu?Math.min(.42,cam.want*.16):cam.side;
 // 横へのずれ → 後ろへの引き
 let s=sd;for(let t=.2;t<=sd+.01;t+=.14)if(solidAt(T.x+r.x*(t+.25),T.y,T.z+r.z*(t+.25))){s=Math.max(0,t-.2);break;}cam.s=damp(cam.s??s,s,10,dt);T.addScaledVector(r,cam.s);
 let D=want;if(!fp)for(let t=.4;t<=want+.3;t+=hu||cr?.15:.3){const x=T.x-f.x*t,y=T.y-f.y*t,z=T.z-f.z*t;if(solidAt(x,y,z)||y<flr(x,y,z)+.25){D=Math.max(hu||cr?.35:.9,t-(hu||cr?.3:.45));break;}}cam.dist=D<cam.dist?damp(cam.dist,D,26,dt):damp(cam.dist,D,3.5,dt);
 cam.o.copy(T).addScaledVector(f,-cam.dist);const g=flr(cam.o.x,cam.o.y,cam.o.z)+.22;if(cam.o.y<g)cam.o.y=g;
 cam.shake=Math.max(0,cam.shake-dt*1.25);const k=cam.shake*cam.shake,t=cam.t*21;const n=(a,b)=>Math.sin(t*a+b)*.6+Math.sin(t*a*2.3+b*3)*.4;const rs=Math.min(.5,Math.max(0,cam.sp-50)*.0012);const K=k+rs*rs;
 c.position.copy(cam.o);c.position.x+=n(1,0)*K*.32;c.position.y+=n(1.13,2)*K*.32;c.position.z+=n(.93,4)*K*.32;T.copy(c.position).add(f);c.up.set(0,1,0);c.lookAt(T);c.rotateZ(n(.8,1)*K*.034+(o.roll||0));c.rotateX(n(1.2,5)*K*.02);c.rotateY(n(1.05,7)*K*.02);
 const fv=hu?(fp?64:54):66+Math.min(34,Math.max(0,cam.sp-8)*.2)+(o.fov||0);cam.fov=damp(cam.fov,fv,6,dt);if(Math.abs(c.fov-cam.fov)>.01){c.fov=cam.fov;c.updateProjectionMatrix();}}
