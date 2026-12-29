// 建物: 実測の外形を押し出し、外壁はシェーダーで窓・室内・汚れまで描く
import * as THREE from 'three';import {markPassage} from './passage.js';
import {W,cls,heightAt,inPart,near} from './world.js';import {Geo,h1,rng,area2,HR,texArray,clamp} from './util.js';import {std,G} from './shade.js';
export const ATTR={position:3,normal:3,uv:2,aF:4,aG:4};
export const city={mats:{},tiles:[]};
// 1 棟ごとの色と型 (国土交通省 PLATEAU の外壁写真から読み取った値)。1 行目 = 壁の色と窓の少なさ、2 行目 = 屋根の色と有無
// 目印の建物: [型, 窓の少なさ, 壁の色]
// 閉店した建物 (西武渋谷店 A 館・B 館、ハンズ渋谷店): 1 階はシャッター、窓の明かりなし
export const SHUT=new Set([338,374,222]);
const LMK={QFRONT:[0,0],'SHIBUYA 109':[2,.96,[214,216,218]],'MAGNET SHIBUYA':[0,0,[26,33,46]],'渋谷ヒカリエ':[0,0],'渋谷スクランブルスクエア':[0,0],'SHIBUYA STREAM':[0,0],'渋谷フクラス':[0,0],'渋谷PARCO':[4,.75,[176,172,166]],'SHIBUYA MARK CITY':[1,.1,[206,202,194]],'渋谷サクラステージ':[0,0],'CERULEAN TOWER':[2,0,[196,184,166]],'渋谷アクシュ':[0,0,[150,158,164]],'ホテルインディゴ東京渋谷':[3,0,[120,112,104]],'渋谷クロスタワー':[1,0,[86,76,68]],'Bunkamura':[2,.6,[182,160,140]],'道玄坂二丁目南地区 オフィス棟（建設中）':[0,0,[150,160,170]],'道玄坂二丁目南地区 ホテル棟（建設中）':[3,.1,[168,158,146]]},LMI={887:[1,0,[226,226,224]],256:[2,.1,[196,190,184]]},lmk=B=>LMI[B.id]||LMK[nameOf(B)];
// MAGNET は南の角だけ濃紺のガラスの塔で、公園通りに沿った低いほうは窓の少ない白い壁
const lmp=P=>P.b.id===210&&P.h<36?[2,.8,[216,217,218]]:P.b.id===887?[1,1,[196,197,194]]:lmk(P.b);
export const nameOf=B=>B.bn>=0?W.shops.n[B.bn]:'';
const PW=128;export function buildPal(){const n=W.parts.length,h=Math.ceil(n/PW)*2,d=new Uint8Array(PW*h*4);for(const P of W.parts){const lc=lmp(P)?.[2],q=(P.b.look&&{...P.b.look})||(lc?{w:lc,r:[150,150,148],q:[20,0,0,0,0]}:null),i=P.id,a=((i>>7)*2*PW+(i&127))*4,b=a+PW*4;if(!q||P.b.k)continue;if(lc)q.w=lc;const m=(q.w[0]+q.w[1]+q.w[2])/3;for(let c=0;c<3;c++){d[a+c]=clamp(m+(q.w[c]*[.965,1,1.05][c]-m)*1.25,0,255);d[b+c]=(q.r||q.w)[c]*[.965,1,1.05][c];}d[a+3]=blankOf(P)*255;d[b+3]=SHUT.has(P.b.id)?170:255;}
 const t=new THREE.DataTexture(d,PW,h,THREE.RGBAFormat);t.magFilter=t.minFilter=THREE.NearestFilter;t.needsUpdate=true;city.uPal={value:t};}
// 窓の少ない外壁 (百貨店・商業ビル) の割合
function blankOf(P){const q=P.b.look;const lm=lmp(P);if(lm)return lm[1];if(!q||P.style===3)return 0;const u=P.b.usage,com=u===402||u===404||u===403;const s=clamp((30-q.q[0])/14,0,1);return clamp(s*(com?.85:.35)+(com&&P.A>700&&P.h<60?.3:0),0,.9);}
const FP=`
varying vec2 vU;flat varying vec4 vF;flat varying vec4 vG;varying vec3 vNW;
uniform sampler2DArray uWA,uWN;uniform sampler2D uPal;
float cgAO=1.;
// 周期的な窓の、画素幅で平均した被覆率
float pulse(float x,float a,float b,float w){w=max(w,1e-4);float x0=x-w*.5,x1=x+w*.5;float f0=floor(x0)*(b-a)+clamp(fract(x0)-a,0.,b-a),f1=floor(x1)*(b-a)+clamp(fract(x1)-a,0.,b-a);return clamp((f1-f0)/w,0.,1.);}
vec3 tempC(float h){return h<.42?vec3(1.,.72,.42):h<.72?vec3(1.,.88,.72):h<.93?vec3(.82,.93,1.):vec3(.62,.8,1.);}
// 窓の奥の部屋。視線を箱に当てて壁・天井・床・家具を描く
// 店の中: 棚の商品・瓶・服・人
vec3 goods(vec2 q,float id,float fp,float sh,float wm){float row=floor(q.y/sh),fy=fract(q.y/sh)*sh,bay=floor(q.x/1.2),fx=fract(q.x/1.2)*1.2;vec3 fam=h32(vec2(bay*3.1+row*1.7,id));float w=wm*mix(.7,1.7,h21(vec2(bay,row+id)));float it=floor(fx/w),ix=fract(fx/w);vec3 rr=h32(vec2(it+bay*17.,row*7.+id));
 float hh=sh*(.5+.3*h21(vec2(bay*5.+row,id+2.))+.12*rr.x);vec3 col=mix(fam,rr,.3);col=mix(vec3(dot(col,vec3(.33))),col,.72)*(.3+.6*rr.z)*vec3(1.12,.98,.82);float itm=step(fy,hh)*step(.07,ix)*step(ix,.93);float v=fy/hh;col=mix(col,vec3(.8,.77,.7),step(.3,v)*step(v,.62)*step(.2,ix)*step(ix,.8)*.6*step(.4,rr.y));col*=.65+.5*sin(ix*3.14);
 vec3 c=mix(vec3(.06,.055,.05),col,itm)*(.55+.75*fy/sh);c=mix(c,vec3(.45,.43,.4),step(fy,.028));c=mix(c,vec3(.09,.085,.08),step(fx,.045));return mix(mix(fam,vec3(.4),.6)*.3,c,1.-smoothstep(.035,.13,fp));}
float shopT=-1.;
vec4 man(vec2 q,vec3 r){float y=q.y/(.93+.12*r.x),x=abs(q.x);float leg=step(y,.86)*step(.018,x)*step(x,.125);float tor=step(.8,y)*step(y,1.44)*step(x,.19+.05*smoothstep(.95,1.35,y)-.12*smoothstep(1.36,1.46,y));float hd=step(length(vec2(q.x,(y-1.59)*.85)),.095);vec3 top=mix(vec3(.12),h32(r.yz*31.),.45)*(.45+.6*r.y);vec3 c=mix(mix(vec3(.05,.055,.08),vec3(.2,.17,.13),r.z),top,tor);c=mix(c,y>1.6+.05*r.z?vec3(.03,.022,.018):vec3(.55,.36,.26),hd);return vec4(c*(.7+.5*smoothstep(.2,.0,x)),max(max(leg,tor),hd));}
vec3 shopIn(vec2 cell,vec3 p,vec3 sz,vec3 d,vec3 id,float t,vec3 h,vec3 tm,float seed,float fp,vec3 lc,vec3 r2){
 float T=shopT>=0.?shopT:floor(4.*h21(cell*3.3+seed*53.));float sid=seed*97.+cell.x*5.+cell.y*11.;vec3 a=h32(vec2(sid,3.));float dz=-h.z/sz.z;float fl=(.5+.5*smoothstep(0.,sz.y,h.y))*mix(1.,.62,dz);vec3 c;
 vec3 wall=T<.5?vec3(.6,.59,.56):T<1.5?mix(vec3(.2,.115,.06),vec3(.3,.2,.13),a.x):T<2.5?mix(vec3(.62,.58,.52),vec3(.36,.38,.36),step(.6,a.x)):T<3.5?mix(vec3(.07,.07,.1),vec3(.14,.08,.13),a.x):vec3(.66,.67,.68);
 if(t==tm.y){
  if(d.y>0.){vec2 g=h.xz;if(T<.5||T>3.5){float l=fract(g.y/1.7);c=mix(wall*.45,vec3(6.),step(.44,l)*step(l,.56));}
   else if(T<2.5){vec2 q=(fract(g/1.25)-.5)*1.25;float o=length(q);c=wall*.3+vec3(13.)*smoothstep(.085,.06,o)+.12*smoothstep(.5,.0,o);}
   else{float l=abs(fract((g.x+g.y)/1.6)-.5);c=vec3(.02)+mix(vec3(.2,.7,1.),vec3(1.,.25,.7),a.y)*4.*smoothstep(.04,.02,l);}}
  else{vec2 g=h.xz;float tl=step(.02,fract(g.x/.6))*step(.02,fract(g.y/.6));c=(T<1.5&&T>.5?vec3(.17,.1,.06)*(.7+.5*vn(vec2(g.x*1.2,g.y*9.))):mix(vec3(.34,.33,.31),vec3(.12,.12,.13),step(2.5,T)*step(T,3.5)))*mix(.7,1.,tl)*(.75+.35*vn(g*2.));}
 }else{bool bk=t==tm.z;vec2 q=bk?h.xy:vec2(h.z+40.,h.y);if(!bk){sid+=5.;fl*=.8;}c=wall*fl;
  if(T<.5){float k=step(q.y,2.16);c=mix(c,goods(q,sid,fp,.36,.11)*1.25,k);c=mix(c,h32(vec2(sid,7.))*.7,step(2.24,q.y)*step(q.y,2.62));}
  else if(T<1.5){c*=.75+.4*step(.03,fract(q.x/.16));float k=step(1.15,q.y)*step(q.y,2.05);vec3 b=goods(q-vec2(0.,1.15),sid,fp,.3,.075);b+=vec3(1.,.62,.28)*.5*smoothstep(.3,.0,fract((q.y-1.15)/.3)*.3)*(.4+.6*vn(q*vec2(14.,1.)));c=mix(c,b,k);}
  else if(T<2.5){float bay=floor(q.x/1.7),fx=fract(q.x/1.7)*1.7;float k=step(.12,fx)*step(fx,1.58);float w=.055;float it=floor(fx/w);vec3 rr=h32(vec2(it,bay+sid));float up=step(1.3,q.y);vec3 fam=h32(vec2(bay,sid+up));vec3 cl=mix(vec3(dot(fam,vec3(.33))),mix(fam,rr,.3),.45)*(.2+.75*rr.z);float lo=up>.5?1.36+.12*rr.y:.32+.22*rr.y;float hi=up>.5?2.02:1.12;float m=step(lo,q.y)*step(q.y,hi)*k;cl*=.55+.6*sin(fract(fx/w)*3.14);c=mix(c,mix(cl,fam*.35,smoothstep(.03,.09,fp)),m);c=mix(c,vec3(.7,.65,.55),k*(step(2.04,q.y)*step(q.y,2.065)+step(1.14,q.y)*step(q.y,1.165)));}
  else if(T>3.5){vec3 bc=mix(vec3(.12,.3,.62),vec3(.1,.45,.34),a.y);c=mix(c,bc*fl,step(2.1,q.y)*step(q.y,2.5));float fx=fract(q.x/2.2);float ps=step(.2,fx)*step(fx,.62)*step(1.05,q.y)*step(q.y,1.9);c=mix(c,mix(vec3(.85),h32(vec2(floor(q.x/2.2),sid)),.35*step(1.45,q.y))*fl,ps);}
  else{float bay=floor(q.x/.95),fx=(fract(q.x/.95)-.5)*.95;vec3 rr=h32(vec2(bay,sid));float sc=step(abs(fx),.36)*step(1.05,q.y)*step(q.y,1.75);float an=vn(vec2(fx*7.+uTime*.6*rr.x,q.y*8.-uTime*rr.y)+rr.xy*40.);vec3 sp=mix(mix(vec3(.1,.5,1.),vec3(1.,.25,.55),rr.x),vec3(1.,.8,.25),smoothstep(.45,.8,an)*rr.z);c=mix(c,vec3(.04)+rr*.05,step(abs(fx),.42)*step(q.y,1.95));c=mix(c,sp*(1.2+2.6*an*an),sc);c+=sp*1.8*step(abs(abs(fx)-.42),.014)*step(q.y,1.95);c=mix(c,sp*2.,step(abs(fx),.36)*step(1.8,q.y)*step(q.y,1.92));}
 }
 // 手前: 什器・カウンター・客
 for(int i=0;i<2;i++){float zz=i==0?.55:.26;float tz=(-sz.z*zz-p.z)*id.z;if(tz>=t||tz<=0.)continue;vec3 f=p+d*tz;float fi=float(i);
  if(T<.5){float k=floor(f.x/2.1+a.z+fi*.5),fx=fract(f.x/2.1+a.z+fi*.5)*2.1;if(fx<1.45&&f.y<1.32&&f.x>.1&&f.x<sz.x-.1)c=f.y>1.28?vec3(.5):goods(vec2(fx,f.y),sid+k*3.+fi*31.,fp,.33,.1);}
  else if(T<1.5){if(i==0){if(f.y<1.02)c=mix(vec3(.21,.12,.065)*(.6+.6*vn(vec2(f.x*1.5,f.y*14.))),vec3(.4,.27,.16),step(.97,f.y));}else{float fx=(fract(f.x/.75+.2)-.5)*.75;if(f.y<.72&&(abs(fx)<.02||(f.y>.66&&abs(fx)<.17)||f.y<.03&&abs(fx)<.15))c=vec3(.05,.04,.035);}
   if(i==0){vec2 q=vec2((fract(f.x/1.15+.3)-.5)*1.15,f.y-2.05);float w=.05+.11*smoothstep(.16,.0,q.y);if(q.y>0.&&q.y<.17&&abs(q.x)<w)c=mix(vec3(.05),vec3(9.,6.,3.),smoothstep(.06,.0,q.y));if(q.y>=.17&&abs(q.x)<.006)c=vec3(.03);c+=vec3(1.,.66,.36)*.5*exp(-dot(q,q)*9.);}}
  else if(T<2.5){if(i==0){float fx=fract(f.x/2.6+a.z)*2.6;if(fx<1.5&&f.y<.86){c=f.y>.8?vec3(.62,.5,.36):fx<.07||fx>1.43?vec3(.3,.23,.16):c*.6;}if(fx<1.4&&fx>.1&&f.y>=.86&&f.y<.86+.05*floor(1.+3.*h21(vec2(floor(fx/.32),sid))))c=mix(vec3(.35),h32(vec2(floor(fx/.32),sid+2.)),.4)*(.6+.5*step(.3,fract((f.y-.86)/.05)));}
   else{float k=floor(f.x/1.9+a.y);vec2 q=vec2((fract(f.x/1.9+a.y)-.5)*1.9,f.y-.12);if(h21(vec2(k,sid+4.))>.45){vec4 m=man(q,h32(vec2(k,sid+8.)));if(m.a>.5)c=q.y>1.46?vec3(.7,.68,.64):m.rgb*1.3;if(abs(q.x)<.22&&f.y<.12)c=vec3(.6);}}}
  else if(T>3.5){if(i==1){if(f.y<1.05)c=f.y>1.?vec3(.55,.42,.28):vec3(.72,.73,.74)*(.7+.3*step(.02,fract(f.x/1.4)));}else{float fx=(fract(f.x/.7)-.5)*.7;if(abs(fx)<.24&&f.y<.44&&f.y>.38||abs(fx)<.24&&f.y<.82&&f.y>.46&&h21(vec2(floor(f.x/.7),sid))>.5)c=vec3(.16,.24,.36);}}
  else if(i==1){float fx=(fract(f.x/1.9+a.y)-.5)*1.9;if(abs(fx)<.34&&f.y<1.5){float an=vn(f.xy*6.+uTime*.7);c=f.y<.75?vec3(.05,.05,.06):mix(vec3(.2,.6,1.),vec3(1.,.3,.7),a.z)*(.5+1.6*an);}}
  {float k=floor(f.x/1.5+a.x+fi*.4);vec3 rr=h32(vec2(k,sid+fi*13.+20.));if(rr.x>.58&&!(T>.5&&T<1.5&&i==0)){vec2 q=vec2((fract(f.x/1.5+a.x+fi*.4)-.5)*1.5+(rr.y-.5)*.7,f.y);vec4 m=man(q,rr);if(m.a>.5)c=m.rgb;}}}
 return c;}
float gOpen=1.;
vec3 room(vec2 cell,vec3 p,vec3 sz,vec3 d,float seed,float kind,float fp,out float lit){
 vec3 r=h32(cell+seed*91.7);vec3 r2=h32(cell.yx*1.7+seed*37.1+3.);
 float on=kind>1.5?.9:kind>.5?.56:.42;lit=step(r.x,on*uLit*gOpen);
 vec3 id=1./(d+vec3(1e-5));vec3 t1=(-p)*id,t2=(sz-p)*id;t1.z=-1e5;t2.z=(-sz.z-p.z)*id.z;vec3 tm=max(t1,t2);
 float t=min(min(tm.x,tm.y),tm.z);vec3 h=p+d*t;
 vec3 lc=tempC(r.y);vec3 wall=mix(vec3(.56,.51,.44),vec3(.4,.43,.47),r.z)*(.65+.5*r2.z);if(kind>1.5)wall=mix(vec3(.42,.38,.33),.12+.6*r2,.28);
 if(kind>1.5){vec3 c=shopIn(cell,p,sz,d,id,t,h,tm,seed,fp*(1.+t*.08),lc,r2);return c*mix(lc,vec3(1.),.35)*(.75+.75*r2.z)*mix(.012,1.,lit);}
 vec3 c;float dz=-h.z/sz.z;float fall=mix(1.,kind>1.5?.3:.38,dz)*(.62+.38*smoothstep(0.,sz.y,h.y));
 if(t==tm.y){ if(d.y>0.){vec2 g=vec2(h.x/1.5,h.z/2.4);float L=step(.36,fract(g.x))*step(fract(g.x),.64)*step(.2,fract(g.y))*step(fract(g.y),.8);c=mix(vec3(.6)*wall,lc*5.5,L*step(.3,kind+r2.x));}
   else c=mix(vec3(.16,.13,.11),vec3(.3,.29,.28),r2.y)*(.7+.3*vn(h.xz*3.)); }
 else if(t==tm.z){ c=wall*fall*(.75+.25*h.y/sz.y);
   vec2 q=vec2(h.x/.9+r.z*7.,h.y/sz.y);float s=h21(vec2(floor(q.x),cell.y+seed));
   if(q.y>.25&&q.y<.72&&s>.45){vec3 pc=.25+.75*h32(vec2(floor(q.x),floor(q.y*(kind>1.5?9.:4.)))+cell);c=mix(c,pc*(kind>1.5?1.2:.5),step(.08,fract(q.x))*step(.12,fract(q.y*(kind>1.5?9.:4.)))*.75);} }
 else c=wall*fall*.8;
 // 手前の家具・商品棚の影絵
 float tz=(-sz.z*.42-p.z)*id.z;if(tz<t&&tz>0.){vec3 f=p+d*tz;float k=floor(f.x/.7);float fh=.35+.75*h21(vec2(k,cell.y*3.+seed*9.));if(kind>1.5)fh+=.35;if(f.y<fh&&h21(vec2(k+9.,cell.x+seed))>.35)c=mix(vec3(.09,.08,.08),.3*h32(vec2(k,cell.x)),.5)*(.6+f.y);
   float px=fract(f.x/2.7+r2.z)*2.7-1.35;float body=max(step(abs(px),.2)*step(f.y,1.42),step(length(vec2(px,f.y-1.58)),.12));if(h21(vec2(floor(f.x/2.7+r2.z),cell.y+seed*5.))>.72)c=mix(c,vec3(.05,.05,.06),body);}
 float B=(kind>1.5?1.25:.72)*(.35+1.1*r2.z*r2.z);
 // ブラインド・カーテン
 if(kind<1.5){float bl=r2.x>.55?(r2.y*.85):0.;float bh=(sz.y-p.y)/sz.y;if(bh<bl){float s=.6+.4*sin(p.y*70.);c=mix(vec3(.8,.76,.7),vec3(.55,.6,.66),r.z)*(.35+.25*s)*.6;}}
 return c*lc*B*mix(.012,1.,lit);
}
`;
// style: 0 ガラス高層 1 横長窓 2 小窓タイル 3 住宅バルコニー 4 全面ガラス店舗 5 未来(新築) 6 未来(緑化・発光) 7 屋上 8 床版 9 室内の壁 10 天井 11 橋・高架
const MAP=`
vec3 N0=normalize(vNW);vec3 T0=normalize(vec3(N0.z,0.,-N0.x)+vec3(1e-6,0.,0.));vec3 B0=vec3(0.,1.,0.);
if(abs(N0.y)>.7){T0=vec3(1,0,0);B0=vec3(0,0,1);}
vec3 Vw=normalize(uCam-vWP);vec3 vt=vec3(dot(Vw,T0),dot(Vw,B0),max(dot(Vw,N0),.02));
int code=int(vF.x+.5),st=code&15,nTn=(code>>4)&7;float seed=vF.y,fh=vF.z,bw=vF.w;vec2 U=vU;vec2 pw=fwidth(U);float px=max(pw.x,pw.y);
float nearK=1.-smoothstep(.05,.35,px);
vec3 alb=vec3(.5);float rgh=.8,met=0.;vec3 em=vec3(0.);vec3 nT=vec3(0.,0.,1.);cgAO=1.;
vec3 sd=h32(vec2(seed*713.,seed*91.+3.));int pid=int(vG.w+.5);ivec2 pc=ivec2(pid&127,(pid>>7)*2);vec4 pw0=texelFetch(uPal,pc,0),pw1=texelFetch(uPal,pc+ivec2(0,1),0);bool look=pw1.a>.5;gOpen=look&&pw1.a<.8?0.:1.;vec3 wallC=pow(pw0.rgb,vec3(2.2))*2.35;
if(st==7){
 vec3 q=texture(uWA,vec3(vWP.xz*.22,7.)).rgb;vec4 nn=texture(uWN,vec3(vWP.xz*.22,7.));nT=vec3(nn.xy*2.-1.,1.);nT.xy*=.6;
 vec3 tint=sd.x<.3?vec3(.32,.42,.36):sd.x<.75?vec3(.62,.62,.6):vec3(.42,.4,.38);if(look)tint=mix(tint,pow(pw1.rgb,vec3(2.2))*2.1,.8);alb=q*1.7*tint;float g=fbm(vWP.xz*.35+seed*40.);alb*=.55+.8*g;
 rgh=mix(.92,.75,g);float pud=smoothstep(.52,.62,fbm(vWP.xz*.16+seed*9.))*uWet;rgh=mix(rgh,.05,pud);alb*=mix(1.,.45,uWet*.7);nT.xy*=1.-pud;
}else if(st>=8){
 float ly=st==9?3.:st==11?0.:1.;vec2 q=st==8||st==10?vWP.xz*.3:U*.3;vec3 a=texture(uWA,vec3(q,ly)).rgb;nT=vec3(texture(uWN,vec3(q,ly)).xy*2.-1.,1.);
 alb=st==9?mix(a,vec3(.62,.6,.56),.45)*(.5+.6*sd):st==10?a*.55:a*.75;alb*=.6+.55*vn(vWP.xz*.9+vWP.y);rgh=.9;
 if(st==11){alb=mix(vec3(dot(a,vec3(.333))),a,.2)*vec3(.86,.87,.87);float j=smoothstep(.04,.0,abs(fract(U.x/vF.w)-.5)*vF.w-0.);alb*=1.-.4*j;float s=vn(vec2(U.x*1.7,U.y*.1));alb*=.84+.2*s;alb*=.88+.18*vn(U*.55+vWP.xz*.2);}
 if(st==9||st==8||st==10){em=alb*vec3(1.,.75,.5)*.05*uNight*step(.75,h21(floor(vWP.xz*.12)));}
}else{
 float pk=abs(vG.z),shop=mod(pk,512.)*.01,o0=mod(floor(pk/512.),128.)/12.-2.,o1=floor(pk/65536.)/12.-2.;bool front=vG.z>0.;float H=vG.y;
 float v=U.y,u=U.x;float topD=H-v;
 // 壁の素材
 float ly=st==2?(sd.y<.42?2.:sd.y<.7?0.:sd.y<.85?3.:1.):st==3?(sd.y<.5?3.:sd.y<.75?5.:2.):st==1?(sd.y<.5?0.:1.):0.;
 vec2 wu=U*(ly==2.?.55:.24);vec3 wt=texture(uWA,vec3(wu,ly)).rgb;vec4 wn=texture(uWN,vec3(wu,ly));
 vec3 pal=sd.z<.26?vec3(.78,.76,.72):sd.z<.44?vec3(.62,.55,.46):sd.z<.58?vec3(.4,.27,.2):sd.z<.72?vec3(.3,.31,.33):sd.z<.86?vec3(.55,.6,.64):vec3(.82,.8,.78);
 if(look){pal=min(wallC,vec3(.86));if(ly==2.&&pal.r-pal.b<.09)ly=0.;}
 float lum=dot(wt,vec3(.33));alb=pal*mix(vec3(1.),wt/(lum+.05),.35)*(.55+lum*.9);nT=vec3(wn.xy*2.-1.,1.);nT.xy*=.8*nearK;rgh=clamp(.35+wn.b*.6,.3,.95);
 // 雨だれと煤
 float str=vn(vec2(u*1.9+seed*50.,v*.09))*vn(vec2(u*6.3,v*.3+seed*9.));alb*=mix(1.,.52+.75*str,.75*(st==2||st==3||st==1?1.:.35));alb*=mix(.72,1.,smoothstep(0.,5.,v));alb*=mix(.7,1.,smoothstep(0.,2.5,topD));
 // タイル目地
 if(st==2&&ly!=2.){vec2 tl=U/vec2(.6,.3);float gx=pulse(tl.x,0.,.04,pw.x/.6),gy=pulse(tl.y,0.,.06,pw.y/.3);alb*=1.-.35*max(gx,gy)*nearK;}
 float wx0=.12,wx1=.88,wy0=.27,wy1=.8,inset=.16;float kind=0.;vec3 frame=vec3(.12,.125,.13);float gl=0.;vec3 gt=vec3(.05,.065,.07);float gmet=.0;
 if(st==0){wx0=.02;wx1=.98;wy0=.2;wy1=.985;inset=.05;kind=1.;gmet=.42+.25*sd.x;gt=mix(vec3(.2,.27,.32),vec3(.3,.33,.33),sd.y);if(sd.z>.7)gt=vec3(.32,.27,.22);}
 else if(st==1){wx0=.012;wx1=.988;wy0=.32;wy1=.84;inset=.13;kind=1.;gmet=.1;}
 else if(st==3){wx0=.1;wx1=.9;wy0=.04;wy1=.8;inset=.95;kind=0.;}
 else if(st==4){wx0=.02;wx1=.98;wy0=.42/fh;wy1=min(.94,2.86/fh);inset=.1;kind=2.;gmet=.06;}
 else if(st==5){wx0=.015;wx1=.985;wy0=.07;wy1=.99;inset=.06;kind=1.;gmet=.5;gt=mix(vec3(.24,.32,.36),vec3(.36,.36,.38),sd.x);}
 else if(st==6){wx0=.02;wx1=.98;wy0=.1;wy1=.97;inset=.06;kind=1.;gmet=.45;gt=vec3(.22,.3,.32);}
 else {wx0=mix(.14,.3,sd.x);wx1=1.-wx0;wy0=.3;wy1=.76;}
 float vs=v-(shop>0.?mix(o0,o1,clamp((floor(u/bw)+.5)*bw/max(vG.x,.1),0.,1.)):0.);bool isShop=vs<shop;float V=isShop?vs:v-shop;float FH=isShop?shop:fh;vec2 cell=vec2(floor(u/bw),isShop?-1.:floor(V/fh));vec2 cp=vec2(u-cell.x*bw,isShop?vs:V-cell.y*fh);
 float dUn=floor(cell.x*.5),dH=h21(vec2(dUn,seed*43.+2.)),dW=h21(vec2(cell.x,seed*29.+7.));bool dor=isShop&&front&&abs(mod(cell.x,2.)-step(.5,dH))<.5;float gTop=0.;
#ifdef ROOM
 bool act=isShop&&front&&rb(vK,cell.x);if(act)dor=rb(vH,cell.x);
#endif
 if(isShop){if(front){wx0=.03;wx1=.97;gTop=min(2.62,shop*.75);wy0=(dor?.02:dW<.28?.78:dW<.55?.34:.09)/shop;wy1=gTop/shop;inset=dor?.42:.2;kind=2.;}else{wx0=.35;wx1=.65;wy0=.35;wy1=.6;kind=0.;inset=.12;}}
 bool body=topD>1.05;
 // 隣のビルに面した側の壁: 窓が少なく、配管と室外機の跡がある
 bool side=!front&&shop>.1&&!isShop&&(st==1||st==2||st==4||(st==0&&H<48.));bool blk=!side&&!isShop&&pw0.a>.02&&h21(vec2(floor(cell.x/2.),floor(seed*97.)+floor(cell.y/3.)*.0))<pw0.a;
 if(side){kind=0.;gmet=.05;gt=vec3(.05,.065,.07);inset=.14;float a=h21(vec2(cell.x,seed*13.));wx0=.5-min(.26,.5/bw);wx1=1.-wx0;wy0=.36;wy1=a>.9?.78:.66;}
 float cw=u/bw,ch=isShop?vs/max(shop,.1):V/fh;if(!isShop&&V<0.)body=false;
 float mk=pulse(cw,wx0,wx1,pw.x/bw)*pulse(ch,wy0,wy1,pw.y/FH);if(!body||blk||(side&&h21(vec2(cell.x,seed*13.))<.7))mk=0.;
 float cellR=h21(cell+seed*77.);bool blind=(st==2&&cellR>.86);if(blind)mk=0.;
 float shut=isShop&&front?step(.86,h21(vec2(cell.x,seed*31.))):0.;
 if(nTn>0&&isShop&&front){int k=min(int(clamp((floor(u/bw/2.)*2.+1.)*bw/max(vG.x,.1),0.,.999)*float(nTn)),3);int ct=(code>>(7+4*k))&15;shopT=ct==0?-1.:ct==2?2.:ct==1||ct==3?0.:ct>=5&&ct<=8?1.:ct==9?3.:4.;if(shopT>=0.)shut=0.;if(ct==12){shopT=-1.;shut=1.;}}
 // 遠くでは部屋ごとの明暗を平均に寄せる
 float far1=smoothstep(.35,1.4,px/ min(bw,fh));
 vec3 gN=vec3(0.,0.,1.);
 if(mk>.003){
  vec2 lo=vec2(wx0*bw,wy0*FH),hi=vec2(wx1*bw,wy1*FH);vec2 g=cp-vt.xy/vt.z*inset;bool ins=all(greaterThan(g,lo))&&all(lessThan(g,hi));
  float dn=1.-far1;
  if(!ins&&dn>.3){ // 窓の見込み(奥行きの側面)
   alb*=mix(1.,.42,mk);cgAO=.6;
   if(st==3){alb*=.75;}
  }else{
   if(!ins)g=clamp(g,lo,hi);
   // サッシ
   vec2 e=min(g-lo,hi-g);float fr=st==0||st==5||st==6?.045:.055;float sash=1.-smoothstep(fr-pw.x*.5,fr+pw.x*.5,min(e.x,e.y));
   if(st==2||st==3||(isShop&&bw>3.&&!dor)||(st==4&&!isShop))sash=max(sash,1.-smoothstep(.022,.022+pw.x,abs(g.x-bw*.5)));
   if(st==4&&!isShop)sash=max(sash,1.-smoothstep(.02,.02+pw.y,abs(g.y-1.05)));
   float dx=abs(g.x-bw*.5),dw=min(.92,bw*.42);
   if(isShop&&front){float tr=dor?.075:.02;if(dor||dH>.4)sash=max(sash,1.-smoothstep(tr,tr+pw.y,abs(g.y-2.14)));
    if(dor&&g.y<2.14){float lf=min(dx,abs(dx-dw));sash=max(sash,1.-smoothstep(.026,.026+pw.x,lf));sash=max(sash,step(dx,dw)*(1.-smoothstep(.1,.1+pw.y,g.y)));}}
   if(st==1)sash=max(sash,pulse(u/1.4,.0,.045,pw.x/1.4));
   
#ifdef ROOM
   if(act){if(sash<.5||(dor&&g.y<2.13&&dx<dw))discard;sash=1.;}
#endif
   sash*=nearK*.9+.1*(1.-nearK);
   vec3 rz=vec3(bw,kind>1.5?min(FH,2.95):FH,isShop?7.:st==3?5.:6.5);float lit;vec3 rp=vec3(clamp(g.x,.01,bw-.01),clamp(g.y,.01,rz.y-.01),-.001);
   vec2 rc=cell;if(st==0||st==1||st==5){ // オフィスは 3 スパンで 1 部屋
     float m=mod(cell.x,3.);rc.x=floor(cell.x/3.);rz.x=bw*3.;rp.x+=m*bw;}
   else if(kind>1.5){float m=mod(cell.x,2.);rc.x=floor(cell.x/2.);rz.x=bw*2.;rp.x+=m*bw;}
   vec3 ic=room(rc,rp,rz,normalize(vec3(-vt.x,-vt.y,-vt.z)),seed,kind,px,lit);
   vec3 avg=vec3(1.,.84,.64)*(kind>1.5?.62:.2)*uLit;ic=mix(ic,avg*(.35+1.3*h21(floor(cell/3.)+seed)),far1*.85);
   if(isShop&&front)ic*=1.5;

#ifdef ROOM
   if(act)ic=vec3(0.);
#endif
   em=ic*(1.-sash)*mk*.85;
   vec3 rnd=h32(cell*1.31+seed*17.);gN=normalize(vec3((rnd.xy-.5)*.022,1.));
   vec3 ga=mix(gt,gt*(.8+.4*rnd.z),.6);
   alb=mix(alb,mix(ga,frame,sash),mk);rgh=mix(rgh,mix(.045+.03*rnd.x,.45,sash),mk);met=gmet*(1.-sash)*mk;nT=mix(nT,gN,mk);gl=mk;
   if(shut>.5){float sl=.5+.5*sin(v*52.);alb=mix(vec3(.42,.43,.44),vec3(.3,.36,.4),sd.x)*(.7+.3*sl*nearK);em=vec3(0.);rgh=.55;met=.3;nT=vec3(0.,cos(v*52.)*.35*nearK,1.);}
   // 日除け・結露の汚れ
   if(isShop&&front&&shut<.5){ // ガラスの貼り紙・取っ手・衝突防止の帯
    float hd=dor?1.-smoothstep(.014,.014+pw.x,abs(dx-.075)):0.;hd*=step(.86,g.y)*step(g.y,1.32);float stk=dor?smoothstep(.062,.055,length(vec2(dx-.3,g.y-1.42))):0.;alb=mix(alb,mix(vec3(.75,.05,.05),vec3(.9),step(length(vec2(dx-.3,g.y-1.42)),.04)),stk);em*=1.-.8*stk;met*=1.-stk;alb=mix(alb,vec3(.7),hd*mk);met=mix(met,1.,hd);rgh=mix(rgh,.25,hd);em*=1.-hd;
    float kk=floor(g.x/(bw*.5));vec3 po=h32(vec2(cell.x*2.+kk,seed*61.));vec2 pq=vec2(g.x-bw*(.5*kk+.12+.2*po.y),g.y-1.05-.25*po.z);if(!dor&&po.x>.62&&pq.x>0.&&pq.y>0.&&pq.x<.42&&pq.y<.59){vec2 z=pq/vec2(.42,.59);vec3 b=mix(vec3(.85,.83,.78),h32(po.yz*19.),.7);float ln=step(.5,fract(z.y*9.))*step(.1,z.x)*step(z.x,.55+.35*h21(vec2(floor(z.y*9.),po.x)));vec3 pc=z.y<.42?mix(vec3(.88,.86,.82),vec3(.15),ln*.7):b*(.5+.7*vn(z*5.+po.xy*9.));alb=mix(alb,pc,mk);em*=1.-mk;em+=pc*.1*uNight*mk;met=0.;rgh=.6;}
    float bd=pulse(g.y,1.12,1.17,pw.y)*step(.3,fract(g.x/.14));em=mix(em,em*.75+.05,bd*step(.5,sd.y)*nearK);}
  }
 }else if((st==0&&!side&&!blk)||st==5||st==6){alb=mix(gt*.55,vec3(.24,.25,.26),.5);rgh=.35;met=.4;nT=vec3(0.,0.,1.);}
 // 方立て・横桟の凹凸
 if(side){float c=floor(u/5.3),f=(u/5.3-c)*5.3-1.-2.6*h21(vec2(c,seed*7.));float r=h21(vec2(c,seed*19.));float w=r>.6?.2:.055;if(r>.35){float k=1.-smoothstep(w-pw.x,w+pw.x*.5,abs(f));alb=mix(alb,r>.6?vec3(.45,.46,.46):pal*.8,k);nT=mix(nT,normalize(vec3(clamp(f/w,-1.,1.)*.9,0.,.6)),k);alb*=1.-.45*(1.-smoothstep(0.,.12,abs(f-w-.05)))*nearK*(1.-k);em*=1.-k;met=mix(met,r>.6?.5:0.,k);}}
 else if(blk){vec2 pn=vec2(u/(bw*2.),v/(fh*.5));float j=max(pulse(pn.x,0.,.012/bw*1.5,pw.x/bw*.5),pulse(pn.y,0.,.03/fh*2.,pw.y/fh*2.));alb*=1.-.4*j*nearK;}
 if(!side&&!blk&&(st==0||st==5||st==6||st==1)){float m=pulse(cw,-.0,.03,pw.x/bw)+pulse(cw+.0,.97,1.,pw.x/bw);m=clamp(m,0.,1.);if(body){alb=mix(alb,vec3(.3,.31,.32),m*.7);em*=1.-m*.8;}}
 if(st==5&&body){ // 新しい高層: 縦の光の筋
  float ln=pulse(cw/4.,0.,.018,pw.x/bw/4.);float ph=.6+.4*sin(v*.05-uTime*.5+seed*20.);em+=mix(vec3(.55,.8,1.),vec3(1.,.72,.45),step(.5,sd.y))*ln*2.2*ph*uNight;}
 if(st==6&&body&&!isShop){ // 緑化テラスと発光線
  float k=mod(cell.y,3.);float gm=(1.-step(.5,k))*smoothstep(.0,.3,.42-ch+cell.y*1.+.0);float gy=fract(ch);float leaf=vn(U*vec2(5.,6.)+seed*30.)*.6+vn(U*17.)*.4;float gg=step(k,.5)*smoothstep(.55,.2,gy-.2*leaf);
  alb=mix(alb,mix(vec3(.05,.1,.03),vec3(.16,.27,.08),leaf),gg);rgh=mix(rgh,.85,gg);met*=1.-gg;em*=1.-gg;nT=mix(nT,normalize(vec3(leaf-.5,vn(U*9.)-.5,.8)),gg);
  float bl=pulse(ch/3.,.0,.03,pw.y/fh/3.);em+=vec3(.3,.9,1.)*bl*3.*uNight;}
 if(st==3&&body&&!isShop){ // バルコニーの手すり
  float r=fract(ch);float pr=pulse(ch,.0,.32,pw.y/fh);float gp=pulse(cw,.03,.97,pw.x/bw);vec3 rail=sd.x<.5?pal*.9:vec3(.35,.38,.4);float gk=sd.x<.5?1.:.55;alb=mix(alb,rail,pr*gp*gk);rgh=mix(rgh,.5,pr*gp*gk);em*=1.-pr*gp*gk;met*=1.-pr*gp;gl*=1.-pr*gp;nT=mix(nT,vec3(0.,0.,1.),pr*gp);
  float sl=pulse(ch,.94,1.,pw.y/fh);alb=mix(alb,pal*.8,sl);em*=1.-sl;}
 // 階の見切り
 if((st==2||st==1)&&!isShop){float b=pulse(ch,.0,.05,pw.y/fh);alb*=1.-.28*b;}
 if(isShop&&front){ // 店の幕板
  float b=smoothstep(wy1+.012,wy1+.02,ch)*step(ch,.985);vec3 bc=h32(vec2(floor(u/bw/2.),seed*11.));bc=mix(vec3(.75),bc,look?.12:.4);alb=mix(alb,look?mix(pal*.45,vec3(.22),step(.5,sd.y)):bc*.4,b);}
 if(!body&&topD<1.05){alb=mix(pal,vec3(.4),.4)*(.6+.4*lum);em=vec3(0.);}
 if(isShop&&vs<0.)alb=mix(alb,vec3(.2,.2,.205)*(.6+.5*lum),.75);
 alb*=mix(1.,.72,uWet*(1.-gl)*.6);rgh=mix(rgh,rgh*.72,uWet*(1.-gl)*.6);
 // 街路の下の方ほど暗い
}
vec3 Nw=normalize(T0*nT.x+B0*nT.y*(abs(N0.y)>.7?sign(N0.y):1.)+N0*nT.z);
diffuseColor.rgb=alb;
#ifdef DMG
 float dn=vn3(vWP*1.1)*.65+vn3(vWP*3.7)*.35;float dd=vD;if(dd>.02&&dn<dd*1.05-.02)discard;
 float burn=smoothstep(.34,.0,dn-dd*1.05);diffuseColor.rgb*=mix(1.,.12,burn*step(.02,dd));em*=1.-burn*step(.02,dd);rgh=mix(rgh,.95,burn*step(.02,dd));met*=1.-burn*step(.02,dd);
 em+=vec3(1.,.28,.05)*uHot*smoothstep(.06,.0,dn-dd*1.05)*step(.02,dd)*6.;
#endif
`;
export function facadeMat(dmg,dyn,room){const m=std({color:0xffffff,roughness:1,metalness:1,side:dmg?THREE.DoubleSide:THREE.FrontSide},{key:'facade'+(dmg?1:0)+(dyn?'d':'')+(room?'r':''),defines:{SSR:1,CG_AO:1,...(room?{ROOM:1}:{}),...(dmg?{DMG:1}:{}),...(dyn?{DYN:'0.'}:{})},uniforms:{uWA:city.uWA,uWN:city.uWN,uPal:city.uPal,...(dmg?{uHot:city.uHot}:{})},
 vPars:`attribute vec4 aF;attribute vec4 aG;varying vec2 vU;flat varying vec4 vF;flat varying vec4 vG;varying vec3 vNW;
#ifdef DMG
attribute float aD;varying float vD;
#endif
#ifdef ROOM
attribute vec4 aK;attribute vec4 aH;flat varying vec4 vK;flat varying vec4 vH;
#endif
`,vert:`vU=uv;vF=aF;vG=aG;
#ifdef ROOM
vK=aK;vH=aH;
#endif
#ifdef DMG
vD=aD;
#endif
`,vPost:`vNW=normalize(mat3(modelMatrix)*objectNormal);`,
 fPars:(dmg?'varying float vD;uniform float uHot;\n':'')+(room?'flat varying vec4 vK;flat varying vec4 vH;bool rb(vec4 m,float c){if(c<0.||c>95.)return false;float k=m[int(c/24.)];return mod(floor(k/exp2(mod(c,24.))),2.)>.5;}\n':'')+FP,map:MAP,rough:'roughnessFactor=rgh;',metal:'metalnessFactor=met;',normal:'normal=normalize((viewMatrix*vec4(Nw,0.)).xyz);'+(dmg?'if(!gl_FrontFacing){normal=-normal;diffuseColor.rgb=vec3(.22,.21,.2)*(.6+.6*vn(vU*3.));em=vec3(0.);roughnessFactor=.95;metalnessFactor=0.;}':''),emis:'totalEmissiveRadiance=em*uLit;'});m.shadowSide=THREE.FrontSide;if(dmg)m.shadowSide=THREE.DoubleSide;return m;}
// ---- 建物ごとの見た目を決める
export function styleOf(P){const B=P.b,u=B.usage,r=h1(B.id,7.7),A=P.A,H=P.h;let s;
 const lm=lmp(P);if(lm)return lm[0];if(B.k)s=B.k;else if(u===401||u===421)s=H>55?0:r<.34?0:r<.68?1:2;else if(u===402||u===404||u===461)s=H>90?0:r<.4?4:r<.7?2:1;else if(u===403)s=H>90?0:2;else if(u===412)s=H>80?(r<.5?3:0):3;else if(u===411)s=2;else if(u===413||u===414||u===415)s=r<.45?2:r<.75?3:r<.88?1:4;else s=r<.5?1:2;
 // 写真で分かる型を優先する: 暗くて一様 = ガラス、横縞が強い = 横長窓、縦縞・格子 = 小窓
 const q=B.look;if(q&&!B.k&&s!==3&&u!==411&&H>9){const[sdv,rr,rc,ac,m]=q.q;const w=q.w[1];if(w<112&&H>24)s=0;else if(ac>42&&rr>rc*1.4)s=1;else if(ac>30&&rc>14)s=2;else if(H<=55&&s===0&&w>140)s=r<.5?1:2;}
 return s;}
export function setupPart(P){const B=P.b;const s=P.style=styleOf(P);const LK=!B.k&&B.look;let fh=s===3?3.0:s===2?(B.usage===411?2.9:3.4):s===4?3.9:3.8;P.par=P.A>26&&P.h>5?.9:0;const ff=B.st>0&&!B.k?(B.h-.9)/B.st:0;const real=ff>2.4&&ff<6.6;if(real)fh=Math.min(ff,5.4);
 const shop=(B.usage===411||P.h<5)?0:P.lift?0:real&&B.st===1?Math.min(P.h*.72,4.4):Math.min(P.h*.55,real?clamp(ff*1.1,3.3,4.4):P.h>30?4.3:3.7);P.shop=shop;const n=Math.max(1,Math.round((P.h-shop-1.05)/fh));P.fh=(P.h-shop-1.0)/n;P.nf=n;P.bay=s===0||s===5||s===6?1.5:s===1?2.8:s===3?3.4:s===4?3.2:(B.usage===411?2.6:2.4);P.seed=h1(B.id,1.9);
 // 辺
 P.edges=[];for(let ri=0;ri<P.rings.length;ri++){const r=P.rings[ri];const ccw=area2(r)>0;const out=(ri===0)===ccw;for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length];const dx=b[0]-a[0],dz=b[1]-a[1];const L=Math.hypot(dx,dz);if(L<.05)continue;const nx=(out?dz:-dz)/L,nz=(out?-dx:dx)/L;const l=out?b:a,rr=out?a:b;const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;let fr=0;for(const k of[1.5,3.5,6]){const c=cls(mx+nx*k,mz+nz*k);if(c===1||c===2||c===3){fr=1;break;}}P.edges.push({l,r:rr,nx,nz,L,fr});}}}
export function wallAttrs(P,e){const bays=Math.max(1,Math.round(e.L/P.bay));return{bw:e.L/bays,bays};}
// 坂の街: 店先は柱間ごとに、前の地面の高さへ合わせる
const goff=(P,e)=>{if(e.go)return e.go;const f=t=>{const h=heightAt(e.l[0]+(e.r[0]-e.l[0])*t+e.nx*.5,e.l[1]+(e.r[1]-e.l[1])*t+e.nz*.5)-P.base;return clamp(Math.round((h+2)*12),0,127);};return e.go=P.shop?[f(0),f(1)]:[24,24];};
export function offAt(P,e,u){const{bw}=wallAttrs(P,e),[a,b]=goff(P,e);const t=clamp((Math.floor(u/bw)+.5)*bw/e.L,0,1);return(a+(b-a)*t)/12-2;}
export function packG(P,e){const[a,b]=goff(P,e);const k=Math.round(P.shop*100)+a*512+b*65536;return[e.L,P.h,P.shop&&e.fr?k:-k,P.id];}
export const glassTop=P=>Math.min(2.62,P.shop*.75);
// 1 階の店を、道に面した辺へ割り振る。種類は外壁シェーダーにも渡して、中の棚や席を合わせる
const dSeg=(x,z,e)=>{const dx=e.r[0]-e.l[0],dz=e.r[1]-e.l[1];const t=clamp(((x-e.l[0])*dx+(z-e.l[1])*dz)/(dx*dx+dz*dz),0,1);return[Math.hypot(e.l[0]+dx*t-x,e.l[1]+dz*t-z),t];};
// 隣の棟や別の棟に隠れていない、道に面した辺
const open=(P,e)=>{let n=0;for(const t of[.15,.5,.85]){const x=e.l[0]+(e.r[0]-e.l[0])*t+e.nx*.5,z=e.l[1]+(e.r[1]-e.l[1])*t+e.nz*.5;let h=0;for(const p of near(x,z))if(p!==P&&p.base<P.base+2.8&&p.top>P.base+3&&inPart(p,x,z)){h=1;break;}n+=h?0:1;}return n>1;};
// 店のデータがない辺の業種 (想像)。11 = 閉まった店
const guess=(P,e,B)=>{if(SHUT.has(B.id))return[{c:11},{c:11},{c:11}];const u=B.usage,n=clamp(Math.round(e.L/8),1,4),o=[];const S=u===402||u===404?[1,4,6,2,3,8,0,7,5]:u===401||u===421?[10,6,0,9,3,4]:u===403?[10,4,6]:u===411||u===412||u===413?[10,3,6,0]:[4,1,3,2,7,0,6];const main=e===B.E[0][1];for(let k=0;k<n;k++){const r=h1(B.id,k+e.l[0]*.01,8.8);const c=k===0&&main&&(u===401||u===403||u===411||u===412||u===413||u===421)?10:S[Math.floor(h1(B.id,k+e.l[1]*.01,2.6)*S.length)];o.push({c:e.L/n<7&&!(k===0&&main)&&r<(u===411||u===413||u>413?.45:.16)?11:c,t:null});}return o;};
export function assignTen(){for(const B of W.bldgs){const E=[];for(const P of B.parts)if(P.shop)for(const e of P.edges)if(e.fr&&e.L>2.2&&open(P,e))E.push([P,e]);E.sort((a,b)=>b[1].L-a[1].L);B.E=E;tenOf(B,E);for(const[P,e]of E)e.us=e.ts?e.ts.map(t=>({c:t.c,t})):guess(P,e,B);}}
function tenOf(B,E){{const G=B.ten.filter(t=>t.f===1);if(!G.length||!E.length)return;
 for(const[,e]of E){e.ts=null;e.q=[];}
 for(const t of G){let b=null,bs=1e9;for(const q of E){const e=q[1];if(e.q.length>=Math.min(7,Math.max(1,Math.floor(e.L/2.6))))continue;const[d,u]=dSeg(t.x,t.z,e);const s=d-Math.min(e.L,14)*.22+e.q.length*.8;if(s<bs){bs=s;b=[q,u];}}if(b){b[0][1].q.push([t,b[1]]);}}
 for(const[P,e]of E)if(e.q.length){e.q.sort((a,b)=>a[1]-b[1]);const n=e.q.length;e.ts=e.q.map(([t],k)=>{t.P=P;t.e=e;t.u0=k*e.L/n;t.u1=(k+1)*e.L/n;return t;});}
 for(const[,e]of E){delete e.q;if(e.ts||e.L<3.2||e.L>9&&h1(e.l[0],e.l[1])<.6)continue;const mx=(e.l[0]+e.r[0])/2,mz=(e.l[1]+e.r[1])/2;let b=null,bd=1e9;for(const t of G)if(t.e){const d=dSeg(mx,mz,t.e)[0];if(d<bd){bd=d;b=t;}}if(b&&bd<16)e.ts=[b];}}}
export const codeOf=e=>{if(!e.us)return 0;const n=e.us.length;let c=n*16;for(let k=0;k<Math.min(4,n);k++)c+=(e.us[k].c+1)*128*16**k;return c;};export const openE=open;
export function emitWall(g,P,e,extra){const{bw}=wallAttrs(P,e);const F=[P.style+codeOf(e),P.seed,P.fh,bw],GG=packG(P,e);const n=[e.nx,0,e.nz];const dn=P.lift?0:3;e.i0=g.i.length;const mk=(p,u,y)=>g.v({position:[p[0],P.base+y,p[1]],normal:n,uv:[u,y],aF:F,aG:GG,...extra});const a=mk(e.l,0,-dn),b=mk(e.r,e.L,-dn),c=mk(e.r,e.L,P.h),d=mk(e.l,0,P.h);if(e.hole&&!extra){const[u0,u1,y0,y1]=e.hole,at=u=>[e.l[0]+(e.r[0]-e.l[0])*u/e.L,e.l[1]+(e.r[1]-e.l[1])*u/e.L];const Q=(ua,ub,ya,yb)=>g.q(mk(at(ua),ua,ya),mk(at(ub),ub,ya),mk(at(ub),ub,yb),mk(at(ua),ua,yb));Q(0,e.L,-dn,y0);Q(0,e.L,y1,P.h);Q(0,u0,y0,y1);Q(u1,e.L,y0,y1);}else g.q(a,b,c,d);
 if(P.par){const m=(p,u,y)=>g.v({position:[p[0]-e.nx*.22,P.base+y,p[1]-e.nz*.22],normal:[-e.nx,0,-e.nz],uv:[u,y],aF:[7,P.seed,1,1],aG:GG,...extra});const y0=P.h-P.par;const A=m(e.r,0,y0),B=m(e.l,e.L,y0),C=m(e.l,e.L,P.h),D=m(e.r,0,P.h);g.q(A,B,C,D);const t=(p,k,u)=>g.v({position:[p[0]-e.nx*k,P.base+P.h,p[1]-e.nz*k],normal:[0,1,0],uv:[u,k],aF:[7,P.seed,1,1],aG:GG,...extra});g.q(t(e.l,0,0),t(e.r,0,e.L),t(e.r,.22,e.L),t(e.l,.22,0));}}
export function triangulate(rings){const c=rings.map(r=>r.map(q=>new THREE.Vector2(q[0],q[1])));if(THREE.ShapeUtils.isClockWise(c[0]))c[0].reverse();for(let i=1;i<c.length;i++)if(!THREE.ShapeUtils.isClockWise(c[i]))c[i].reverse();const f=THREE.ShapeUtils.triangulateShape(c[0],c.slice(1));return{pts:c.flat(),f};}
export function emitCap(g,rings,y,F,GG,up,extra){const t=triangulate(rings);const b=t.pts.map(q=>g.v({position:[q.x,y,q.y],normal:[0,up?1:-1,0],uv:[q.x,q.y],aF:F,aG:GG,...extra}));for(const f of t.f){if(up)g.i.push(b[f[0]],b[f[2]],b[f[1]]);else g.i.push(b[f[0]],b[f[1]],b[f[2]]);}}
export async function loadCityTex(){const n=['concrete_wall_008','concrete_wall_006','brick_wall_006','painted_plaster_wall','plastered_wall_04','beige_wall_001','corrugated_iron_02','grey_roof_01'];const[a,b]=await Promise.all([texArray(n.map(x=>`tex/${x}_d.webp`),1024,true),texArray(n.map(x=>`tex/${x}_n.webp`),1024,false)]);city.uWA={value:a};city.uWN={value:b};city.uHot={value:0};}
export function buildCity(scene){for(const P of W.parts)setupPart(P);markPassage();assignTen();buildPal();city.mat=facadeMat(false);const TS=160,tiles=new Map();for(const P of W.parts){const k=Math.floor(P.cx/TS)+','+Math.floor(P.cz/TS);let t=tiles.get(k);if(!t)tiles.set(k,t=new Geo(ATTR));P.i0=t.i.length;const GG=[0,P.h,0,P.id];for(const e of P.edges)emitWall(t,P,e);emitCap(t,P.rings,P.top-P.par,[7,P.seed,1,1],GG,true);if(P.lift)emitCap(t,P.rings,P.base,[10,P.seed,1,1],GG,false);P.i1=t.i.length;P.tile=k;}
 // 屋上の塔屋など
 for(const B of W.bldgs)for(const x of B.boxes){const P=B.parts[0];const t=tiles.get(P.tile);const Q={...P,rings:[x.r],style:2,par:0,shop:0,lift:0,edges:null};let host=null,hn=0,lo=1e9,cn=0;const cx=x.r.reduce((q,v)=>q+v[0],0)/x.r.length,cz=x.r.reduce((q,v)=>q+v[1],0)/x.r.length;const vt=[...x.r.map(v=>[v[0]+(cx-v[0])*.12,v[1]+(cz-v[1])*.12]),[cx,cz]];for(const v of vt){let h=null;for(const p of B.parts)if(p.top<x.t&&inPart(p,v[0],v[1])&&(!h||p.top>h.top))h=p;if(h){cn++;lo=Math.min(lo,h.top);h.vn=(h.vn||0)+1;if(h.vn>hn){hn=h.vn;host=h;}}}for(const p of B.parts)p.vn=0;if(!host||cn<vt.length*.75)continue;Q.base=Math.max(lo-1.2,B.base);Q.h=x.t-Q.base;if(Q.h<.6||Q.h>14)continue;Q.fh=Q.h;Q.bay=5;const ccw=area2(x.r)>0;const i0=t.i.length;for(let i=0;i<x.r.length;i++){const a=x.r[i],b=x.r[(i+1)%x.r.length];const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<.05)continue;const nx=(ccw?dz:-dz)/L,nz=(ccw?-dx:dx)/L;const n=[nx,0,nz],l=ccw?b:a,r=ccw?a:b;const F=[11,P.seed,3,4],GG=[L,Q.h,0,host.id];const mk=(p,u,y)=>t.v({position:[p[0],Q.base+y,p[1]],normal:n,uv:[u,y],aF:F,aG:GG});t.q(mk(l,0,0),mk(r,L,0),mk(r,L,Q.h),mk(l,0,Q.h));}emitCap(t,[x.r],x.t,[7,P.seed,1,1],[0,1,0,host.id],true);(host.extra=host.extra||[]).push([i0,t.i.length,P.tile]);}
 for(const[k,t]of tiles){const g=t.build();g.computeBoundingSphere();const m=new THREE.Mesh(g,city.mat);m.castShadow=m.receiveShadow=true;m.frustumCulled=true;scene.add(m);m.userData.ix=g.index.array.slice();city.tiles.push(m);tiles.set(k,m);}
 city.tileMap=tiles;}
export function showAll(){for(const m of city.tiles){m.geometry.index.array.set(m.userData.ix);m.geometry.index.clearUpdateRanges();m.geometry.index.needsUpdate=true;}}
export function hidePart(P){const z=(m,a,b)=>{const ix=m.geometry.index;ix.array.fill(0,a,b);ix.addUpdateRange(a,b-a);ix.needsUpdate=true;};z(city.tileMap.get(P.tile),P.i0,P.i1);for(const x of P.extra||[])z(city.tileMap.get(x[2]),x[0],x[1]);if(P.onHide)for(const f of P.onHide)f();P.onHide=null;}
