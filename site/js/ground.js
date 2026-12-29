// 地面: 地形・車道・歩道・白線・点字ブロック・水たまり
import * as THREE from 'three';import {W,heightAt} from './world.js';import {tex,texArray} from './util.js';import {std,G} from './shade.js';
export const ground={scar:null};
const SCN=1024; // 傷(焦げ・ひび)の地図
export async function buildGround(scene){
 const gn=['asphalt_02','large_grey_tiles','concrete_pavement','forrest_ground_01','rubble'];
 const [cl,ga,gb]=await Promise.all([tex('data/class.png',{rep:false,mip:true,aniso:4}),texArray(gn.map(n=>`tex/${n}_d.webp`),1024,true),texArray(gn.map(n=>`tex/${n}_n.webp`),1024,false)]);
 const c=document.createElement('canvas');c.width=c.height=SCN;ground.sg=c.getContext('2d');ground.sg.fillStyle='#000';ground.sg.fillRect(0,0,SCN,SCN);ground.scar=new THREE.CanvasTexture(c);ground.scar.flipY=false;ground.scar.colorSpace=THREE.NoColorSpace;ground.scar.generateMipmaps=false;ground.scar.minFilter=THREE.LinearFilter;
 const U={uCl:{value:cl},uGA:{value:ga},uGN:{value:gb},uScar:{value:ground.scar}};
 const F=`uniform vec4 uPa[8],uPb[8];uniform int uPn;uniform sampler2D uHole;uniform sampler2D uCl,uScar;uniform sampler2DArray uGA,uGN;varying float vK;
vec3 cls3(vec2 p){return (texture2D(uCl,p/1280.+.5).rgb*255.-128.)/28.;}
float puddle(vec2 p){float a=fbm(p*.085+3.)*.72+fbm(p*.45)*.28;return smoothstep(.545,.6,a);}`;
 const BODY=`
for(int i=0;i<uPn;i++){vec2 e=vWP.xz-uPa[i].xz;float d=-dot(e,uPb[i].xy),u=dot(e,vec2(uPb[i].y,-uPb[i].x));if(d>.0&&d<uPb[i].z&&u>0.&&u<uPa[i].w&&vWP.y<uPa[i].y)discard;}
{vec2 hq=(vWP.xz-vec2(-186.,-206.))/vec2(420.,336.);if(hq.x>0.&&hq.x<1.&&hq.y>0.&&hq.y<1.&&textureLod(uHole,hq,0.).r>.5)discard;}
vec2 p=vWP.xz;vec2 ap=abs(p);vec3 cs=max(ap.x,ap.y)<638.?cls3(p):vec3(4.);float aa=max(length(fwidth(p)),.01);
vec3 alb;float rgh;vec3 nT;float sR=cs.r,sW=cs.g,sP=cs.b;
vec4 sc=max(ap.x,ap.y)<640.?texture2D(uScar,p/1280.+.5):vec4(0.);
float big=fbm(p*.045),mid=fbm(p*.6);
#ifdef SLAB
 // 歩道の平板と点字ブロック・縁石
 vec2 uv=p*.42;vec3 a=texture(uGA,vec3(uv,1.)).rgb;vec4 n=texture(uGN,vec3(uv,1.));
 vec3 tint=mix(vec3(.62,.6,.57),vec3(.5,.49,.5),step(.5,h21(floor(p/90.)+5.)));alb=a*tint*1.25*(.72+.5*big)*(.85+.3*mid);rgh=.35+.5*n.b;nT=vec3(n.xy*2.-1.,1.);
 float kerb=smoothstep(aa,-aa,sR-.17);alb=mix(alb,vec3(.42,.415,.4)*(.75+.4*mid),kerb);nT.xy*=1.-kerb;rgh=mix(rgh,.8,kerb);
 float tac=smoothstep(aa,-aa,abs(sR-1.62)-.16)*step(.5,1.-vK);vec2 tb=fract(p/.3/ .2)-.5;float dotk=smoothstep(.3,.18,length(tb));vec3 ty=vec3(.74,.5,.06)*(.65+.45*mid);alb=mix(alb,ty*(.85+.3*dotk),tac);rgh=mix(rgh,.55,tac);nT=mix(nT,vec3(-tb*2.2*dotk*smoothstep(.03,.01,aa),1.),tac);
 float gum=smoothstep(.56,.6,vn(p*7.3))*smoothstep(.6,.8,vn(p*.4));alb*=1.-.35*gum*smoothstep(.06,.02,aa);
 if(vK>.5){alb=mix(vec3(.05,.09,.03),vec3(.13,.2,.06),mid);rgh=.9;}
#else
 vec2 uv=p*.21;vec3 a=texture(uGA,vec3(uv,0.)).rgb;vec4 n=texture(uGN,vec3(uv,0.));
 vec3 a2=texture(uGA,vec3(p*.047+.3,0.)).rgb;
 // 舗装の継ぎはぎ
 vec2 pc=floor((p+vec2(vn(p*.03)*18.,0.))/vec2(23.,31.));float patchv=h21(pc);
 alb=a*(.55+.35*patchv)*(.7+.6*a2.r/.35*.5)*(.78+.45*big);rgh=mix(.55,.95,n.b);nT=vec3(n.xy*2.-1.,1.);
 float tire=smoothstep(.75,.2,abs(abs(fract(sR/3.25)-.5)-.22)*6.)*step(sR,-.8);alb*=1.-.16*tire;rgh-=.1*tire;
 // 補修の筋・ひび
 float ck=abs(vn(p*.55+vn(p*2.)*1.2)-.5);alb*=1.-.4*smoothstep(.012,.0,ck)*step(.45,big)*smoothstep(.08,.02,aa);
 // マンホール
 vec2 mc=floor(p/17.),mp=(fract(p/17.)-.5)*17.-(h22(mc)-.5)*9.;float mr=length(mp);float mh=smoothstep(.32+aa,.32,mr)*step(.55,h21(mc+7.))*step(sR,-1.);if(mh>0.){float gd=step(.5,fract(mp.x*9.))*.5+step(.5,fract(mp.y*9.))*.5;alb=mix(alb,vec3(.11,.105,.1)*(.7+.5*gd),mh);rgh=mix(rgh,.42,mh);nT=mix(nT,vec3((gd-.5)*.4,0.,1.),mh);}
 // 敷地
 float lot=smoothstep(-aa,aa,sR);if(lot>0.){vec2 lu=p*.27;vec3 l=texture(uGA,vec3(lu,2.)).rgb;vec4 ln=texture(uGN,vec3(lu,2.));vec3 lc=l*(.5+.55*big)*mix(vec3(.75),vec3(.62,.56,.5),step(.6,h21(floor(p/37.))));if(p.x>1.&&p.x<92.&&p.y>8.&&p.y<74.){vec2 bu=p*mat2(.985,.174,-.174,.985);vec2 g=bu/vec2(.6,.3);g.x+=.5*step(.5,fract(g.y*.5));vec2 gc=floor(g),gf=abs(fract(g)-.5);float jt=smoothstep(.5-aa*1.2,.5,max(gf.x+.012,gf.y+.024));lc=mix(vec3(.205,.098,.075),vec3(.27,.145,.11),h21(gc))*(.7+.5*big)*(.85+.3*mid)*(1.-.45*jt*smoothstep(.12,.03,aa));}alb=mix(alb,lc,lot);rgh=mix(rgh,.5+.45*ln.b,lot);nT=mix(nT,vec3(ln.xy*2.-1.,1.),lot);}
 float pk=smoothstep(.3,-.3,sP+mid*.8-.4)*lot;if(pk>0.){vec3 g=texture(uGA,vec3(p*.3,3.)).rgb;vec4 gn=texture(uGN,vec3(p*.3,3.));alb=mix(alb,g*mix(vec3(.55,.75,.35),vec3(1.),mid),pk);rgh=mix(rgh,.92,pk);nT=mix(nT,vec3(gn.xy*2.-1.,1.),pk);}
 float gut=smoothstep(.45,.0,-sR)*step(sR,0.);alb*=1.-.35*gut;
#endif
 // 濡れ
 float far=smoothstep(.6,.05,aa);nT.xy*=far;
 #ifdef SLAB
 float pud=puddle(p+40.)*.55;
 #else
 float pud=max(puddle(p),smoothstep(.55,.05,-sR)*step(sR,0.)*smoothstep(.35,.6,fbm(p*.2+9.)));pud*=1.-smoothstep(.2,1.,sP<0.?1.:0.);
 #endif
 pud*=uWet*(1.-sc.r);float wet=uWet;
 alb*=mix(1.,.5,wet*.85);rgh=mix(rgh,rgh*.42+.07,wet);rgh=mix(rgh,.035,pud);alb*=mix(1.,.55,pud);
 vec2 rp=vec2(0.);if(pud>.1&&uWet>.5&&aa<.05){float t=uTime*1.4;for(int k=0;k<2;k++){vec2 q=p*(1.6+float(k))+float(k)*7.;vec2 c0=floor(q);vec2 o=h22(c0)*.6+.2;float ph=fract(t*.6+h21(c0+3.));float r=length(fract(q)-o);rp+=normalize(fract(q)-o+1e-4)*sin((r-ph*.5)*50.)*smoothstep(.06,.0,abs(r-ph*.5))*(1.-ph)*.16;}rp*=step(.62,h21(floor(p*.7)));}
 nT.xy=mix(nT.xy*mix(1.,.55,wet),rp,pud);
 // 焦げとひび割れ
 if(sc.r>.004){float d=sc.r;vec3 rb=texture(uGA,vec3(p*.35,4.)).rgb;vec4 rn=texture(uGN,vec3(p*.35,4.));float k=smoothstep(.35,.75,d+mid*.35);float cr=abs(vn(p*1.3+vn(p*3.)*.8)-.5);alb=mix(alb,alb*.25,smoothstep(.0,.4,d));alb*=1.-.8*smoothstep(.05,.0,cr)*smoothstep(.02,.25,d);alb=mix(alb,rb*.42,k);nT=mix(nT,vec3(rn.xy*2.-1.,1.),k);rgh=mix(rgh,.95,smoothstep(.1,.5,d));}
diffuseColor.rgb=alb;vec3 gN=normalize(vNWg);vec3 gT=normalize(vec3(gN.y,-gN.x,0.)),gB=cross(gT,gN);vec3 Nw=normalize(gT*nT.x+gB*nT.y+gN*nT.z);
float cgAO=1.;
#ifdef SLAB
 if(gN.y<.5){diffuseColor.rgb=vec3(.4,.39,.37)*(.7+.4*mid)*mix(1.,.6,wet);Nw=gN;rgh=.7;}
#endif
`;
 const hooks=(k,D)=>({key:'ground'+k,defines:{SSR:1,...D},uniforms:U,vPars:'varying vec3 vNWg;varying float vK;\n#ifdef SLAB\nattribute float aK;\n#endif',vert:'\n#ifdef SLAB\nvK=aK;\n#else\nvK=0.;\n#endif\n',vPost:'vNWg=normalize(objectNormal);',fPars:F+'varying vec3 vNWg;',map:BODY+'\n#ifndef SLAB\n{float pk=smoothstep(-650.,-672.,vWP.z)*step(-600.-max(0.,(vWP.z+790.)*3.),vWP.x)*step(vWP.x,100.)*(1.-step(-795.,vWP.z)*step(vWP.x,-245.));float gn=vn(vWP.xz*.05)*.6+vn(vWP.xz*.6)*.4;diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.075,.085,.035),vec3(.15,.125,.07),gn),pk);}\n#endif\n',rough:'roughnessFactor=rgh;',normal:'normal=normalize((viewMatrix*vec4(Nw,0.)).xyz);'});
 ground.U=U;const mT=std({metalness:0},hooks('t',{}));
 // 地形
 const {N,SP,H,dem}=W;const T=8,n=(N-1)/T;for(let tj=0;tj<T;tj++)for(let ti=0;ti<T;ti++){const m=n+1,pos=new Float32Array(m*m*3),nor=new Float32Array(m*m*3),idx=new Uint32Array(n*n*6);for(let j=0;j<m;j++)for(let i=0;i<m;i++){const gi=ti*n+i,gj=tj*n+j,k=(j*m+i)*3;const y=dem[gj*N+gi];pos[k]=gi*SP-H;pos[k+1]=y;pos[k+2]=gj*SP-H;const xl=dem[gj*N+Math.max(0,gi-1)],xr=dem[gj*N+Math.min(N-1,gi+1)],zl=dem[Math.max(0,gj-1)*N+gi],zr=dem[Math.min(N-1,gj+1)*N+gi];const nx=(xl-xr)/(2*SP),nz=(zl-zr)/(2*SP),l=Math.hypot(nx,1,nz);nor[k]=nx/l;nor[k+1]=1/l;nor[k+2]=nz/l;}
  let q=0;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*m+i,b=a+1,c=a+m,d=c+1;idx[q++]=a;idx[q++]=c;idx[q++]=b;idx[q++]=b;idx[q++]=c;idx[q++]=d;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setIndex(new THREE.BufferAttribute(idx,1));const me=new THREE.Mesh(g,mT);me.receiveShadow=true;scene.add(me);}
 // 遠くの平地
 {const R=9000,g=new THREE.BufferGeometry();const v=[],ix=[];const h=H-2;const ring=[[-R,-R],[R,-R],[R,R],[-R,R]],inn=[[-h,-h],[h,-h],[h,h],[-h,h]];for(const q of inn)v.push(q[0],20,q[1]);for(const q of ring)v.push(q[0],20,q[1]);for(let i=0;i<4;i++){const j=(i+1)%4;ix.push(i,4+j,4+i,i,j,4+j);}g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(v.map((_,i)=>i%3===1?1:0),3));g.setIndex(ix.map((_,i)=>ix[i-i%3+[0,2,1][i%3]]));const me=new THREE.Mesh(g,std({color:0x2a2c2e,roughness:.9,side:THREE.DoubleSide},{key:'farground'}));me.receiveShadow=false;scene.add(me);}
 // 歩道
 const mS=std({metalness:0},hooks('s',{SLAB:1}));{const {sv,si,side}=W.raw;const nv=sv.length/4,ns=side.length/4;const pos=new Float32Array((nv+ns*4)*3),nor=new Float32Array((nv+ns*4)*3),ak=new Float32Array(nv+ns*4),idx=new Uint32Array(si.length+ns*12);for(let i=0;i<nv;i++){pos[i*3]=sv[i*4]/40;pos[i*3+1]=sv[i*4+1]/200;pos[i*3+2]=sv[i*4+2]/40;nor[i*3+1]=1;ak[i]=sv[i*4+3];}
  for(let i=0;i<si.length;i+=3){const a=si[i],b=si[i+1],c=si[i+2];const cr=(pos[b*3]-pos[a*3])*(pos[c*3+2]-pos[a*3+2])-(pos[b*3+2]-pos[a*3+2])*(pos[c*3]-pos[a*3]);if(cr<0){idx[i]=a;idx[i+1]=b;idx[i+2]=c;}else{idx[i]=a;idx[i+1]=c;idx[i+2]=b;}}
  let v=nv,q=si.length;for(let i=0;i<ns;i++){const x0=side[i*4]/40,z0=side[i*4+1]/40,x1=side[i*4+2]/40,z1=side[i*4+3]/40;const L=Math.hypot(x1-x0,z1-z0)||1;const nx=(z1-z0)/L,nz=-(x1-x0)/L;const y0=heightAt(x0,z0),y1=heightAt(x1,z1);const set=(o,x,y,z)=>{pos[(v+o)*3]=x;pos[(v+o)*3+1]=y;pos[(v+o)*3+2]=z;nor[(v+o)*3]=nx;nor[(v+o)*3+2]=nz;};set(0,x0,y0-.2,z0);set(1,x1,y1-.2,z1);set(2,x1,y1+.145,z1);set(3,x0,y0+.145,z0);for(const k of[0,1,2,0,2,3,0,2,1,0,3,2])idx[q++]=v+k;v+=4;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('aK',new THREE.BufferAttribute(ak,1));g.setIndex(new THREE.BufferAttribute(idx,1));const me=new THREE.Mesh(g,mS);me.receiveShadow=true;scene.add(me);}
 // 白線
 {const m=W.raw.marks,n=m.length/6;const pos=[],col=[],idx=[];let v=0;for(let i=0;i<n;i++){const x0=m[i*6]/40,z0=m[i*6+1]/40,x1=m[i*6+2]/40,z1=m[i*6+3]/40,w=m[i*6+4]/200,c=m[i*6+5];const L=Math.hypot(x1-x0,z1-z0);if(L<.05)continue;const nx=-(z1-z0)/L*w,nz=(x1-x0)/L*w;const k=Math.max(1,Math.ceil(L/1.6));for(let j=0;j<=k;j++){const x=x0+(x1-x0)*j/k,z=z0+(z1-z0)*j/k;for(const s of[-1,1]){pos.push(x+nx*s,heightAt(x+nx*s,z+nz*s)+.016,z+nz*s);col.push(c);}if(j){const a=v+(j-1)*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}}v+=(k+1)*2;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((_,i)=>i%3===1?1:0),3));g.setAttribute('aC',new THREE.Float32BufferAttribute(col,1));g.setIndex(idx);
  const mt=std({roughness:.6,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,side:THREE.DoubleSide,transparent:false},{key:'marks',defines:{SSR:1},uniforms:{uScar:U.uScar},vPars:'attribute float aC;varying float vC;',vert:'vC=aC;',fPars:'varying float vC;uniform sampler2D uScar;float puddle(vec2 p){float a=fbm(p*.085+3.)*.72+fbm(p*.45)*.28;return smoothstep(.545,.6,a);}',map:`vec2 p=vWP.xz;float wn=vn(p*9.)*.5+vn(p*31.)*.3+vn(p*1.3)*.35;if(wn>.86)discard;float sc=texture2D(uScar,p/1280.+.5).r;if(sc>.35+.2*wn)discard;diffuseColor.rgb=mix(vec3(.68,.68,.66),vec3(.7,.42,.04),vC)*(.62+.42*(1.-wn))*mix(1.,.72,uWet)*(1.-sc*2.*.9);float pud=puddle(p)*uWet;`,rough:'roughnessFactor=mix(mix(.6,.24,uWet),.04,pud);',normal:'normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);'});
  const me=new THREE.Mesh(g,mt);me.receiveShadow=true;me.renderOrder=1;scene.add(me);}
}
export function scar(x,z,r,k=1){if(W.low)return;const g=ground.sg,s=SCN/1280,X=(x+640)*s,Y=(z+640)*s,R=r*s*1.5;const gr=g.createRadialGradient(X,Y,0,X,Y,R);gr.addColorStop(0,`rgba(255,255,255,${.95*k})`);gr.addColorStop(.35,`rgba(255,255,255,${.6*k})`);gr.addColorStop(.7,`rgba(255,255,255,${.16*k})`);gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(X-R,Y-R,2*R,2*R);ground.sd=true;}
export function clearScars(){ground.sg.fillStyle='#000';ground.sg.fillRect(0,0,SCN,SCN);ground.scar.needsUpdate=true;}
