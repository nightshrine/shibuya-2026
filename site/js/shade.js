// 全マテリアル共通の光・影・霧・映り込み。three.js の標準 PBR に差し込む
import * as THREE from 'three';
export const G={
 uTime:{value:0},uFrame:{value:0},uSunDir:{value:new THREE.Vector3(0,1,0)},uSunCol:{value:new THREE.Color()},
 uSkyT:{value:null},uL0:{value:null},uL1:{value:null},uNight:{value:1},uWet:{value:1},uLit:{value:1},
 uCSM:{value:[]},uCSMt:{value:new THREE.Vector3(.02,.1,.4)},uShadow:{value:1},
 uPrev:{value:null},uPrevVP:{value:new THREE.Matrix4()},uPrevOK:{value:0},uRes:{value:new THREE.Vector2(1,1)},
 uFogA:{value:new THREE.Color(.4,.4,.5)},uFogB:{value:new THREE.Color(1,.6,.3)},uFogD:{value:new THREE.Vector4(.0006,.012,.0,.0)},uGlow:{value:new THREE.Color(0,0,0)},
 uCam:{value:new THREE.Vector3()},uDL:{value:[0,1,2,3,4,5].map(()=>new THREE.Vector4(0,-999,0,1))},uDC:{value:[0,1,2,3,4,5].map(()=>new THREE.Vector3())},uSnap:{value:0},uLOD:{value:0},
};
const C=THREE.ShaderChunk;
// 太陽 = directionalLights[0]、影は 3 枚の影マップから選ぶ
const lb=C.lights_fragment_begin;
const s0=lb.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )');const s1=lb.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');
C.lights_fragment_begin=lb.slice(0,s0)+`
#ifdef CITY
 #if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
 {
  DirectionalLight directionalLight=directionalLights[0];
  getDirectionalLightInfo( directionalLight, directLight );
  vec3 cgN=normalize((vec4(geometryNormal,0.)*viewMatrix).xyz);
  float cgS=1.;
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 2
   if(dot(cgN,uSunDir)>-.05||true) cgS=csmShadow(vWP,cgN);
  #endif
  #ifdef IN_SUN
   cgS*=IN_SUN;
  #endif
  #ifdef INP
   if(cgL.a>.5) cgS=0.;
  #endif
  directLight.color*=mix(1.,cgS,uShadow);
  RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
 }
 #endif
#else
`+lb.slice(s0,s1)+`
#endif
`+lb.slice(s1);
C.lights_fragment_maps+=`
#ifdef INDOOR
{
 vec3 cgN=normalize((vec4(normal,0.)*viewMatrix).xyz);vec3 cgR=reflect(normalize(vWP-uCam),cgN);
 irradiance=inIrr(vWP,cgN)+dynLight(vWP,cgN);radiance=inRad(vWP,cgR,material.roughness);
 #ifdef SSR
 if(uPrevOK>.5&&material.roughness<.4&&length(vWP-uCam)<14.){vec4 r=ssr(vWP,cgR,material.roughness);radiance=mix(radiance,r.rgb,r.a*.85);}
 #endif
}
#elif defined( CITY )
{
 vec3 cgN=normalize((vec4(normal,0.)*viewMatrix).xyz);
 vec3 cgV=normalize(vWP-uCam);
 float sv=skyVis(vWP,cgN);
 #ifdef CG_AO
  sv*=cgAO;
 #endif
 irradiance*=sv;
 vec3 cl=cityLight(vWP,cgN);
 irradiance+=cl;irradiance+=dynLight(vWP,cgN);
 #ifdef XIRR
  irradiance+=XIRR(vWP,cgN);
 #endif
 vec3 cgR=reflect(cgV,cgN);
 float sm=clamp(1.-material.roughness*1.3,0.,1.);
 radiance*=mix(sv,1.,sm*.6);
 radiance+=cl*.18*(1.-sm*.7);
 #ifdef SSR
 if(uPrevOK>.5&&material.roughness<.62){
  vec4 r=ssr(vWP,cgR,material.roughness);
  radiance=mix(radiance,r.rgb,r.a);
 }
 #endif
 #ifdef INP
 if(cgL.a>.5){irradiance=cgL.rgb*(.8+.24*cgN.y)+dynLight(vWP,cgN);radiance=cgL.rgb*.2;}
 #endif
 #ifdef USE_CLEARCOAT
  clearcoatRadiance*=mix(sv,1.,.55);
 #endif
}
#endif
`;
C.fog_fragment=`
#ifdef CITY
 gl_FragColor.rgb=applyFog(gl_FragColor.rgb,vWP);
#endif
`;
C.dithering_fragment+=`
#ifdef DYN
 gl_FragColor.a=DYN;
#endif
`;
export const PARS_V=`
varying vec3 vWP;
`;
export const NOISE=`
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
vec2 h22(vec2 p){vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.xx+p3.yz)*p3.zy);}
vec3 h32(vec2 p){vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yxz+33.33);return fract((p3.xxy+p3.yzz)*p3.zyx);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
export const PARS_F=`
varying vec3 vWP;
uniform float uTime,uFrame,uNight,uWet,uLit,uShadow,uPrevOK;uniform vec3 uSunDir,uSunCol,uFogA,uFogB,uGlow,uCSMt,uCam;uniform vec4 uFogD;
uniform vec4 uDL[6];uniform vec3 uDC[6];uniform sampler2D uSkyT,uL0,uL1,uPrev;uniform mat4 uCSM[3];uniform mat4 uPrevVP;uniform vec2 uRes;
`+NOISE+`
float skyVis(vec3 p,vec3 n){vec2 uv=(p.xz+n.xz*2.)/1280.+.5;vec4 s=texture2D(uSkyT,uv);vec2 e=smoothstep(vec2(.5),vec2(.47),abs(uv-.5));float h=clamp((p.y-s.b*50.)/(s.g*250.+2.),0.,1.);float v=mix(s.r,1.,h*h*(3.-2.*h));return mix(1.,v,e.x*e.y);}
vec3 cityLight(vec3 p,vec3 n){vec2 uv=(p.xz+n.xz*1.2)/1280.+.5;vec3 a=texture2D(uL0,uv).rgb,b=texture2D(uL1,uv).rgb;float g=texture2D(uSkyT,uv).b*50.;float h=p.y-g;
 float w0=exp(-max(h-2.,0.)*.13),w1=exp(-pow((h-15.)/15.,2.));const float e=4./1280.;
 vec3 lw=vec3(.3,.5,.2);float x1=dot(texture2D(uL0,uv+vec2(e,0)).rgb,lw),x0=dot(texture2D(uL0,uv-vec2(e,0)).rgb,lw),y1=dot(texture2D(uL0,uv+vec2(0,e)).rgb,lw),y0=dot(texture2D(uL0,uv-vec2(0,e)).rgb,lw);
 vec2 gr=vec2(x1-x0,y1-y0);float gl=length(gr);vec3 L=normalize(vec3(gr.x/(gl+1e-4),.55,gr.y/(gl+1e-4)));float k=clamp(gl/(x1+x0+y1+y0+1e-4)*6.,0.,1.);
 float nd=mix(.62+.2*n.y,max(dot(n,L),0.)*1.35+.12,k*.8);
 return (a*w0*nd+b*w1*(.7-.25*n.y))*uNight;}
vec3 dynLight(vec3 p,vec3 n){vec3 o=vec3(0.);for(int i=0;i<6;i++){vec3 c=uDC[i];if(c.x+c.y+c.z<.001)continue;vec3 d=uDL[i].xyz-p;float r=uDL[i].w;float l2=dot(d,d);float k=1./(1.+l2/(r*r));k*=k;o+=c*k*(max(dot(n,d)/sqrt(l2+.01),0.)*.85+.15);}return o;}
vec3 fogColor(vec3 V){float s=max(dot(V,uSunDir),0.);vec3 f=mix(uFogA,uFogB,pow(s,6.)*.8+pow(s,40.)*.4);return f;}
vec3 applyFog(vec3 c,vec3 p){vec3 V=p-uCam;float d=length(V);V/=d;float b=uFogD.y;float ey=exp(-max(uCam.y-14.,0.)*b);float k=V.y*b*d;float it=abs(k)>1e-3?(1.-exp(-k))/k:1.;float f=1.-exp(-uFogD.x*d*ey*it-uFogD.z*d);vec3 fc=fogColor(V)+uGlow*exp(-max(p.y-14.,0.)*.016);return mix(c,fc,clamp(f,0.,1.));}
#ifdef SSR
vec4 ssr(vec3 wp,vec3 R,float rough){
 float j=ign(gl_FragCoord.xy+uFrame*5.588);float t=.25+.5*j;float dt=.55;vec3 o=wp+R*.05;vec2 uv=vec2(0);float hit=0.;float pt=0.;
 for(int i=0;i<26;i++){vec3 q=o+R*t;vec4 c=uPrevVP*vec4(q,1.);if(c.w<.2)break;uv=c.xy/c.w*.5+.5;if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)break;float z=textureLod(uPrev,uv,0.).a;float dz=c.w-z;if(dz>0.&&dz<.6+t*.16){hit=1.;break;}pt=t;t+=dt;dt*=1.235;}
 if(hit<.5)return vec4(0);
 float a=pt,b=t;for(int i=0;i<5;i++){float m=.5*(a+b);vec4 c=uPrevVP*vec4(o+R*m,1.);vec2 u2=c.xy/c.w*.5+.5;float z=textureLod(uPrev,u2,0.).a;if(c.w>z){b=m;uv=u2;}else a=m;}
 vec2 e=smoothstep(vec2(.5),vec2(.4),abs(uv-.5));float lod=clamp(rough*9.*min(1.,.25+t*.05),0.,6.);
 vec3 col=min(textureLod(uPrev,uv,lod).rgb,vec3(14.));return vec4(col,e.x*e.y*(1.-smoothstep(.42,.62,rough))*smoothstep(170.,90.,t));}
#endif
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 2
`+'__CSM__'+`
#endif
`;
// 影の宣言 (shadowmap_pars_fragment) の後に置く必要があるので別に持つ
export const CSM=`
#ifdef CITY
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 2
float csmTap(sampler2DShadow m,vec3 c,float r,float ph){float s=0.;for(int i=0;i<8;i++){float a=float(i)*2.39996+ph,q=sqrt((float(i)+.5)/8.)*r;s+=texture(m,vec3(c.xy+vec2(cos(a),sin(a))*q,c.z));}return s*.125;}
float csmShadow(vec3 p,vec3 n){float ph=ign(gl_FragCoord.xy+uFrame*3.7)*6.2831;float ns=1.-abs(dot(n,uSunDir));
 vec3 c=(uCSM[0]*vec4(p+n*uCSMt.x*(1.+2.5*ns),1.)).xyz;vec2 q=abs(c.xy-.5);if(max(q.x,q.y)<.485)return csmTap(directionalShadowMap[0],vec3(c.xy,c.z-.0004),1.6/2048.,ph);
 c=(uCSM[1]*vec4(p+n*uCSMt.y*(1.+2.5*ns),1.)).xyz;q=abs(c.xy-.5);if(max(q.x,q.y)<.485)return csmTap(directionalShadowMap[1],vec3(c.xy,c.z-.0004),1.3/2048.,ph);
 c=(uCSM[2]*vec4(p+n*uCSMt.z*(1.+2.5*ns),1.)).xyz;q=abs(c.xy-.5);if(max(q.x,q.y)<.495&&c.z<1.)return csmTap(directionalShadowMap[2],vec3(c.xy,c.z-.0006),1.2/4096.,ph);
 return 1.;}
#endif
#endif
`;
const PF=PARS_F.replace(/#if defined\( USE_SHADOWMAP \)[^\n]*\n__CSM__\n#endif\n/,'');
C.shadowmap_pars_fragment+=CSM;
export function patch(m,h={}){m.defines={...(m.defines||{}),CITY:1,...(h.defines||{})};const key=h.key||Math.random().toString(36);m.customProgramCacheKey=()=>key+JSON.stringify(m.defines);
 m.onBeforeCompile=s=>{for(const k in G)s.uniforms[k]=G[k];for(const k in h.uniforms||{})s.uniforms[k]=h.uniforms[k];
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+PARS_V+(h.vPars||''))
   .replace('#include <beginnormal_vertex>',(h.vPre||'')+'\n#include <beginnormal_vertex>\n'+(h.vNormal||''))
   .replace('#include <begin_vertex>','#include <begin_vertex>\n'+(h.vert||''))
   .replace('#include <worldpos_vertex>',`vec4 worldPosition=vec4(transformed,1.);
#ifdef USE_INSTANCING
 worldPosition=instanceMatrix*worldPosition;
#endif
 worldPosition=modelMatrix*worldPosition;vWP=worldPosition.xyz;`+(h.vPost||''));
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+PF+(h.fPars||''))
   .replace('#include <map_fragment>',h.map!==undefined?h.map:'#include <map_fragment>')
   .replace('#include <roughnessmap_fragment>',(h.rough!==undefined?'float roughnessFactor=roughness;'+h.rough:'#include <roughnessmap_fragment>'))
   .replace('#include <metalnessmap_fragment>',(h.metal!==undefined?'float metalnessFactor=metalness;'+h.metal:'#include <metalnessmap_fragment>'))
   .replace('#include <normal_fragment_maps>',h.normal!==undefined?h.normal:'#include <normal_fragment_maps>')
   .replace('#include <emissivemap_fragment>',h.emis!==undefined?h.emis:'#include <emissivemap_fragment>');
  // 周りの光を写し取るときだけ、強い小さな灯り (クレーンの赤い灯など) を抑える。そのままだと街全体がその色に染まる
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',(h.post||'')+'\nif(uPrevOK<.5){float mx=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));outgoingLight*=min(1.,2.5/max(mx,1e-3));}\n#include <opaque_fragment>');
  if(h.mod)h.mod(s);
 };return m;}
export const std=(p,h)=>patch(new THREE.MeshStandardMaterial(p),h);
// 影用: 頂点の動きだけ同じにする
export function depthMat(h={},p={}){const m=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,...p});const key='d'+(h.key||Math.random());m.customProgramCacheKey=()=>key;m.onBeforeCompile=s=>{for(const k in G)s.uniforms[k]=G[k];for(const k in h.uniforms||{})s.uniforms[k]=h.uniforms[k];s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+(h.vPars||'')).replace('#include <begin_vertex>','#include <begin_vertex>\n'+(h.vPre||'')+(h.vert||''));if(h.fPars||h.fMain){s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+(h.fPars||'')).replace('#include <map_fragment>',h.fMain||'');}};return m;}
