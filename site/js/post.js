// 後処理: AO → 時間方向のアンチエイリアス → ブルーム → ブレ・歪み → 色づくり
import * as THREE from 'three';import {G,NOISE} from './shade.js';
const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const geo=new THREE.PlaneGeometry(2,2),cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
const mk=(fs,u)=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:'precision highp float;precision highp sampler2D;varying vec2 vUv;\n'+fs,uniforms:u,depthTest:false,depthWrite:false,blending:THREE.NoBlending});
export class Post{
 constructor(r){this.r=r;this.scale=1;this.scene=new THREE.Scene();this.quad=new THREE.Mesh(geo,null);this.quad.frustumCulled=false;this.scene.add(this.quad);const v=()=>({value:null});
  this.fx={shD:[0,0,0,0],shock:[0,1,2,3].map(()=>new THREE.Vector4(0,0,0,0)),blur:0,ca:0,flash:new THREE.Vector4(0,0,0,0),slow:0,hurt:0};
  this.mLin=mk(`uniform sampler2D tC,tD;uniform vec2 uNF;void main(){float z=texture2D(tD,vUv).r;float l=uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x));vec3 c=texture2D(tC,vUv).rgb;gl_FragColor=vec4(min(c,vec3(60.)),min(l,60000.));}`,{tC:v(),tD:v(),uNF:{value:new THREE.Vector2()}});
  this.mAO=mk(NOISE+`uniform sampler2D tL;uniform vec2 uR,uP;uniform float uF;
vec3 vp(vec2 u){float z=textureLod(tL,u,0.).a;return vec3((u*2.-1.)*uP*z,-z);}
void main(){vec3 P=vp(vUv);float z=-P.z;if(z>420.){gl_FragColor=vec4(1.);return;}vec2 px=1./uR;vec3 a=vp(vUv+vec2(px.x,0.))-P,b=P-vp(vUv-vec2(px.x,0.)),c=vp(vUv+vec2(0.,px.y))-P,d=P-vp(vUv-vec2(0.,px.y));vec3 dx=abs(a.z)<abs(b.z)?a:b,dy=abs(c.z)<abs(d.z)?c:d;vec3 N=normalize(cross(dx,dy));
 float j=ign(gl_FragCoord.xy+uF*5.3);float occ=0.;float big=0.;float R=1.1+z*.018;for(int i=0;i<10;i++){float f=(float(i)+j)/10.;float an=float(i)*2.39996+j*6.2831;float rr=R*(i<5?1.:3.2)*(.15+.85*f*(i<5?2.:1.));vec2 o=vec2(cos(an),sin(an))*rr/(uP*z)*.5;o=clamp(o,-.12,.12);vec3 Q=vp(vUv+o)-P;float l=length(Q)+1e-4;float k=max(dot(N,Q)/l-.06,0.);occ+=k*smoothstep(rr*2.2,rr*.4,l);}
 float ao=clamp(1.-occ/10.*2.3,0.,1.);gl_FragColor=vec4(ao,0.,0.,1.);}`,{tL:v(),uR:{value:new THREE.Vector2()},uP:{value:new THREE.Vector2()},uF:G.uFrame});
  this.mAOb=mk(`uniform sampler2D tA,tL;uniform vec2 uD;void main(){float z=textureLod(tL,vUv,0.).a;float s=0.,w=0.;for(int i=-3;i<=3;i++){vec2 u=vUv+uD*float(i);float zz=textureLod(tL,u,0.).a;float k=exp(-abs(zz-z)/(z*.02+.05))*exp(-float(i*i)*.12);s+=texture2D(tA,u).r*k;w+=k;}gl_FragColor=vec4(s/w);}`,{tA:v(),tL:v(),uD:{value:new THREE.Vector2()}});
  this.mTAA=mk(`uniform sampler2D tC,tH,tL,tA;uniform mat4 uInv,uPVP;uniform vec2 uR;uniform float uK;uniform vec3 uCamP;
vec3 tm(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}vec3 itm(vec3 c){return c/max(1e-4,1.-max(c.r,max(c.g,c.b)));}
vec3 yc(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}vec3 iyc(vec3 c){float t=c.x-c.z;return vec3(t+c.y,c.x+c.z,t-c.y);}
vec3 cat(sampler2D s,vec2 u){vec2 p=u*uR,c=floor(p-.5)+.5,f=p-c,f2=f*f,f3=f2*f;vec2 w0=-.5*f3+f2-.5*f,w1=1.5*f3-2.5*f2+1.,w2=-1.5*f3+2.*f2+.5*f,w3=.5*f3-.5*f2;vec2 w12=w1+w2,t0=(c-1.)/uR,t3=(c+2.)/uR,t12=(c+w2/w12)/uR;vec3 r=texture2D(s,vec2(t12.x,t0.y)).rgb*w12.x*w0.y+texture2D(s,vec2(t0.x,t12.y)).rgb*w0.x*w12.y+texture2D(s,t12).rgb*w12.x*w12.y+texture2D(s,vec2(t3.x,t12.y)).rgb*w3.x*w12.y+texture2D(s,vec2(t12.x,t3.y)).rgb*w12.x*w3.y;float w=w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y;return max(r/w,vec3(0.));}
void main(){vec2 px=1./uR;vec4 c0=texture2D(tC,vUv);
 float zb=1e9;vec2 bo=vec2(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){float z=textureLod(tL,vUv+vec2(x,y)*px,0.).a;if(z<zb){zb=z;bo=vec2(x,y)*px;}}
 float ao=texture2D(tA,vUv).r;vec3 m1=vec3(0.),m2=vec3(0.),c=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 s=texture2D(tC,vUv+vec2(x,y)*px).rgb;s=yc(tm(s));m1+=s;m2+=s*s;if(x==0&&y==0)c=s;}m1/=9.;m2/=9.;vec3 sd=sqrt(max(m2-m1*m1,0.));
 vec4 ndc=vec4(vUv*2.-1.,0.,1.);vec4 f=uInv*vec4((vUv+bo)*2.-1.,1.,1.);vec3 rd=f.xyz/f.w;vec3 wp=uCamP+rd*zb;vec4 pc=uPVP*vec4(wp,1.);vec2 pu=pc.xy/pc.w*.5+.5-bo;
 bool dyn=c0.a<.5;if(dyn)pu=vUv;
 float k=uK;if(pu.x<0.||pu.x>1.||pu.y<0.||pu.y>1.)k=1.;vec3 h=yc(tm(cat(tH,pu)));
 vec2 vel=(pu-vUv)*uR;float sp=length(vel);float g=mix(1.35,.9,clamp(sp/14.,0.,1.));vec3 lo=m1-sd*g,hi=m1+sd*g;vec3 ctr=.5*(lo+hi),ex=.5*(hi-lo)+1e-4;vec3 dv=h-ctr;vec3 a=abs(dv/ex);float mm=max(a.x,max(a.y,a.z));if(mm>1.)h=ctr+dv/mm;
 k=mix(k,.22,clamp(sp/60.,0.,1.));if(dyn)k=max(k,.35);
 vec3 o=itm(iyc(mix(h,c,k)));gl_FragColor=vec4(max(o,vec3(0.)),1.);}`,{tC:v(),tH:v(),tL:v(),tA:v(),uInv:{value:new THREE.Matrix4()},uPVP:G.uPrevVP,uR:{value:new THREE.Vector2()},uK:{value:.08},uCamP:G.uCam});
  this.mDown=mk(`uniform sampler2D t;uniform vec2 uD;uniform float uT;vec3 s(vec2 o){return texture2D(t,vUv+o*uD).rgb;}float kr(vec3 c){return 1./(1.+max(c.r,max(c.g,c.b)));}
void main(){vec3 a=s(vec2(-2,2)),b=s(vec2(0,2)),c=s(vec2(2,2)),d=s(vec2(-2,0)),e=s(vec2(0,0)),f=s(vec2(2,0)),g=s(vec2(-2,-2)),h=s(vec2(0,-2)),i=s(vec2(2,-2)),j=s(vec2(-1,1)),k=s(vec2(1,1)),l=s(vec2(-1,-1)),m=s(vec2(1,-1));vec3 o;
 if(uT>0.){vec3 g0=(a+b+d+e)*.25,g1=(b+c+e+f)*.25,g2=(d+e+g+h)*.25,g3=(e+f+h+i)*.25,g4=(j+k+l+m)*.25;float w0=kr(g0)*.125,w1=kr(g1)*.125,w2=kr(g2)*.125,w3=kr(g3)*.125,w4=kr(g4)*.5;o=(g0*w0+g1*w1+g2*w2+g3*w3+g4*w4)/(w0+w1+w2+w3+w4);float br=max(o.r,max(o.g,o.b));o*=smoothstep(uT*.4,uT*2.2,br);o=min(o,vec3(18.));}
 else o=e*.125+(a+c+g+i)*.03125+(b+d+f+h)*.0625+(j+k+l+m)*.125;gl_FragColor=vec4(o,1.);}`,{t:v(),uD:{value:new THREE.Vector2()},uT:{value:0}});
  this.mUp=mk(`uniform sampler2D t,t2;uniform vec2 uD;uniform float uA;void main(){vec3 o=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){float w=(x==0?2.:1.)*(y==0?2.:1.);o+=texture2D(t,vUv+vec2(x,y)*uD).rgb*w;}gl_FragColor=vec4(texture2D(t2,vUv).rgb+o/16.*uA,1.);}`,{t:v(),t2:v(),uD:{value:new THREE.Vector2()},uA:{value:1}});
  this.mFin=mk(NOISE+`uniform sampler2D tC,tB,tL,tA;uniform vec2 uR;uniform vec4 uSh[4],uFlash;uniform float uShD[4];uniform float uBlur,uCA,uTime,uExp,uBloom,uSlow,uHurt,uSat;uniform vec3 uTintS,uTintH;uniform vec2 uSunS;uniform float uRay;uniform vec3 uRayC;uniform mat4 uInv,uPV0;uniform vec3 uCamP;uniform float uMB;
vec3 agx(vec3 c){const mat3 M=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);c=M*c;c=clamp(log2(max(c,1e-10)),-12.47393,4.026069);c=(c+12.47393)/16.5;vec3 x2=c*c,x4=x2*x2;c=15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232;
 float l=dot(c,vec3(.2126,.7152,.0722));c=pow(c,vec3(1.3));c=l+(c-l)*uSat;const mat3 I=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);return max(I*c,vec3(0.));}
void main(){vec2 u=vUv;vec2 as=vec2(uR.x/uR.y,1.);vec2 off=vec2(0.);
 float z00=textureLod(tL,u,0.).a;for(int i=0;i<4;i++){vec4 s=uSh[i];if(s.w<=0.||z00<uShD[i])continue;vec2 d=(u-s.xy)*as;float l=length(d);float w=.035+s.z*.12;float k=(l-s.z)/w;off-=normalize(d+1e-5)/as*exp(-k*k)*s.w*sign(k+.25);}
 {vec2 u2=clamp(u+off,.001,.999);float z2=textureLod(tL,u2,0.).a;bool bad=false;for(int i=0;i<4;i++)if(uSh[i].w>0.&&z2<uShD[i])bad=true;if(!bad)u=u2;}
 vec2 dc=u-.5;vec3 c=vec3(0.);
 // カメラの動きによるブレ + 高速移動の放射ブレ
 float z=textureLod(tL,u,0.).a;vec4 f=uInv*vec4(u*2.-1.,1.,1.);vec3 wp=uCamP+f.xyz/f.w*z;vec4 pc=uPV0*vec4(wp,1.);vec2 mv=(u-(pc.xy/pc.w*.5+.5))*uMB;float isD=texture2D(tC,u).a;float ml=length(mv*uR);mv*=min(1.,26./max(ml,1.));if(z<1.)mv*=0.;
 mv+=dc*uBlur*.09*smoothstep(.12,.55,length(dc*as));
 float jt=ign(gl_FragCoord.xy+fract(uTime)*61.)-.5;float ca=uCA*.0022+.00012;vec2 cv=dc*dot(dc,dc)*ca*14.;
 int n=(length(mv*uR)>1.)?9:1;float wsum=0.;for(int i=0;i<9;i++){if(i>=n)break;float t=n==1?0.:(float(i)+jt)/8.-.5;vec2 q=clamp(u+mv*t,.0005,.9995);vec3 s;s.r=texture2D(tC,q+cv).r;s.g=texture2D(tC,q).g;s.b=texture2D(tC,q-cv).b;c+=s;wsum+=1.;}c/=wsum;
 if(n==1){vec2 px=1./uR;vec3 b4=texture2D(tC,u+vec2(px.x,0.)).rgb+texture2D(tC,u-vec2(px.x,0.)).rgb+texture2D(tC,u+vec2(0.,px.y)).rgb+texture2D(tC,u-vec2(0.,px.y)).rgb;vec3 lo=min(c,b4*.25),hi=max(c,b4*.25);vec3 sh=c+(c-b4*.25)*.55;c=clamp(sh,lo*.7,hi*1.35+.01);c=max(c,vec3(0.));}
 float ao=texture2D(tA,u).r;float lum=dot(c,vec3(.3,.6,.1));c*=mix(ao,1.,smoothstep(.5,2.5,lum));
 vec3 b=texture2D(tB,u).rgb;c+=b*uBloom;
 // 太陽の光芒
 if(uRay>0.){vec2 d=(uSunS-u)/18.;vec2 q=u+d*(jt+.5);float s=0.,w=1.;for(int i=0;i<18;i++){float zz=textureLod(tL,clamp(q,0.,1.),2.).a;s+=step(3000.,zz)*w;w*=.93;q+=d;}c+=uRayC*s/18.*uRay*smoothstep(1.3,.0,length((uSunS-u)*as));}
 c+=uFlash.rgb*uFlash.a;c*=uExp;
 float g=dot(c,vec3(.25,.6,.15));c=mix(c,vec3(g)*vec3(.75,.95,1.25),uSlow*.72);
 c*=mix(uTintS,uTintH,smoothstep(.0,1.2,g));
 c=agx(c);float vg=dot(dc*as*.9,dc*as*.9);c*=1.-vg*.42;c=mix(c,vec3(.6,.02,.0),uHurt*smoothstep(.1,.7,vg));
 c+=(ign(gl_FragCoord.xy+fract(uTime*7.)*97.)-.5)*.022*(1.-.6*dot(c,vec3(.33)));gl_FragColor=vec4(pow(max(c,0.),vec3(1./1.0)),1.);}`,{tC:v(),tB:v(),tL:v(),tA:v(),uR:{value:new THREE.Vector2()},uSh:{value:this.fx.shock},uShD:{value:this.fx.shD},uFlash:{value:this.fx.flash},uBlur:{value:0},uCA:{value:0},uTime:G.uTime,uExp:{value:1},uBloom:{value:.09},uSlow:{value:0},uHurt:{value:0},uSat:{value:1.12},uTintS:{value:new THREE.Color(1,1,1)},uTintH:{value:new THREE.Color(1,1,1)},uSunS:{value:new THREE.Vector2()},uRay:{value:0},uRayC:{value:new THREE.Color()},uInv:{value:new THREE.Matrix4()},uPV0:{value:new THREE.Matrix4()},uCamP:G.uCam,uMB:{value:.55}});
  this.jit=[];for(let i=1;i<=16;i++){const hal=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b);}return r;};this.jit.push([hal(i,2)-.5,hal(i,3)-.5]);}
  this.n=0;this.pv=new THREE.Matrix4();this.pvPrev=new THREE.Matrix4();}
 size(w,h){w=Math.round(w*this.scale);h=Math.round(h*this.scale);if(w===this.w&&h===this.h)return;this.w=w;this.h=h;for(const k of['main','lin','h0','h1','ao','ao2'])this[k]?.dispose();(this.bl||[]).forEach(b=>b.dispose());(this.bu||[]).forEach(b=>b.dispose());
  const o={type:THREE.HalfFloatType,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter};
  this.main=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});this.main.depthTexture=new THREE.DepthTexture(w,h,THREE.FloatType);
  this.lin=new THREE.WebGLRenderTarget(w,h,{...o,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.NearestFilter});
  this.h0=new THREE.WebGLRenderTarget(w,h,o);this.h1=new THREE.WebGLRenderTarget(w,h,o);const a={...o,type:THREE.UnsignedByteType};const hw=w>>1,hh=h>>1;this.ao=new THREE.WebGLRenderTarget(hw,hh,a);this.ao2=new THREE.WebGLRenderTarget(hw,hh,a);
  this.bl=[];this.bu=[];let bw=w,bh=h;for(let i=0;i<7;i++){bw=Math.max(2,bw>>1);bh=Math.max(2,bh>>1);this.bl.push(new THREE.WebGLRenderTarget(bw,bh,o));this.bu.push(new THREE.WebGLRenderTarget(bw,bh,o));}G.uRes.value.set(w,h);G.uPrevOK.value=0;this.first=true;}
 pass(m,t){this.quad.material=m;this.r.setRenderTarget(t);this.r.render(this.scene,cam);}
 render(scene,camera,dt){const r=this.r,{w,h}=this;camera.updateMatrixWorld();const j=this.jit[this.n++%16];camera.clearViewOffset?.();camera.updateProjectionMatrix();
  // ジッターなしの行列 (原点はカメラ位置)
  const vp=new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  const vr=camera.matrixWorldInverse.clone();vr.elements[12]=vr.elements[13]=vr.elements[14]=0;const invR=new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,vr).invert();
  camera.setViewOffset(w,h,j[0],j[1],w,h);G.uCam.value.copy(camera.position);G.uFrame.value=this.n%64;
  r.setRenderTarget(this.main);r.setClearColor(0,1);r.clear();r.render(scene,camera);camera.clearViewOffset();
  // 線形の奥行きつきの写し (次フレームの映り込みにも使う)
  let u=this.mLin.uniforms;u.tC.value=this.main.texture;u.tD.value=this.main.depthTexture;u.uNF.value.set(camera.near,camera.far);this.pass(this.mLin,this.lin);
  u=this.mAO.uniforms;const th=Math.tan(camera.fov*Math.PI/360);u.tL.value=this.lin.texture;u.uR.value.set(this.ao.width,this.ao.height);u.uP.value.set(th*camera.aspect,th);this.pass(this.mAO,this.ao);
  u=this.mAOb.uniforms;u.tL.value=this.lin.texture;u.tA.value=this.ao.texture;u.uD.value.set(1/this.ao.width,0);this.pass(this.mAOb,this.ao2);u.tA.value=this.ao2.texture;u.uD.value.set(0,1/this.ao.height);this.pass(this.mAOb,this.ao);
  // 1 単位奥のビュー空間 → 世界の向きに直す係数: 奥行き z に掛ければ位置になる
  const fwd=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);const inv=invR; // f.xyz/f.w は遠平面上の点
  const S=1/camera.far;const sm=new THREE.Matrix4().makeScale(S,S,S);const invS=new THREE.Matrix4().multiplyMatrices(sm,inv);
  u=this.mTAA.uniforms;u.tC.value=this.main.texture;u.tH.value=this.h0.texture;u.tL.value=this.lin.texture;u.tA.value=this.ao.texture;u.uInv.value.copy(invS);u.uR.value.set(w,h);u.uK.value=this.first?1:.085;this.pass(this.mTAA,this.h1);
  const o=this.h1;this.h1=this.h0;this.h0=o;
  // ブルーム
  u=this.mDown.uniforms;let src=o.texture,sw=w,sh=h;for(let i=0;i<7;i++){u.t.value=src;u.uD.value.set(1/sw,1/sh);u.uT.value=i?0:.9;this.pass(this.mDown,this.bl[i]);src=this.bl[i].texture;sw=this.bl[i].width;sh=this.bl[i].height;}
  u=this.mUp.uniforms;let up=this.bl[6].texture;for(let i=5;i>=0;i--){const b=this.bl[i+1];u.t.value=up;u.t2.value=this.bl[i].texture;u.uD.value.set(1/b.width,1/b.height);u.uA.value=1.05;this.pass(this.mUp,this.bu[i]);up=this.bu[i].texture;}
  u=this.mFin.uniforms;u.tC.value=o.texture;u.tB.value=up;u.tL.value=this.lin.texture;u.tA.value=this.ao.texture;u.uR.value.set(w,h);u.uBlur.value=this.fx.blur;u.uCA.value=this.fx.ca;u.uSlow.value=this.fx.slow;u.uHurt.value=this.fx.hurt;u.uInv.value.copy(invS);u.uPV0.value.copy(this.first?vp:this.pvPrev);
  const sp=G.uSunDir.value.clone().multiplyScalar(1000).add(camera.position).project(camera);const vis=fwd.dot(G.uSunDir.value);u.uSunS.value.set(sp.x*.5+.5,sp.y*.5+.5);u.uRay.value=vis>.2?this.ray*Math.min(1,(vis-.2)*2.5):0;
  this.pass(this.mFin,null);
  this.pvPrev.copy(vp);G.uPrevVP.value.copy(vp);G.uPrev.value=this.lin.texture;G.uPrevOK.value=1;this.first=false;}
}
