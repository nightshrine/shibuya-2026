// 主人公: 装甲スーツの体、ヘルメット、マントの布、姿勢の合成
import * as THREE from 'three';import {PD,aligner,clipQ,clipR,skin,PAR,BI,posed,CL} from './people.js';import {std,depthMat,G} from './shade.js';import {clamp,lerp,smooth,damp} from './util.js';import {heightAt,gAt} from './world.js';
const V=THREE.Vector3,Q=THREE.Quaternion;export const hero={q:[],pos:new V(),yaw:0,tilt:0,roll:0,pow:0,J:null,P:null,phase:0,act:null,actT:0,aim:new V(0,0,1),rot:new Q()};
const seg=[3,0,0,0,0,0];// 骨の先
const TIP={0:1,1:2,2:3,3:4,4:5,6:7,7:8,8:9,10:11,11:12,12:13,14:15,15:16,16:17,18:19,19:20,20:21};
function body(){const H=PD.h.hero,b=PD.b;const n=H.n,P0=new Int16Array(b,H.p,n*3),J0=new Uint8Array(b,H.j,n*4),W0=new Uint8Array(b,H.w,n*4),I0=new Uint16Array(b,H.i,H.m);
 let pos=[],jw=[],idx=[];for(let i=0;i<n;i++){pos.push(new V(P0[i*3],P0[i*3+1],P0[i*3+2]).multiplyScalar(1e-4));const w=new Float32Array(22);for(let k=0;k<4;k++)w[J0[i*4+k]]+=W0[i*4+k]/255;jw.push(w);}
 // 1 回細分し、丸みを付ける
 const nrm=(pos,idx)=>{const N=pos.map(()=>new V());const a=new V(),c=new V();for(let i=0;i<idx.length;i+=3){const p=pos[idx[i]],q=pos[idx[i+1]],r=pos[idx[i+2]];a.subVectors(q,p);c.subVectors(r,p);a.cross(c);N[idx[i]].add(a);N[idx[i+1]].add(a);N[idx[i+2]].add(a);}for(const v of N)v.normalize();return N;};
 let N=nrm(pos,I0);const em=new Map();const mid=(a,c)=>{const k=a<c?a*65536+c:c*65536+a;let m=em.get(k);if(m===undefined){m=pos.length;em.set(k,m);const p=pos[a].clone().add(pos[c]).multiplyScalar(.5);// PN 三角形の辺の膨らみ
   const d=pos[c].clone().sub(pos[a]);const h=(d.dot(N[a])-d.dot(N[c]))*.125;const nn=N[a].clone().add(N[c]).normalize();p.addScaledVector(nn,clamp(h,-.004,.004));pos.push(p);const w=new Float32Array(22);for(let q=0;q<22;q++)w[q]=(jw[a][q]+jw[c][q])/2;jw.push(w);}return m;};
 for(let i=0;i<I0.length;i+=3){const a=I0[i],c=I0[i+1],d=I0[i+2],x=mid(a,c),y=mid(c,d),z=mid(d,a);idx.push(a,x,z,x,c,y,z,y,d,x,y,z);}
 N=nrm(pos,idx);const J=H.J;hero.J=J;const m=pos.length;const aS=new Float32Array(m*4),aT=new Float32Array(m*4);const sm=smooth;
 // 装甲板の場所を骨に沿った位置で決めて外へ盛る
 for(let i=0;i<m;i++){const w=jw[i],p=pos[i],nn=N[i];let b0=0;for(let k=1;k<22;k++)if(w[k]>w[b0])b0=k;const t0=TIP[b0];let t=0,cs=1,sn=0;if(t0!==undefined){const a=new V(...J[b0]),d=new V(...J[t0]).sub(a);const L=d.length();d.divideScalar(L);const r=p.clone().sub(a);t=r.dot(d)/L;r.addScaledVector(d,-t*L);r.normalize();sn=r.x;cs=r.z;}
  const arm=w[7]+w[8]+w[9]+w[11]+w[12]+w[13],leg=w[14]+w[15]+w[18]+w[19];let pl=0,th=.011,k=0;const s=p.x>0?1:-1;
  if(b0===8||b0===12){pl=sm(.1,.17,t)*sm(1.0,.93,t);pl*=1-.9*sm(.035,.0,Math.abs(t-.55))*0;th=.013;k=1;}
  else if(b0===7||b0===11){const e=sm(.52,.42,t+.1*cs);pl=e;th=.02;k=2;}
  else if(b0===15||b0===19){pl=sm(.06,.13,t+.05*cs)*sm(1.02,.95,t);th=.013;k=3;}
  else if(b0===14||b0===18){pl=sm(.16,.24,t)*sm(.8,.72,t)*sm(-.35,-.1,cs*.8+s*sn*.75);th=.011;k=4;}
  else if(b0===16||b0===17||b0===20||b0===21){pl=1;th=.012;k=5;}
  else if(b0===9||b0===13){pl=sm(.35,.2,Math.abs(p.y-J[b0][1])*8)*.0;k=6;}
  else{// 胴
   const f=nn.z,y=p.y;const ax=Math.abs(p.x);k=7;const chest=sm(1.235,1.25,y+ax*.25)*sm(1.52,1.5,y-ax*.12)*sm(-.05,.15,f)*sm(.006,.016,ax);const ab=sm(.0,.25,f)*sm(1.0,1.012,y)*sm(1.225,1.213,y+ax*.25)*sm(.115,.1,ax)*sm(.004,.011,ax)*sm(.0,.012,Math.abs(((y-1.0)/.075+10)%1-.0)*.075)*sm(.0,.012,(1-((y-1.0)/.075+10)%1)*.075);const back=sm(1.2,1.215,y)*sm(1.5,1.485,y)*sm(-.1,-.3,f)*sm(.022,.034,ax);const belt=sm(.945,.957,y+.0)*sm(.995,.985,y);const side=sm(.2,.05,Math.abs(f))*sm(1.05,1.07,y)*sm(1.3,1.28,y)*.8;pl=Math.max(chest,ab*.7,back,belt,side);th=chest>.1?.014:belt>.1?.012:.009;if(b0===4||b0===5){pl=0;}if(b0===6||b0===10){pl=Math.max(pl,sm(.3,.6,t));th=.016;}}
  pl=clamp(pl,0,1);pos[i]=p.clone().addScaledVector(nn,pl*th);aS[i*4]=pl;aS[i*4+1]=k;aS[i*4+2]=arm;aS[i*4+3]=leg;aT[i*4]=t;aT[i*4+1]=cs;aT[i*4+2]=sn;aT[i*4+3]=b0;}
 N=nrm(pos,idx);
 // ヘルメット
 const hb=H.head,c=[0,(hb[1]+hb[4])/2+.004,(hb[2]+hb[5])/2-.008];const hs=new THREE.SphereGeometry(1,72,56),hp=hs.attributes.position;const off=m;const HN=[],hw=new Float32Array(22);hw[5]=1;for(let i=0;i<hp.count;i++){let x=hp.getX(i),y=hp.getY(i),z=hp.getZ(i);const f=z;const ch=smooth(.1,-1,y);let rx=.097*(1-.36*ch),rz=.128*(1-.18*ch*(z>0?1:1.6)),ry=y>0?.128:.136;let X=x*rx,Y=y*ry,Z=z*rz;if(z>0){const fl=smooth(.55,1,z);Z-=fl*.006;}// 目元のくぼみ・稜線
   const ridge=smooth(.028,.0,Math.abs(X))*smooth(.2,.6,y)*(1-smooth(.6,.95,-z));Y+=ridge*.008;const ear=smooth(.35,.05,Math.hypot(z*1.1+.05,y+.02))*smooth(.8,.95,Math.abs(x));X+=Math.sign(x)*ear*.012;pos.push(new V(c[0]+X,c[1]+Y,c[2]+Z));jw.push(hw);}
 for(let i=0;i<hs.index.count;i++)idx.push(hs.index.getX(i)+off);N=nrm(pos,idx);// 球の継ぎ目の法線をそろえる
 const M=pos.length;const S2=new Float32Array(M*4),T2=new Float32Array(M*4);S2.set(aS);T2.set(aT);for(let i=0;i<hp.count;i++){const k=off+i;S2[k*4]=1;S2[k*4+1]=9;T2[k*4]=hp.getX(i);T2[k*4+1]=hp.getY(i);T2[k*4+2]=hp.getZ(i);T2[k*4+3]=5;}for(let r=0;r<=56;r++){const a=off+r*73,z=a+72;const q=N[a].clone().add(N[z]).normalize();N[a].copy(q);N[z].copy(q);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos.flatMap(p=>[p.x,p.y,p.z]),3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N.flatMap(p=>[p.x,p.y,p.z]),3));const aj=new Uint8Array(M*4),aw=new Float32Array(M*4);jw.forEach((w,i)=>{const o=[...w].map((x,k)=>[x,k]).sort((a,b)=>b[0]-a[0]).slice(0,4);const s=o.reduce((a,b)=>a+b[0],0)||1;for(let k=0;k<4;k++){aj[i*4+k]=o[k][1];aw[i*4+k]=o[k][0]/s;}});g.setAttribute('aJ',new THREE.BufferAttribute(aj,4));g.setAttribute('aW',new THREE.BufferAttribute(aw,4));g.setAttribute('aS',new THREE.BufferAttribute(S2,4));g.setAttribute('aT',new THREE.BufferAttribute(T2,4));g.setIndex(idx);return g;}
const SK=`attribute vec4 aJ,aW,aS,aT;uniform vec4 uB[66];uniform mat4 uRoot;mat4 bm(){mat4 M=mat4(0.);for(int k=0;k<4;k++){int x=int(aJ[k]+.5)*3;vec4 a=uB[x],b=uB[x+1],c=uB[x+2];M+=aW[k]*mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.);}return uRoot*M;}\n`;
const CN=13,CR=17;
export function buildHero(scene){const g=body();hero.mats=new Float32Array(66*4);const uB={value:[]};for(let i=0;i<66;i++)uB.value.push(new THREE.Vector4());hero.uB=uB;hero.uRoot={value:new THREE.Matrix4()};hero.uPow={value:0};hero.uHeat={value:new THREE.Color(.25,.75,1)};hero.uGh={value:0};
 const U={uB,uRoot:hero.uRoot,uPow:hero.uPow,uHeat:hero.uHeat,uGh:hero.uGh};
 const m=std({roughness:.4,metalness:.5},{key:'hero',defines:{DYN:'0.',SSR:1,INP:1},uniforms:{...U,uInL:G.uInL},vPars:SK+'varying vec4 vS,vT;varying vec3 vRp,vRn;',vPre:'mat4 SM=bm();',vNormal:'objectNormal=normalize(mat3(SM)*normal);',vert:'transformed=(SM*vec4(position,1.)).xyz;vS=aS;vT=aT;vRp=position;vRn=normal;',fPars:'varying vec4 vS,vT;varying vec3 vRp,vRn;uniform vec4 uInL;uniform float uPow,uGh;uniform vec3 uHeat;float ln(float d,float w){float a=fwidth(d);return smoothstep(w+a,w-a*.2,abs(d));}',
  map:`vec4 cgL=uInL;float pl=vS.x;float k=vS.y;vec3 p=vRp;float ax=abs(p.x);vec3 al;float ro,me;vec3 em=vec3(0.);
 // 下地: 六角の織り
 vec2 hu=(abs(vRn.z)>.5?p.xy:p.zy)*190.;hu.x*=1.1547;hu.y+=mod(floor(hu.x),2.)*.5;vec2 hf=abs(fract(hu)-.5);float hx=abs(max(hf.x*1.5+hf.y,hf.y*2.)-1.);float fz=smoothstep(.7,.25,length(fwidth(hu)));
 al=mix(vec3(.03,.033,.042),vec3(.07,.077,.092),smoothstep(.05,.3,hx)*fz+.5*(1.-fz));ro=.58;me=.15;
 float edge=0.;
 if(k<8.5){float pm=smoothstep(.45,.6,pl);vec3 pc=vec3(.13,.137,.155);float red=0.;if(abs(k-2.)<.4)red=1.;if(abs(k-7.)<.4&&p.y>1.24)red=smoothstep(.0,.004,ax*.62+p.y-1.462)*smoothstep(.03,.034,ax);if(abs(k-3.)<.4)red=smoothstep(.62,.64,vT.x);if(abs(k-1.)<.4)red=smoothstep(.66,.68,vT.x);pc=mix(pc,vec3(.33,.012,.02),red);
  float wear=vn3(p*60.)*.6+vn3(p*170.)*.4;al=mix(al,pc*(.75+.5*wear),pm);ro=mix(ro,.24+.22*wear,pm);me=mix(me,.82,pm);
  // 分割線
  float gl=0.;if(abs(k-1.)<.4||abs(k-3.)<.4){gl=max(ln(vT.x-.42,.008),ln(vT.x-.66,.008));gl=max(gl,ln(vT.z,.03)*step(vT.y,0.)*.8);}if(abs(k-7.)<.4)gl=max(ln(p.y-1.36-ax*.35,.0016),ln(p.y-1.43+ax*.1,.0014)*step(.06,ax));al*=1.-.8*gl*pm;ro=mix(ro,.8,gl*pm);
  edge=smoothstep(.2,.34,pl)*smoothstep(.56,.42,pl);if(abs(k-7.)<.4&&p.y<1.235&&vRn.z>.0)edge*=.22;
  float on=k<1.5?1.:k<2.5?.9:k<3.5?1.:k<4.5?.7:k<5.5?0.:k<6.5?0.:1.;
  em+=uHeat*edge*on*(1.1+3.5*uPow);
  // 胸の印: 二重の逆三角
  if(abs(k-7.)<.4&&vRn.z>.2){vec2 q=vec2(ax,p.y-1.372);float d=max(q.x*.86+q.y*-.5-.0,q.y-.026);d=max(q.x*.87-(.05+q.y)*.5,q.y-.03);float r1=ln(d+.004,.0028),r2=smoothstep(.0,-.004,d+.017);em+=uHeat*(r1*4.+r2*9.)*(.7+1.6*uPow);al=mix(al,vec3(.02),smoothstep(.004,-.002,d));}
  // 背骨の光
  if(abs(k-7.)<.4&&vRn.z<-.2){float sp=smoothstep(.006,.003,ax)*step(1.02,p.y)*step(p.y,1.5)*step(.3,fract(p.y*22.));em+=uHeat*sp*(2.+5.*uPow);}
  if(k>5.5&&k<6.5){al=mix(al,vec3(.06),.6);ro=.45;me=.5;em+=uHeat*uPow*(.6+.4*hx)*1.6;}
 }else{ // 頭
  vec3 q=vT.xyz;float f=q.z;float w=vn3(p*70.);al=vec3(.07,.075,.085)*(.85+.3*w);ro=.2+.15*w;me=.85;float cr=smoothstep(.17,.15,abs(q.x))*step(-.2,q.y+f*.0);al=mix(al,vec3(.34,.012,.02)*(.8+.3*w),cr*(1.-smoothstep(.25,.3,-(q.y-.3)))*step(.36,q.y+max(0.,-f)*.6));
  float vy=q.y-.02+.22*abs(q.x)*abs(q.x)-.1*abs(q.x);float vis=smoothstep(.31,.3,abs(vy-.02)*1.35+smoothstep(.62,1.,abs(q.x))*.32)*smoothstep(.12,.2,f);al=mix(al,vec3(.006,.008,.012),vis);ro=mix(ro,.035,vis);me=mix(me,.25,vis);
  float ey=q.y-.055-.20*abs(q.x);float eye=smoothstep(.0,.012,.062*(1.15-abs(q.x))-abs(ey))*smoothstep(.09,.13,abs(q.x))*smoothstep(.78,.7,abs(q.x))*vis;em+=mix(vec3(.75,.95,1.),uHeat,.5)*eye*(9.+16.*uPow);float bd=smoothstep(.02,.0,abs(abs(vy-.02)*1.35-.325))*smoothstep(.12,.25,f)*.0;em+=uHeat*bd;
  float jl=ln(q.y+.42+.25*abs(q.x)-.2*f,.014)*step(-.3,f);al*=1.-.75*jl;ro=mix(ro,.8,jl);float er=length(vec2(f*1.1+.05,q.y+.02));em+=uHeat*ln(er-.17,.02)*step(.8,abs(q.x))*(2.5+4.*uPow);}
 diffuseColor.rgb=al;`,rough:'roughnessFactor=ro;',metal:'metalnessFactor=me;',emis:`{vec3 vv=normalize(uCam-vWP);vec3 nw=normalize((vec4(normal,0.)*viewMatrix).xyz);float fr=pow(1.-max(dot(nw,vv),0.),3.);totalEmissiveRadiance=em+uHeat*fr*(.05+uPow*.8)+uHeat*uGh*fr*2.;}`});
 const me=hero.mesh=new THREE.Mesh(g,m);me.frustumCulled=false;me.castShadow=me.receiveShadow=true;me.customDepthMaterial=depthMat({key:'hero',uniforms:U,vPars:SK,vert:'transformed=(bm()*vec4(position,1.)).xyz;'});scene.add(me);hero.A=aligner(hero.J);const J=hero.J;hero.leg=Math.hypot(...[0,1,2].map(k=>J[15][k]-J[14][k]))+Math.hypot(...[0,1,2].map(k=>J[16][k]-J[15][k]));for(let i=0;i<22;i++)hero.q.push(new Q());hero.t=hero.q.map(()=>new Q());hero.t2=hero.q.map(()=>new Q());
 // マント
 const cg=new THREE.BufferGeometry();hero.cp=new Float32Array(CN*CR*3);hero.co=new Float32Array(CN*CR*3);cg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(CN*CR*3),3).setUsage(THREE.DynamicDrawUsage));cg.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(CN*CR*3),3).setUsage(THREE.DynamicDrawUsage));const uv=[],ix=[];for(let r=0;r<CR;r++)for(let c=0;c<CN;c++){uv.push(c/(CN-1),r/(CR-1));if(r<CR-1&&c<CN-1){const a=r*CN+c;ix.push(a,a+CN,a+1,a+1,a+CN,a+CN+1);}}cg.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));cg.setIndex(ix);
 const cm=std({roughness:.72,side:THREE.DoubleSide},{key:'cape',defines:{DYN:'0.',INP:1},uniforms:{uPow:hero.uPow,uHeat:hero.uHeat,uInL:G.uInL},vPars:'varying vec2 vU;',vert:'vU=uv;',fPars:'varying vec2 vU;uniform vec4 uInL;uniform float uPow;uniform vec3 uHeat;',map:`vec4 cgL=uInL;vec2 w=vU*vec2(260.,420.);float wv=(sin(w.x)*sin(w.y))*.5+.5;float fz=smoothstep(3.,.6,length(fwidth(w)));bool fr=gl_FrontFacing;vec3 al=fr?vec3(.02,.021,.026):vec3(.30,.01,.018);al*=mix(1.,.8+.4*wv,fz)*(.8+.35*vn(vU*9.));float tr=smoothstep(.9,.995,vU.y+.03*vn(vU*22.));al*=1.-.55*tr;float ed=smoothstep(.018,.008,min(vU.x,1.-vU.x))+smoothstep(.976,.988,vU.y);vec3 em=uHeat*ed*(.5+2.5*uPow);if(vU.y>.965+.035*vn(vec2(vU.x*38.,3.)))discard;diffuseColor.rgb=al;`,normal:'normal=normalize(vNormal);if(!gl_FrontFacing)normal=-normal;',emis:'totalEmissiveRadiance=em;'});
 const c=hero.cape=new THREE.Mesh(cg,cm);c.frustumCulled=false;c.castShadow=c.receiveShadow=true;scene.add(c);hero.capeReset=true;}
// ---- 姿勢
export const POSE={
 up:{hips:[.05,0,0],chest:[-.12,0,0],head:[-.25,0,0],armL:[.42,-.85,-.25],foreL:[.18,-.95,.2],armR:[-.42,-.85,-.25],foreR:[-.18,-.95,.2],thighL:[.08,-.62,.72],shinL:[.0,-.85,-.52],footL:[.7,0,0],thighR:[-.07,-1,-.1],shinR:[-.02,-.97,-.25],footR:[.9,0,0]},
 fall:{chest:[.12,0,0],head:[.2,0,0],armL:[.86,.3,.1],foreL:[.62,.7,.35],armR:[-.86,.3,.1],foreR:[-.62,.7,.35],thighL:[.2,-.8,.5],shinL:[.05,-.75,-.65],footL:[.6,0,0],thighR:[-.2,-.95,.12],shinR:[-.05,-.8,-.6],footR:[.7,0,0]},
 fly:{head:[-.95,0,0],neck:[-.5,0,0],armR:[-.16,1,.12],foreR:[-.03,1,.03],armL:[.3,-.95,-.12],foreL:[.12,-1,.05],thighL:[.09,-1,-.06],shinL:[.03,-1,-.12],footL:[1.15,0,0],thighR:[-.08,-.97,.2],shinR:[-.02,-.9,-.45],footR:[1.15,0,0],clavR:[0,0,-.25]},
 flyb:{head:[-1.05,0,0],neck:[-.55,0,0],armR:[-.28,-.95,-.2],foreR:[-.12,-1,-.08],armL:[.28,-.95,-.2],foreL:[.12,-1,-.08],thighL:[.06,-1,0],shinL:[.02,-1,-.06],footL:[1.25,0,0],thighR:[-.06,-1,0],shinR:[-.02,-1,-.06],footR:[1.25,0,0]},
 hover:{head:[.05,0,0],armL:[.55,-.8,.05],foreL:[.3,-.72,.62],armR:[-.55,-.8,.05],foreR:[-.3,-.72,.62],thighL:[.12,-.95,.25],shinL:[.05,-.85,-.5],footL:[.75,0,0],thighR:[-.12,-1,-.05],shinR:[-.03,-.92,-.38],footR:[.8,0,0]},
 crouch:{hips:[.45,0,0],spine:[.55,0,0],spine1:[.65,0,0],chest:[.7,0,0],head:[.0,0,0],armL:[.45,-.75,-.5],foreL:[.2,-.9,.35],armR:[-.45,-.75,-.5],foreR:[-.2,-.9,.35],thighL:[.32,-.35,.88],shinL:[-.05,-.72,-.68],footL:[.25,0,0],thighR:[-.32,-.35,.88],shinR:[.05,-.72,-.68],footR:[.25,0,0]},
 land:{hips:[.6,.0,0],spine:[.75,0,0],chest:[.85,.35,0],head:[-.1,0,0],armR:[-.3,-.92,.45],foreR:[.1,-1,.12],armL:[.75,.1,-.62],foreL:[.6,.5,-.6],thighL:[.35,-.12,.92],shinL:[0,-.98,-.1],footL:[0,0,0],thighR:[-.2,-.86,-.25],shinR:[-.05,-.12,-1],footR:[1.2,0,0],toeR:[.1,0,0]},
 sprint:{hips:[.55,0,0],spine:[.62,0,0],spine1:[.68,0,0],chest:[.72,0,0],neck:[.3,0,0],head:[.05,0,0],armL:[.32,-.5,-.95],foreL:[.12,-.3,-1],armR:[-.32,-.5,-.95],foreR:[-.12,-.3,-1]},
 dive:{hips:[.0,0,0],head:[-.2,0,0],armR:[-.25,1,.25],foreR:[.2,.6,.8],armL:[.25,1,.25],foreL:[-.2,.6,.8],thighL:[.2,-.3,.9],shinL:[0,-.95,-.35],footL:[.5,0,0],thighR:[-.2,-.3,.9],shinR:[0,-.95,-.35],footR:[.5,0,0]},
 lift:{chest:[-.1,0,0],armL:[.35,.35,.88],foreL:[.12,.55,.85],handL:[0,.9,.5],armR:[-.6,-.75,-.1],foreR:[-.35,-.55,.6]},
 nova:{chest:[-.3,0,0],head:[-.55,0,0],armL:[.98,.25,-.1],foreL:[.95,.35,.05],armR:[-.98,.25,-.1],foreR:[-.95,.35,.05],thighL:[.12,-1,.1],shinL:[.05,-.92,-.4],footL:[.9,0,0],thighR:[-.12,-1,-.02],shinR:[-.05,-.92,-.4],footR:[.9,0,0]},
 sky:{chest:[-.2,0,0],head:[-.7,0,0],armR:[-.2,.95,.25],foreR:[-.05,1,.12],handR:[0,1,0],armL:[.6,-.7,-.2],foreL:[.35,-.5,.6]},
};
const ALL=Object.values(BI),UP=ALL.filter(b=>b>=1&&b<=13),ARMS=ALL.filter(b=>b>=6&&b<=13),RA=[10,11,12,13],LA=[6,7,8,9];
const cache={};const pose=n=>cache[n]||(cache[n]=posed(hero.A,POSE[n],hero.q.map(()=>new Q())));
const e1=new Q(),v1=new V(),v2=new V(),v3=new V();
const mix=(n,w,bones=ALL)=>{if(w<=0)return;const p=pose(n);for(const b of bones)hero.t[b].slerp(p[b],w);};
const aimArm=(R,dir,w)=>{const a=R?11:7;for(const b of[a,a+1,a+2]){e1.setFromUnitVectors(hero.A.rd[b],dir);hero.t[b].slerp(e1,w);}};
// s: {ground,speed(前後),vy,fly,boost,charge,land,act,at,aim(体の向きから見た方向),sprint}
export function poseHero(dt,s){const h=hero,A=h.A,t=h.t;const sp=s.speed;let root=v3.set(...h.J[0]);let k=20,yoff=0;
 const loco=(n,w,f)=>{for(let b=0;b<22;b++){clipQ(n,f,b,e1).multiply(A.al[b]);if(w>=1)t[b].copy(e1);else t[b].slerp(e1,w);}clipR(n,f,v1).multiplyScalar(h.leg);};
 h.phase+=dt;
 if(s.ground){const w1=smooth(.2,1.2,sp),w2=smooth(2.4,5,sp);const cad=30*clamp(sp/(CL.run.sp*h.leg),.75,2.6);loco('idle',1,h.phase*30);let ry=v1.y;if(w1>0){loco('walk',w1,h.fr=(h.fr||0)+dt*30*clamp(sp/(CL.walk.sp*h.leg),.6,1.6)*(w2<1?1:0));ry=lerp(ry,v1.y,w1);}if(w2>0){h.rf=(h.rf||0)+dt*cad;loco('run',w2,h.rf);ry=lerp(ry,v1.y,w2);}mix('sprint',smooth(14,40,sp),[0,1,2,3,4,5,...ARMS]);root.set(0,h.J[0][1]*.985,h.J[0][2]);h.snap=true;}
 else{for(let b=0;b<22;b++)t[b].copy(pose('hover')[b]);h.snap=false;if(s.fly){mix('fly',s.boost?0:smooth(12,45,sp));mix('flyb',s.boost?1:0);}else{mix('up',s.vy>0?1:smooth(-18,2,s.vy));if(s.vy<=0)mix('fall',smooth(2,-14,s.vy));}k=11;}
 if(s.charge>0)mix('crouch',smooth(0,.25,s.charge));
 if(s.land>0){mix('land',smooth(0,.5,s.land));}
 if(s.dive)mix('dive',1);
 const a=s.act,at=s.at;
 if(a==='punch'){const R=s.alt;const w=at<.09?smooth(0,.06,at):1-smooth(.22,.48,at);const wind=1-smooth(.03,.1,at);const d=v2.copy(s.aim);const tw=(R?1:-1)*(wind*-.7+(1-wind)*.75);e1.setFromEuler(new THREE.Euler(.12,tw*w,0));for(const b of[1,2,3])t[b].slerp(e1.clone().multiply(t[b]),w*(b/3));const pull=v1.set(R?-.5:.5,-.35,-.8).normalize();const dir=d.clone().lerp(pull,wind).normalize();aimArm(R,dir,w);const o=v1.set(R?.45:-.45,-.55,.3).normalize();const ob=R?7:11;e1.setFromUnitVectors(A.rd[ob],o);t[ob].slerp(e1,w*.8);e1.setFromUnitVectors(A.rd[ob+1],v1.set(R?-.1:.1,.55,.8).normalize());t[ob+1].slerp(e1,w*.8);t[ob+2].slerp(e1,w*.8);k=46;}
 else if(a==='laser'){const w=smooth(0,.12,at);const d=v2.copy(s.aim);aimArm(true,d,w);const l=v1.set(.28,-.12,.9).lerp(d,.55).normalize();aimArm(false,l,w);e1.setFromEuler(new THREE.Euler(clamp(-d.y,-.7,.7)*.5,0,0));for(const b of[2,3])t[b].premultiply(e1);k=26;}
 else if(a==='grab'){mix('lift',smooth(0,.15,at),UP);const d=v2.copy(s.aim);d.y+=.25;d.normalize();aimArm(false,d,smooth(0,.15,at));}
 else if(a==='nova'){mix('nova',smooth(0,.3,at));}
 else if(a==='sky'){mix('sky',smooth(0,.15,at)*(1-smooth(.75,1.1,at)),UP);}
 else if(a==='push'){const w=smooth(0,.08,at)*(1-smooth(.3,.6,at));const d=v2.copy(s.aim);aimArm(true,v1.copy(d).add(v3.set(-.15,0,0)).normalize().clone(),w);aimArm(false,v1.copy(d).add(v3.set(.15,0,0)).normalize().clone(),w);root.set(0,h.J[0][1]*.985,h.J[0][2]);k=34;}
 const f=1-Math.exp(-k*dt);for(let b=0;b<22;b++)h.q[b].slerp(t[b],f);
 let P=skin(h.J,h.q,root,h.mats);
 // 足を地面に合わせる
 const lo=Math.min(P[16].y-h.J[16][1],P[20].y-h.J[20][1],P[17].y-h.J[17][1],P[21].y-h.J[21][1]);h.lo=damp(h.lo??0,h.snap||s.land>0||s.charge>0?-lo:0,h.snap?26:10,dt);const run=smooth(3,6,sp)*(s.ground?1:0);const bounce=run*Math.abs(Math.sin((h.rf||0)/CL.run.n*6.283))*.05;
 for(let b=0;b<22;b++)h.mats[b*12+7]+=h.lo+bounce;for(let i=0;i<66;i++)h.uB.value[i].fromArray(h.mats,i*4);h.wj=P;h.jo=h.lo+bounce;}
const up=new V(0,1,0),M=new THREE.Matrix4(),cq=new Q(),eu=new THREE.Euler();
export function placeHero(){const h=hero;cq.setFromEuler(eu.set(h.tilt,h.yaw,h.roll,'YXZ'));h.rot.copy(cq);const c=.98;M.makeRotationFromQuaternion(cq);v1.set(0,-c,0).applyQuaternion(cq);M.setPosition(h.pos.x+v1.x,h.pos.y+c+v1.y,h.pos.z+v1.z);h.uRoot.value.copy(M);}
// 骨の世界位置
export function joint(b,o){const p=hero.wj[b];return o.set(p.x,p.y+hero.jo,p.z).applyMatrix4(hero.uRoot.value);}
// ---- マントの布 (体の中心からの相対位置で計算する)
const pv=new V(),acc=new V(),lv=new V(),wv=new V();
export function stepCape(dt,vel){const h=hero,p=h.cp,o=h.co;const c=h.cape.geometry.attributes.position.array;const lx=.044,ly=.084;
 const shl=joint(7,new V()).sub(h.pos),shr=joint(11,new V()).sub(h.pos),ch=joint(4,new V()).sub(h.pos);const back=v1.set(0,0,-1).applyQuaternion(h.q[3]).applyQuaternion(h.rot).clone();const cap=[];for(const[a,b,r]of[[4,0,.165],[0,15,.13],[0,19,.13],[15,16,.09],[19,20,.09],[7,8,.075],[11,12,.075]]){cap.push([joint(a,new V()).sub(h.pos),joint(b,new V()).sub(h.pos),r]);}
 const pin=[];for(let i=0;i<CN;i++){const f=i/(CN-1);const q=shl.clone().lerp(shr,f*.86+.07);q.lerp(ch,.32*Math.sin(f*Math.PI));q.addScaledVector(back,.105+.03*Math.sin(f*Math.PI));q.y+=.035+.02*Math.sin(f*Math.PI);pin.push(q);}
 if(h.capeReset){h.capeReset=false;for(let r=0;r<CR;r++)for(let i=0;i<CN;i++){const k=(r*CN+i)*3;p[k]=o[k]=pin[i].x+back.x*.05*r*.3;p[k+1]=o[k+1]=pin[i].y-r*ly;p[k+2]=o[k+2]=pin[i].z+back.z*.05*r*.3;}}
 acc.copy(vel).sub(lv).divideScalar(Math.max(dt,.004));if(acc.length()>160)acc.setLength(160);lv.copy(vel);const T=G.uTime.value;wv.copy(vel).multiplyScalar(-1);const wl=wv.length();if(wl>26)wv.setLength(26+Math.min(14,(wl-26)*.1));wv.x+=Math.sin(T*.9)*1.1+.8;wv.z+=Math.cos(T*.7)*1.1;const gy=Math.min(0,gAt(h.pos.x,h.pos.y,h.pos.z)-h.pos.y)+.03;
 const n=3,sd=Math.min(dt,.033)/n;for(let s=0;s<n;s++){for(let r=1;r<CR;r++)for(let i=0;i<CN;i++){const k=(r*CN+i)*3;const vx=p[k]-o[k],vy=p[k+1]-o[k+1],vz=p[k+2]-o[k+2];o[k]=p[k];o[k+1]=p[k+1];o[k+2]=p[k+2];const g=2.6*(.6+.5*Math.sin(T*7+i*.8+r*.55)+.25*Math.sin(T*13+i*1.7-r));const D=.972;const wx=wv.x*g*.62,wy=wv.y*g*.62,wz=wv.z*g*.62;const fl=wl>12?Math.sin(T*26+r*.9+i*.35)*Math.min(wl,40)*.5:0;p[k]+=vx*D+(wx-acc.x*.35+back.z*fl*.3)*sd*sd;p[k+1]+=vy*D+(-11+wy-acc.y*.35+fl)*sd*sd;p[k+2]+=vz*D+(wz-acc.z*.35-back.x*fl*.3)*sd*sd;}
  for(let i=0;i<CN;i++){p[i*3]=pin[i].x;p[i*3+1]=pin[i].y;p[i*3+2]=pin[i].z;}
  for(let it=0;it<5;it++){for(let r=0;r<CR;r++)for(let i=0;i<CN;i++){const a=r*CN+i;const lk=(b,L,sf=1)=>{const x=a*3,y=b*3;const dx=p[y]-p[x],dy=p[y+1]-p[x+1],dz=p[y+2]-p[x+2];const d=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-6;let e=(d-L)/d*sf;const wa=r===0?0:1,wb=b<CN?0:1;if(!(wa+wb))return;e/=wa+wb;p[x]+=dx*e*wa;p[x+1]+=dy*e*wa;p[x+2]+=dz*e*wa;p[y]-=dx*e*wb;p[y+1]-=dy*e*wb;p[y+2]-=dz*e*wb;};if(r<CR-1)lk(a+CN,ly);if(i<CN-1)lk(a+1,lx*(.75+r/CR*1.15),.7);if(r<CR-2)lk(a+2*CN,ly*2,.18);if(r<CR-1&&i<CN-1)lk(a+CN+1,Math.hypot(ly,lx*(.75+r/CR*1.15)),.3);}
   for(let r=1;r<CR;r++)for(let i=0;i<CN;i++){const k=(r*CN+i)*3;for(const[a,b,R]of cap){const abx=b.x-a.x,aby=b.y-a.y,abz=b.z-a.z;const t=clamp(((p[k]-a.x)*abx+(p[k+1]-a.y)*aby+(p[k+2]-a.z)*abz)/(abx*abx+aby*aby+abz*abz),0,1);const dx=p[k]-a.x-abx*t,dy=p[k+1]-a.y-aby*t,dz=p[k+2]-a.z-abz*t;const d=Math.sqrt(dx*dx+dy*dy+dz*dz);if(d<R){const m=(R-d)/(d||1e-5);p[k]+=dx*m;p[k+1]+=dy*m;p[k+2]+=dz*m;}}if(p[k+1]<gy)p[k+1]=gy;}}}
 for(let i=0;i<p.length;i++)if(!isFinite(p[i])){h.capeReset=true;return;}
 for(let i=0;i<CN*CR;i++){c[i*3]=p[i*3]+h.pos.x;c[i*3+1]=p[i*3+1]+h.pos.y;c[i*3+2]=p[i*3+2]+h.pos.z;}const ge=h.cape.geometry;ge.attributes.position.needsUpdate=true;ge.computeVertexNormals();}
