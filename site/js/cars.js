// 街を走る車: タクシー・乗用車・商用バン・路線バス・ミニバン・小型トラック。形・材質・交通の流れ・吹き飛び
import * as THREE from 'three';import {std,G} from './shade.js';import {W,groundY,cls,floorAt,solidAt} from './world.js';import {Kit,Inst,mat4,loose} from './kit.js';import {rng,clamp,lerp,smooth,damp} from './util.js';import {sig} from './people.js';import {props} from './props.js';import {explode,puff,sparks,glass} from './fx.js';
const V=THREE.Vector3,Q=THREE.Quaternion;
export const cars={list:[],I:[],hits:0,n:150};
// ---- 形: 断面を前後に並べて車体をつくる (+z が前)
const at=(t,z)=>{for(let i=0;i<t.length-1;i++){const a=t[i],b=t[i+1];if(z<=b[0]){const k=clamp((z-a[0])/(b[0]-a[0]),0,1);return lerp(a[1],b[1],k);}}return t[t.length-1][1];};
const soft=(t,z,r)=>{let s=0;for(let i=-3;i<=3;i++)s+=at(t,z+i*r/3);return s/7;};
const KD=[
 {n:'taxi',L:4.4,W:.85,yb:.2,wr:.32,wz:[-1.36,1.39],sh:[[-2.2,.96],[-1.6,1.0],[1.0,.98],[1.5,.94],[2.2,.74]],ro:[[-2.2,1.04],[-2.1,1.4],[-1.9,1.66],[-1.25,1.75],[.2,1.76],[.6,1.67],[1.32,1.07],[1.6,.97],[2.0,.88],[2.2,.74]],rw:.67,win:[-1.86,1.12],pil:[-.98,.04],sm:.11},
 {n:'sedan',L:4.6,W:.9,yb:.18,wr:.335,wz:[-1.38,1.4],sh:[[-2.3,.88],[-1.7,.97],[.9,.92],[1.7,.82],[2.3,.66]],ro:[[-2.3,.94],[-2.12,1.12],[-1.3,1.38],[-.3,1.47],[.2,1.45],[1.16,.98],[1.8,.85],[2.3,.68]],rw:.6,win:[-1.6,.94],pil:[-.42],sm:.18},
 {n:'van',L:4.69,W:.85,yb:.22,wr:.33,wz:[-1.3,1.27],sh:[[-2.35,1.05],[1.4,1.05],[2.1,.94],[2.35,.78]],ro:[[-2.35,1.86],[-2.28,1.95],[.9,1.98],[1.3,1.9],[1.95,1.14],[2.14,.98],[2.35,.8]],rw:.76,win:[.52,1.68],pil:[],sm:.09},
 {n:'bus',L:10.4,W:1.22,yb:.26,wr:.46,wz:[-2.9,3.1],sh:[[-5.2,1.15],[5.2,1.0]],ro:[[-5.2,2.86],[-5.1,3.0],[4.6,3.02],[4.98,2.95],[5.2,2.5]],rw:1.12,win:[-4.75,4.5],pil:[-3.2,-1.6,0,1.6,3.0],sm:.1},
 {n:'mini',L:4.95,W:.925,yb:.17,wr:.35,wz:[-1.5,1.5],sh:[[-2.47,1.02],[-1.8,1.06],[1.2,1.04],[1.7,.98],[2.47,.8]],ro:[[-2.47,1.1],[-2.38,1.6],[-2.22,1.86],[-1.5,1.94],[.3,1.93],[.8,1.8],[1.5,1.13],[1.75,1.03],[2.2,.94],[2.47,.82]],rw:.72,win:[-2.12,1.3],pil:[-1.1,.1],sm:.11},
 {n:'truck',L:5.2,W:.94,yb:.34,wr:.36,wz:[-1.45,1.72],sh:[[-2.6,.8],[1.0,.8],[1.18,1.12],[2.4,1.06],[2.6,.9]],ro:[[-2.6,.82],[1.0,.82],[1.08,2.0],[1.95,2.04],[2.25,1.74],[2.5,1.16],[2.6,.92]],rw:.8,win:[1.2,2.34],pil:[],sm:.05,top:2.95}];
function carGeo(K){const pos=[],s=[],ix=[];const N=K.n==='bus'?64:52,M=15;const hl=K.L/2;const zs=[];for(let i=0;i<=N;i++){const t=i/N*2-1;zs.push(Math.sign(t)*Math.pow(Math.abs(t),.8)*hl);}
 const sec=z=>{const e=Math.max(0,(Math.abs(z)-(hl-.75))/.75);const w=K.W*(1-.13*e*e*(K.n==='bus'?.35:1));const ys=soft(K.sh,z,.25),yr=Math.max(ys+.02,soft(K.ro,z,K.sm));const yb=K.yb+.16*e*e;const cab=smooth(.03,.3,yr-ys);const rw=lerp(w*.86,Math.min(K.rw,w*.93),smooth(.05,.7,yr-ys));const up=yr-ys;const P=[[0,yb],[w*.8,yb],[w*.955,yb+.05],[w*.99,yb+.18],[w,lerp(yb,ys,.55)],[w*.995,lerp(yb,ys,.8)],[w*.975,ys-.03],[w*.945,ys+.005]];const R=[[.10,.12],[.35,.42],[.7,.78]];for(const[a,b]of R)P.push([lerp(lerp(w*.93,w*.72,a),lerp(w*.93,rw,b),cab),ys+up*lerp(.4+.5*a,b,cab)]);P.push([lerp(w*.62,rw*.965,cab),yr-lerp(.0,.05,cab)]);P.push([lerp(w*.5,rw*.86,cab),yr-lerp(0,.012,cab)]);P.push([rw*.5,yr+.012]);P.push([0,yr+.02]);return P;};
 const SV=[0,.08,.14,.2,.3,.42,.48,.5,.54,.64,.74,.8,.86,.93,1];
 const push=(x,y,z,a,b)=>{pos.push(x,y,z);s.push(a,b);return pos.length/3-1;};const rows=[];for(const z of zs){const P=sec(z);const r=[];for(let j=0;j<M;j++)r.push(push(P[j][0],P[j][1],z,SV[j],1));for(let j=M-2;j>0;j--)r.push(push(-P[j][0],P[j][1],z,SV[j],1));rows.push(r);}
 const C=rows[0].length;for(let i=0;i<N;i++)for(let j=0;j<C;j++){const a=rows[i][j],b=rows[i][(j+1)%C],c=rows[i+1][(j+1)%C],d=rows[i+1][j];ix.push(a,b,c,a,c,d);}
 for(const[i,sg]of[[0,-1],[N,1]]){const z=zs[i];const P=sec(z);const yc=(P[0][1]+P[14][1])/2;let prev=rows[i];for(const[k,dz]of[[.93,.045],[.6,.075],[.0,.085]]){const r=[];for(let j=0;j<C;j++){const q=prev===rows[i]?rows[i][j]:rows[i][j];const x=pos[q*3]*k,y=yc+(pos[q*3+1]-yc)*k;r.push(push(x,y,z+sg*dz,s[q*2],1));}for(let j=0;j<C;j++){const a=prev[j],b=prev[(j+1)%C],c=r[(j+1)%C],d=r[j];if(sg>0)ix.push(a,b,c,a,c,d);else ix.push(a,c,b,a,d,c);}prev=r;}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();
 const k=new Kit();k.add(g,null,[0,0,0],[0,0,0,0]);const nb=pos.length/3;const col=[];for(let i=0;i<nb;i++)col.push(s[i*2],1,0);k.c=col;k.m=new Array(nb*4).fill(0);
 const T=[.02,2,0],Rm=[.5,3,0],r=K.wr;for(const z of K.wz)for(const sd of[-1,1]){const x=sd*(K.W-.115);k.add(new THREE.CylinderGeometry(r,r,.23,28,1),mat4(x,r,z,0,0,Math.PI/2),T,[.9,0,0,0]);k.add(new THREE.TorusGeometry(r-.05,.05,6,28),mat4(x+sd*.1,r,z,0,Math.PI/2),T,[.9,0,0,0]);k.cyl(r*.74,r*.7,.03,24,mat4(x+sd*.113,r,z,0,0,-sd*Math.PI/2),Rm,[.25,.9,0,0]);}
 for(const sd of[-1,1])if(K.n!=='bus'){k.rbox(.2,.09,.12,.02,mat4(sd*(K.W+.03),at(K.sh,1.0)+.1,K.win[1]-.35),[.5,4,0],[.3,.2,0,0]);}
 if(K.n==='taxi'){k.rbox(.46,.13,.17,.03,mat4(0,1.845,.12),[.5,5,0],[.3,.2,0,0]);k.box(.3,.02,.14,mat4(0,1.775,.12),[.5,4,0],[.3,.2,0,0]);}
 if(K.n==='truck'){k.rbox(1.86,2.05,3.5,.03,mat4(0,1.93,-.82),[.5,6,0],[.4,.1,0,0]);k.box(1.5,.12,3.4,mat4(0,.86,-.82),[.5,4,0],[.4,.1,0,0]);}
 if(K.n==='bus')k.rbox(1.6,.2,4.2,.05,mat4(0,3.1,-1),[.5,4,0],[.5,.2,0,0]);
 return k.build();}
function carMat(K,i){const f=v=>(+v).toFixed(3);const hl=K.L/2;return std({color:0xffffff},{key:'car'+i,defines:{SSR:1,DYN:'0.'},
 vPars:'attribute vec3 aCol;attribute vec4 aM;varying vec3 vCo,vLp,vLn;varying vec4 vMm,vTi;\n#ifdef USE_INSTANCING\nattribute vec4 iT;\n#endif\n',vert:'vCo=aCol;vMm=aM;vLp=position;vLn=normal;vTi=vec4(1.);\n#ifdef USE_INSTANCING\nvTi=iT;\n#endif\n',
 fPars:'varying vec3 vCo,vLp,vLn;varying vec4 vMm,vTi;float ed(float d,float w){float a=fwidth(d)+1e-5;return clamp((w-abs(d))/a+.5,0.,1.);}float st(float d){float a=fwidth(d)+1e-5;return clamp(d/a+.5,0.,1.);}',
 map:`vec3 p=vLp;float pt=vCo.g;float s=vCo.r;float ax=abs(p.x);vec3 al;float ro,me;vec3 em=vec3(0.);float br=step(1.5,vTi.a);float wk=step(vTi.a,-.5);float lon=1.-wk;
 if(pt<1.5){vec3 n=normalize(vLn);float gr=vn3(p*2.3);al=vTi.rgb*(.96+.06*gr);ro=.16;me=.25;
  float side=st(abs(n.x)-.55);float hz=${f(hl)};
  // 窓
  float y0=${f(at(K.sh,0))}+.06,y1=${f(at(K.ro,-.3))}-.10;float yr0=p.z;float win=0.;float wz0=${f(K.win[0])},wz1=${f(K.win[1])};
  float sw=st(s-.525)*st(.775-s)*side;float zf=wz1-(p.y-y0)*${K.n==='bus'?'.02':K.n==='truck'?'.42':K.n==='van'?'.75':'1.02'};float zr=wz0+(p.y-y0)*${K.n==='bus'||K.n==='van'||K.n==='truck'?'.0':K.n==='sedan'?'.55':'.3'};sw*=st(zf-p.z)*st(p.z-zr);
  float pil=0.;${K.pil.map(z=>`pil=max(pil,ed(p.z-(${f(z)}),${K.n==='bus'?'.05':'.045'}));`).join('')}sw*=1.-pil*.0;
  float fw=st(n.z-.32)*st(p.y-y0+.02)*st(${f(at(K.ro,-.3))}-.045-p.y)*st(${f(K.rw)}-.03+(${f(at(K.ro,-.3))}-p.y)*.12-ax);
  float rw=st(-n.z-.${K.n==='van'?'92':'22'})*st(p.y-y0-.03)*st(${f(at(K.ro,-.3))}-.1-p.y)*st(${f(K.rw)}-.07-ax);
  ${K.n==='bus'?'fw=st(n.z-.5)*st(p.y-1.15)*st(2.55-p.y)*st(1.08-ax);rw=st(-n.z-.5)*st(p.y-1.75)*st(2.6-p.y)*st(.85-ax);':''}
  win=max(sw,max(fw,rw));
  
  // 板の分割線・取っ手
  float ln=0.;if(p.y>${f(K.yb+.13)}){${K.pil.concat(K.n==='bus'?[]:[K.win[1]-.42]).map(z=>`ln=max(ln,ed(p.z-(${f(z)})+max(0.,.55-p.y)*.25,.006)*side);`).join('')}ln=max(ln,ed(p.y-.42,.006)*side*st(p.z+${f(-K.wz[0]-.45)})*st(${f(K.wz[1]-.45)}-p.z));}
  ${K.n==='sedan'?'ln=max(ln,ed(abs(p.x)-.70+(p.z-1.)*.05,.006)*st(p.z-1.0)*st(n.y-.5));ln=max(ln,ed(p.z+1.86,.006)*st(n.y-.4)*st(.7-ax));':''}
  al*=1.-.8*ln*(1.-win);ro=mix(ro,.7,ln);
  // すそと車輪のくぼみ
  float dk=st(${f(K.yb+.15)}-p.y);vec2 wv=vec2(min(abs(p.z-(${f(K.wz[0])})),abs(p.z-(${f(K.wz[1])}))),p.y-${f(K.wr)});float ar=length(wv);float arch=st(${f(K.wr+.055)}-ar)*st(.5-abs(n.y));float lip=ed(ar-${f(K.wr+.075)},.02)*side;al=mix(al,vec3(.018),max(dk,lip*.7));ro=mix(ro,.65,max(dk,lip));me=mix(me,0.,dk);al=mix(al,vec3(.004),arch);ro=mix(ro,1.,arch);me*=1.-arch;
  ${K.n==='van'?'float cq=fract(vTi.g*37.3);float st0=step(.45,cq)*side*st(.3-p.z)*st(p.z+2.1);vec3 gc=cq<.63?vec3(.02,.2,.55):cq<.82?vec3(.03,.35,.12):vec3(.6,.04,.03);al=mix(al,gc,st0*max(ed(p.y-1.0,.045),ed(p.y-1.42,.085)*st(.62-abs(p.z+.9))*step(.32,vn(vec2(p.z*13.,p.y*9.+cq*40.)))));':''}
  ${K.n==='bus'?'float toe=st(vTi.r-vTi.b-.12);vec3 bc=mix(vec3(.62,.012,.02),vec3(.012,.26,.07),toe);float bd=mix(max(ed(p.y-1.02,.085),ed(p.y-.5,.03)),max(ed(p.y-.93,.16),st(-4.1-p.z+(p.y-1.)*.5)*st(2.2-p.y)*st(p.y-.77)),toe)*max(side,st(abs(n.z)-.55));bd=max(bd,(1.-toe)*side*ed(p.y-2.78,.07));al=mix(al,bc,bd);float ds=side*st(p.x)*max(ed(p.z-3.75,.5),ed(p.z+.4,.62))*st(p.y-.38)*st(2.4-p.y);win=max(win,ds);al=mix(al,vec3(.02),side*st(s-.5)*st(.8-s)*(1.-sw));':''}
  // 窓の中: 黒いガラスに車内の灯り
  vec3 V0=normalize(vWP-uCam);float ig=vn3(p*vec3(3.,5.,2.2)+vTi.rgb*9.);vec3 inn=mix(vec3(.012,.014,.017),vec3(.05,.045,.04),ig);al=mix(al,inn,win);ro=mix(ro,.045,win);me=mix(me,.1,win);${K.n==='bus'?`{vec3 vl=normalize(vec3(0.,0.,1.));float pz=p.z*1.1;float seat=st(1.62+.05*step(.5,fract(pz*.5))-p.y)*st(.36-abs(fract(pz)-.5))*st(p.y-.9);float hdm=st(.115-length(vec2((fract(pz)-.5)*.9,p.y-1.80-.05*sin(floor(pz)*7.))))*step(.45,h21(vec2(floor(pz),vTi.g*31.+sign(p.x))));float bod=st(.2-abs(fract(pz)-.5)*.9)*st(1.72-p.y)*step(.45,h21(vec2(floor(pz),vTi.g*31.+sign(p.x))));float lt=smoothstep(.05,.0,abs(p.y-2.42));float gl0=smoothstep(1.1,2.4,p.y);vec3 rm=vec3(1.,.86,.66)*(.10+.34*gl0);rm=mix(rm,vec3(.03,.10,.12),seat);rm=mix(rm,vec3(.05,.035,.03),max(hdm,bod));rm+=vec3(1.,.9,.75)*lt*1.8;float pol=ed(fract(p.z*.42)-.5,.008);rm=mix(rm,vec3(.7,.5,.1)*.4,pol);em+=win*lon*rm*uNight*.8;al=mix(al,vec3(.012),win);}`:'em+=win*lon*vec3(1.,.72,.42)*(.02+.10*smoothstep(.45,.8,ig))*uNight;'}al=mix(al,vec3(.01),win*pil);em*=1.-pil*win;
  ${K.n==='bus'?`{float dy=p.y-2.66;float fr=step(4.2,p.z)*st(n.z-.3)*st(.115-abs(dy))*st(.82-ax);float sd=side*st(.1-abs(p.y-2.44))*st(.55-abs(p.z-2.3));float bx=max(fr,sd);al=mix(al,vec3(.006),bx);float cu=fr>.5?p.x:p.z,cv2=fr>.5?dy:p.y-2.44;float ld=step(.5,vn(vec2(cu*34.,cv2*30.+vTi.g*90.)))*st(.075-abs(cv2))*step(.12,fract(cu*2.6));em+=bx*ld*vec3(1.,.42,.05)*lon*2.2;ro=mix(ro,.3,bx);win*=1.-bx;}`:''}
  ${K.n==='taxi'?`{float sg=st(n.z-.3)*st(.17-abs(p.x+.34))*st(.055-abs(p.y-1.14));em+=sg*step(.42,vn(vec2(p.x*60.,p.y*50.)))*vec3(1.,.04,.02)*lon*3.*step(.35,fract(vTi.b*71.+vTi.r*13.));}`:''}
  // 灯り: 左右の前照灯と尾灯
  float fy=${f({bus:.78,truck:.78,sedan:.665,van:.82,mini:.84,taxi:.8}[K.n])},ry=${f({bus:1.15,truck:.72,sedan:.86,van:.98,mini:1.05,taxi:.95}[K.n])};float hx=ax-${f(K.W*.74)};float hd=st(1.-length(vec2(hx/${f(K.W*.2)},(p.y-fy-hx*.12)/${f({bus:.1,truck:.09,sedan:.055,van:.095,mini:.07,taxi:.1}[K.n])})))*step(hz-.55,p.z);float hc=smoothstep(.95,.2,length(vec2((hx+.02)/.09,(p.y-fy)/.06)));al=mix(al,vec3(.42,.44,.46),hd*.8);ro=mix(ro,.08,hd);em+=vec3(1.,.95,.84)*lon*hd*(.5+hc*15.)*(.10+.9*smoothstep(.2,.7,uNight));
  float rl=st(${f({bus:.13,truck:.055,sedan:.06,van:.2,mini:.17,taxi:.17}[K.n])}-abs(p.y-ry))*st(ax-${f(K.W*{bus:.8,truck:.62,sedan:.6,van:.86,mini:.8,taxi:.82}[K.n])})*step(p.z,-hz+.3);al=mix(al,vec3(.16,.006,.006),rl);ro=mix(ro,.12,rl);em+=vec3(1.,.028,.012)*lon*rl*(1.6*smoothstep(.1,.6,uNight)+br*9.);
  // 前後の下の開口・番号札
  float gl=max(st(-abs(p.y-.36)+.085)*st(${f(K.W*.66)}-ax),st(.${K.n==='sedan'?'035':K.n==='bus'?'03':'085'}-abs(p.y-fy+.02))*st(${f(K.W*.5)}-ax))*step(hz-.4,p.z)*st(n.z-.3);al=mix(al,vec3(.012)+.05*step(.5,fract(p.y*22.)),gl);ro=mix(ro,.5,gl);float np=st(.165-ax)*st(.083-abs(p.y-${f(K.n==='bus'?.6:.47)}))*step(hz-.3,abs(p.z))*st(abs(n.z)-.5);float tx=step(.55,vn(vec2(p.x*46.,p.y*30.)+vTi.rg*50.));al=mix(al,mix(vec3(.78),vec3(.02,.16,.08),tx*st(.12-ax)*st(.05-abs(p.y-${f(K.n==='bus'?.6:.47)}))),np);ro=mix(ro,.5,np);
  // 汚れと水滴
  float dt=smoothstep(.62,.25,p.y)*(.4+.6*vn3(p*4.));al=mix(al,vec3(.09,.085,.075),dt*.28*(1.-win));ro=mix(ro,.55,dt*.4*(1.-win));
 }else if(pt<2.5){al=vec3(.018);ro=.85;me=0.;}
 else if(pt<3.5){vec2 q;float bz=1e9;float zc=0.;${K.wz.map(z=>`if(abs(p.z-(${f(z)}))<bz){bz=abs(p.z-(${f(z)}));zc=${f(z)};}`).join('')}q=vec2(p.z-zc,p.y-${f(K.wr)});float a=atan(q.y,q.x),r=length(q);float sp=smoothstep(.2,.32,abs(fract(a/1.2566)-.5)+(.12-r)*1.2);al=mix(vec3(.42,.43,.45),vec3(.01),sp*step(.05,r));ro=mix(.28,.8,sp);me=mix(.9,0.,sp);}
 else if(pt<4.5){al=vec3(.02);ro=.25;me=.2;}
 else if(pt<5.5){al=vec3(.62,.6,.5);ro=.35;me=0.;float tx=st(.045-abs(p.y-1.845))*st(.16-ax)*step(.5,vn(vec2(p.x*38.,p.y*34.)))*st(abs(vLn.z)-.5);al=mix(al,vec3(.02,.05,.2),tx);em=vec3(1.,.86,.5)*(1.-tx)*lon*(.05+1.5*smoothstep(.2,.7,uNight));}
 else{vec3 n=normalize(vLn);float q=fract(vTi.g*37.3);al=vec3(.72,.73,.73)*(.93+.1*vn3(p*3.));ro=.38;me=.1;float sd=st(abs(n.x)-.5);al*=1.-.35*sd*ed(fract(p.z*1.72)-.5,.012);al*=1.-.6*st(abs(n.z)-.5)*max(ed(p.x,.008),max(ed(ax-.86,.012),ed(p.y-.98,.012)));vec3 gc=q<.4?vec3(.02,.17,.5):q<.7?vec3(.55,.05,.03):vec3(.02,.3,.12);float lg=sd*(st(.1-abs(p.y-1.3))+st(.27-abs(p.y-2.1))*st(1.05-abs(p.z+.8))*step(.38,vn(vec2(p.z*7.,p.y*5.+q*50.))));al=mix(al,gc,min(1.,lg)*step(.25,q));al=mix(al,vec3(.1,.095,.09),smoothstep(1.4,.8,p.y)*.35);}
 if(wk>.5){float c=vn3(p*3.)*.6+vn3(p*9.)*.4;al=mix(al*.35,vec3(.02,.017,.015),smoothstep(.3,.6,c));ro=mix(ro,.9,.8);me*=.3;em+=vec3(2.6,.5,.06)*smoothstep(.62,.78,vn3(p*4.+vec3(0.,-uTime*.7,0.)))*smoothstep(.9,.3,p.y/${f(at(K.ro,0))});}
 diffuseColor.rgb=al;`,rough:'roughnessFactor=ro;',metal:'metalnessFactor=me;',emis:'totalEmissiveRadiance=em*uLit;'});}
// ---- 道の網
const GR={n:null,e:null,out:null};
const PAINT=[[.75,.76,.77],[.78,.78,.77],[.76,.77,.78],[.02,.02,.022],[.018,.018,.021],[.03,.03,.034],[.38,.39,.4],[.46,.47,.48],[.16,.17,.18],[.03,.06,.17],[.3,.02,.025],[.34,.3,.25]];
let glow,th0=0;
export function buildCars(scene){const n=W.net.car;GR.n=n.n;GR.e=n.e.map(e=>{const a=n.n[e[0]],b=n.n[e[1]];const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1;return{a:e[0],b:e[1],ow:e[2],rk:e[3],w:e[4]||5,c:e[4]?e[5]:0,L,dx:dx/L,dz:dz/L,mx:(a[0]+b[0])/2,mz:(a[1]+b[1])/2};}); // 車線の外側が建物の角・地下鉄の入口・歩道にかかるときは、そちら側だけ道を細くする
 for(const e of GR.e)if(e.w>4&&Math.max(Math.abs(e.mx),Math.abs(e.mz))<640)for(const s of[1,-1])for(let t=0;t<16&&e.w>4.2;t++){const d=e.c+s*(e.w/2-.95),A=GR.n[e.a];let h=false,c2=0,n=0;for(let u=-1;u<e.L+1&&!h;u+=.8){const x=A[0]+e.dx*u-e.dz*d,z=A[1]+e.dz*u+e.dx*d;n++;h=!!solidAt(x,groundY(x,z)+1.1,z);if(cls(x,z)===2)c2++;}if(!h&&c2<=n*.2)break;e.w-=.5;e.c-=s*.25;}
 GR.out=n.n.map(()=>[]);GR.e.forEach((e,i)=>{GR.out[e.a].push([i,1]);if(!e.ow)GR.out[e.b].push([i,-1]);});
 // 通れる道だけを残す: 車体より狭い道、先が行き止まりの道には入らない
 for(const big of[0,1]){const g=GR.e.map(e=>[0,0].map((_,k)=>(k&&e.ow)||e.w<(big?6.6:3.3)||(big&&e.rk<3)?0:1));for(let ch=1;ch;){ch=0;GR.e.forEach((e,i)=>{for(const k of[0,1]){if(!g[i][k])continue;const d=k?-1:1,nd=GR.n[d>0?e.b:e.a];if(Math.max(Math.abs(nd[0]),Math.abs(nd[1]))>585)continue;let ok=false;for(const[j,h]of GR.out[d>0?e.b:e.a])if(j!==i&&g[j][h>0?0:1]&&dirDot(e,d,GR.e[j],h)>=-.6){ok=true;break;}if(!ok){g[i][k]=0;ch=1;}}});}GR.e.forEach((e,i)=>(e.g=e.g||[])[big]=g[i]);}
 let bd=1e9;for(const e of GR.e){const d=Math.hypot(e.mx,e.mz)-e.rk*6;if(e.rk>=3&&d<bd){bd=d;th0=Math.atan2(e.dx,e.dz);}}
 GR.sg=new Map();for(const s of props.sig){const k=Math.floor(s.x/16)*4096+Math.floor(s.z/16);GR.sg.set(k,1);}
 const r=rng(77);const N=cars.n,cnt=[46,36,22,14,22,10];KD.forEach((K,i)=>{const I=new Inst('car'+i,carGeo(K),carMat(K,i),{one:true,compact:true,nogrid:'pool',mass:i===3?1.8:1,snd:'car',pool:90,bounce:.24,fric:2.4,cast:true});for(let j=0;j<cnt[i];j++){let c=PAINT[Math.floor(r()*PAINT.length)];if(i===0)c=r()<.68?[.008+.002*r(),.013,.045+.006*r()]:[.012,.012,.014];if(i===2||i===5)c=[.74+.02*r(),.70+.06*r(),.74];if(i===3)c=r()<.62?[.56,.57,.58]:[.76,.70,.5];if(i===4)c=r()<.62?[.014,.014,.017]:[.74,.75,.76];I.add(mat4(0,-400,0),[...c,1]);}I.build(scene);I.K=K;cars.I.push(I);for(let j=0;j<cnt[i];j++)cars.list.push({k:i,j,I,x:0,y:-400,z:0,h:0,v:0,on:false,q:new Q(),m:new THREE.Matrix4(),L:K.L,br:0});});
 // 路面を照らす光
 const g=new THREE.InstancedBufferGeometry();const pl=new THREE.PlaneGeometry(1,1,1,6);pl.rotateX(-Math.PI/2);g.setAttribute('position',pl.attributes.position);g.setAttribute('uv',pl.attributes.uv);g.setIndex(pl.index);g.setAttribute('iM',new THREE.InstancedBufferAttribute(new Float32Array(N*4),4).setUsage(THREE.DynamicDrawUsage));g.setAttribute('iB',new THREE.InstancedBufferAttribute(new Float32Array(N*4),4).setUsage(THREE.DynamicDrawUsage));g.instanceCount=0;const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,uniforms:{uNight:G.uNight},vertexShader:'attribute vec4 iM,iB;varying vec2 u;varying float vB;void main(){vB=iB.y;float hl=iB.x;vec3 p=position;float z=-p.z*(hl*2.+15.)+4.5;u=vec2(p.x*7.,z);u.y=z;vec2 q=vec2(p.x*7.,z);float c=cos(iM.w),s=sin(iM.w);vec3 w=vec3(iM.x+q.x*c+q.y*s,iM.y+.07+iB.z*q.y,iM.z-q.x*s+q.y*c);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);vB=iB.y;u.x=q.x;hh=hl;}'.replace('varying float vB;','varying float vB,hh;'),fragmentShader:'varying vec2 u;varying float vB,hh;uniform float uNight;void main(){float z=u.y-hh;float a=0.;vec3 c=vec3(0.);if(z>0.){float w=.8+z*.22;float k=0.;for(int i=0;i<2;i++){float x=u.x+(i==0?-.62:.62);k+=exp(-x*x/(w*w)*1.6);}c=vec3(1.,.95,.86)*k*smoothstep(0.,1.2,z)*exp(-z*.27)*.85;}else{z=-u.y-hh;if(z>0.)c=vec3(1.,.04,.02)*exp(-u.x*u.x*.8)*exp(-z*.8)*(.35+vB*1.2);}gl_FragColor=vec4(c*smoothstep(.25,.9,uNight)*.8,1.);}'});glow=new THREE.Mesh(g,m);glow.frustumCulled=false;glow.renderOrder=20;scene.add(glow);
 for(const c of cars.list)spawn(c,{x:0,z:0},true);}
const dirDot=(e,d,f,h)=>f.dx*h*e.dx*d+f.dz*h*e.dz*d;
const can=(c,e,d)=>e.g[c.k===3?1:0][d>0?0:1]===1;
const right=(e,d)=>[-e.dz*d,e.dx*d];
function lane(e,d,k,W){const m=Math.max(0,e.w/2-W-.22);let f;if(e.ow){const n=Math.max(1,Math.floor(e.w/3.1));f=-e.w/2+(k%n+.5)*(e.w/n);}else{const n=Math.max(1,Math.floor(e.w/2/3.1));f=-(k%n+.5)*Math.min(3.2,e.w/2/n);}return Math.max(-m,Math.min(m,f))+e.c*d;}
function pt(c,e,d,u,o){const a=GR.n[d>0?e.a:e.b];const[rx,rz]=right(e,d);const f=lane(e,d,c.lk,c.I.K.W);o.x=a[0]+e.dx*d*u+rx*f;o.z=a[1]+e.dz*d*u+rz*f;return o;}
const tp={x:0,z:0};
// 車体が壁に触れているか (高さ 1.1m の 7 点と、屋根の近くの 4 隅)
const B7=[[.46,1],[.46,-1],[-.46,1],[-.46,-1],[0,1],[0,-1],[.46,0]],HTOP=[1.75,1.35,1.9,2.9,1.7,2.6];
const body=(c,x,z,h)=>{const s=Math.sin(h),o=Math.cos(h),w=c.I.K.W*.92;for(let i=0;i<7;i++){const u=B7[i][0]*c.L,v=B7[i][1]*w,X=x+s*u+o*v,Z=z+o*u-s*v;if(solidAt(X,c.y+1.1,Z)||i<4&&solidAt(X,c.y+HTOP[c.k],Z))return true;}return false;};
const NUD=[.1,-.1,.22,-.22,.4,-.4,.65,-.65],NUH=[.05,-.05,.12,-.12,.22,-.22];
function spawn(c,f,any){for(let t=0;t<40;t++){const i=Math.floor(Math.random()*GR.e.length),e=GR.e[i];const D=Math.hypot(e.mx-f.x,e.mz-f.z);if(D>330||(!any&&D<150)||e.L<5)continue;if(Math.random()>[0,.12,.5,1,.8,.5][e.rk]||(e.w<4.4&&Math.random()<.7))continue;const d=e.ow?1:Math.random()<.5?1:-1;if(!can(c,e,d))continue;c.lk=Math.floor(Math.random()*3);const u=Math.random()*e.L;pt(c,e,d,u,tp);if(cls(tp.x,tp.z)===0||cls(tp.x,tp.z)===2)continue;let ok=true;for(const o of cars.list)if(o!==c&&o.on&&Math.hypot(o.x-tp.x,o.z-tp.z)<(o.L+c.L)*.5+2.5){ok=false;break;}if(!ok)continue;c.on=true;c.e=i;c.d=d;c.x=tp.x;c.z=tp.z;c.y=groundY(tp.x,tp.z);c.h=Math.atan2(e.dx*d,e.dz*d);c.v=6;c.wl=0;if(body(c,c.x,c.z,c.h)){c.on=false;continue;}c.ne=null;c.stuck=0;c.sl=0;c.pn=0;return true;}c.on=false;c.y=-400;return false;}
function pick(c){const e=GR.e[c.e],nd=c.d>0?e.b:e.a;const o=GR.out[nd];let best=null,bs=-9;for(const[i,d]of o){if(i===c.e)continue;const f=GR.e[i];if(!can(c,f,d))continue;const s=dirDot(e,c.d,f,d);if(s<-.6)continue;const q=s+Math.random()*1.1+f.rk*.12;if(q>bs){bs=q;best=[i,d];}}return best;}
const grp=h=>Math.abs(Math.sin(h-th0))>.707?1:0;export const green=g=>g===0?sig.ph===0:sig.ph===1;
const cell=new Map(),up=new V(0,1,0),fv=new V(),rv=new V(),nv=new V();const LX=new THREE.Matrix4();
export function setTint(c,a){c.I.tint(c.j,a);}
const cd=new V();export function drawCars(cam){cam.getWorldDirection(cd);const h=Math.tan(cam.fov*Math.PI/360),ct=Math.cos(Math.min(1.5,Math.atan(h*Math.hypot(1,cam.aspect))+.12));for(const I of cars.I)I.compact(cam.position,cd,ct);}
export function stepCars(dt,f,hp,hv){cell.clear();for(const c of cars.list){if(!c.on)continue;const k=Math.floor(c.x/12)*4096+Math.floor(c.z/12);let a=cell.get(k);if(!a)cell.set(k,a=[]);a.push(c);}
 let gi=0;const gA=glow.geometry.attributes.iM.array,gB=glow.geometry.attributes.iB.array;
 for(const c of cars.list){if(!c.on){if(Math.random()<.02&&c.I.alive[c.j])spawn(c,f,false);continue;}
  const D=Math.hypot(c.x-f.x,c.z-f.z);if(D>400){spawn(c,f,false);continue;}
  const e=GR.e[c.e];const a=GR.n[c.d>0?e.a:e.b];const u=(c.x-a[0])*e.dx*c.d+(c.z-a[1])*e.dz*c.d;if(!c.ne)c.ne=pick(c);const nr=e.w<7||c.ne&&GR.e[c.ne[0]].w<7;const la=nr?1.9+c.v*.3+c.L*.12:3.5+c.v*.45+c.L*.25;if(u+la<e.L||!c.ne)pt(c,e,c.d,u+la,tp);else pt(c,GR.e[c.ne[0]],c.ne[1],Math.min(u+la-e.L,GR.e[c.ne[0]].L),tp);
  if(u>e.L-.4){if(!c.ne){spawn(c,f,false);continue;}c.e=c.ne[0];c.d=c.ne[1];c.ne=null;}
  let th=Math.atan2(tp.x-c.x,tp.z-c.z)-c.h;th=Math.atan2(Math.sin(th),Math.cos(th));const mr=(c.v*.16+.25)*dt*(c.k===3?.7:1.1);if(Math.abs(th)>.1&&nr){const g=Math.sign(th),q=c.I.K.W+.2,X=Math.sin(c.h),Z=Math.cos(c.h);for(const l of[.42,.1,-.22]){const ax=c.x+X*c.L*l+Z*g*q,az=c.z+Z*c.L*l-X*g*q;if(solidAt(ax,c.y+1.1,az)){th=l>.3?-g*.12:0;break;}}}
  const sx=Math.sin(c.h),sz=Math.cos(c.h);let tv=[6,7,10,13,14,13][e.rk]*(1-Math.min(.72,Math.abs(th)*1.3));if(c.pn>0){c.pn-=dt;tv*=1.7;}
  // 前の車
  const gx=Math.floor(c.x/12),gz=Math.floor(c.z/12);for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const l=cell.get((gx+i)*4096+gz+j);if(l)for(const o of l){if(o===c)continue;const dx=o.x-c.x,dz=o.z-c.z;const fw=dx*sx+dz*sz;if(fw<=0||fw>26)continue;const lt=Math.abs(-dx*sz+dz*sx);if(lt>1.7+Math.max(0,fw-9)*.02)continue;const gap=fw-(c.L+o.L)*.5;const same=Math.cos(o.h-c.h);if(same<-.3&&lt>1.1)continue;tv=Math.min(tv,Math.max(0,(gap-1.8)*.9+(same>.3?o.v*.7:0)));}}
  // 信号
  if(cls(c.x+sx*c.L*.45,c.z+sz*c.L*.45)!==3){for(const q of[1.2,4,8,13]){const X=c.x+sx*(c.L*.5+q),Z=c.z+sz*(c.L*.5+q);if(cls(X,Z)===3){let s=false;for(let i=-1;i<=1&&!s;i++)for(let j=-1;j<=1;j++)if(GR.sg.has((Math.floor(X/16)+i)*4096+Math.floor(Z/16)+j)){s=true;break;}if(s&&!green(grp(c.h))&&c.pn<=0)tv=Math.min(tv,Math.max(0,(q-1.5)*.9));break;}}}
  // 主人公
  if(hp){const dx=hp.x-c.x,dz=hp.z-c.z,fw=dx*sx+dz*sz,lt=Math.abs(-dx*sz+dz*sx);if(fw>0&&fw<16&&lt<1.9&&Math.abs(hp.y-c.y)<2.5)tv=Math.min(tv,Math.max(0,(fw-c.L*.5-2)*.8));}
  if(c.sl>0){c.sl-=dt;tv=0;}
  const ov=c.v;c.v+=clamp(tv-c.v,-13*dt,3.6*dt);c.br=damp(c.br,c.v<ov-.02||c.v<.4?1:0,10,dt);setTint(c,c.br>.4?2:1);if(c.v<.3){c.stuck+=dt;if(c.stuck>50&&D>70){spawn(c,f,false);continue;}}else c.stuck=0;
  {const ox=c.x,oz=c.z,oh=c.h;let h=oh+clamp(th,-mr,mr),x=ox+Math.sin(h)*c.v*dt,z=oz+Math.cos(h)*c.v*dt;
   // 壁に触れるなら、少し横へ寄せる・向きを直す。どれもだめなら止まる
   if(body(c,x,z,h)){let ok=false;const X=Math.cos(h),Z=-Math.sin(h);for(const q of NUD)if(!body(c,x+X*q,z+Z*q,h)){const m=clamp(q,-1.6*dt-.02,1.6*dt+.02);if(Math.abs(q)<.3||!body(c,x+X*m,z+Z*m,h)){x+=X*q;z+=Z*q;ok=true;break;}}if(!ok)for(const q of NUH)if(!body(c,x,z,oh+q)){h=oh+q;ok=true;break;}if(!ok){x=ox;z=oz;h=oh;c.v*=.5;c.wl=(c.wl||0)+dt;if(c.wl>2.5&&D>45||c.wl>12){spawn(c,f,false);continue;}}}else c.wl=Math.max(0,(c.wl||0)-dt*.5);
   c.h=h;c.x=x;c.z=z;}const hw=c.L*.32;const yf=groundY(c.x+sx*hw,c.z+sz*hw),yb=groundY(c.x-sx*hw,c.z-sz*hw);const yy=(yf+yb)/2;c.y=c.y<-100?yy:damp(c.y,yy,16,dt);c.sp=damp(c.sp||0,(yf-yb)/(2*hw),10,dt);
  fv.set(Math.sin(c.h),c.sp,Math.cos(c.h)).normalize();rv.crossVectors(up,fv).normalize();nv.crossVectors(fv,rv);c.m.makeBasis(rv,nv,fv);c.m.setPosition(c.x,c.y,c.z);c.I.setM(c.j,c.m);
  // ぶつかる
  if(hp&&hv){const dx=hp.x-c.x,dz=hp.z-c.z;const fw=dx*sx+dz*sz,lt=-dx*sz+dz*sx;const hw2=c.I.K.W+.45,hl2=c.L*.5+.45;const top=c.y+(c.I.K.top||at(c.I.K.ro,0))+.1;if(Math.abs(fw)<hl2+.2&&Math.abs(lt)<hw2+.2&&hp.y<top&&hp.y>c.y-1.5){const sp=hv.length();if(sp>13){launchCar(c,new V(hv.x*.75+(Math.random()-.5)*6,6+sp*.16+Math.abs(hv.y)*.2,hv.z*.75+(Math.random()-.5)*6));if(cars.onHit)cars.onHit(c,sp);}else if(hp.y<top-.5){const px=hw2-Math.abs(lt),pz=hl2-Math.abs(fw);if(px<pz&&px>0){const s=Math.sign(lt)||1;hp.x+=-sz*s*px;hp.z+=sx*s*px;}else if(pz>0){const s=Math.sign(fw)||1;hp.x+=sx*s*pz;hp.z+=sz*s*pz;}}}}
  if(D<230&&gi<cars.n){const k=gi++*4;gA[k]=c.x;gA[k+1]=c.y;gA[k+2]=c.z;gA[k+3]=c.h;gB[k]=c.L*.5;gB[k+1]=c.br;gB[k+2]=c.sp;}}
 glow.geometry.instanceCount=gi;for(const n of['iM','iB']){const A=glow.geometry.attributes[n];A.clearUpdateRanges();A.addUpdateRange(0,gi*4);A.needsUpdate=true;}
 // 信号の灯り
 if(sig.ph!==cars.ph||(sig.ph===2&&sig.t>36)){cars.ph=sig.ph;const A=props.sigL.tiles[0].m.geometry.attributes.iS;for(const s of props.sig){const g=grp(s.a);const c=green(g)?0:(g===0&&sig.ph===3)||(g===1&&sig.ph===4)?1:2;const w=sig.ph===2&&(sig.t<36||Math.floor(sig.t*2.5)%2===0)?1:0;A.array[props.sigL.lj[s.j]]=c*4+w;}A.needsUpdate=true;}}
export function launchCar(c,v,w){if(!c.on)return null;c.on=false;const wv=w||new V((Math.random()-.5),(Math.random()-.5)*.6,(Math.random()-.5)).multiplyScalar(Math.min(9,v.length()*.28));const b=c.I.launch(c.j,v,wv);if(b){b.car=c;b.hp=1;cars.hits++;}return b;}
export function hitCars(x,y,z,r,f,upv=.5){let n=0;for(const c of cars.list){if(!c.on)continue;const dx=c.x-x,dy=c.y+.8-y,dz=c.z-z;const d=Math.hypot(dx,dy,dz);if(d>r+1.5){if(d<r*4+20){c.pn=6;c.sl=0;}continue;}const k=1-d/(r+3),m=f*(.35+.65*k)*(.8+.4*Math.random())/(c.k===3?1.9:1);const L=Math.max(d,1);launchCar(c,new V(dx/L*m,(upv+.2)*m,dz/L*m));n++;}return n;}
// 吹き飛んだ車を黒こげにして爆発させる
export function burnCar(b){if(b.burnt)return false;b.burnt=true;b.s.tint(b.i,-1);return true;}
export function resetCars(f){for(const c of cars.list){c.on=false;c.br=0;spawn(c,f,true);}cars.hits=0;cars.ph=-1;}
