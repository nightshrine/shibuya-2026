import fs from 'fs';
export const lat0=35.6595, lon0=139.7005;
const r=lat0*Math.PI/180;
export const mLat=111132.954-559.822*Math.cos(2*r)+1.175*Math.cos(4*r);
export const mLon=111412.84*Math.cos(r)-93.5*Math.cos(3*r);
export const toX=lon=>(lon-lon0)*mLon, toZ=lat=>-(lat-lat0)*mLat;
export const RAW='./work/raw';
export function parsePos(s){const a=s.trim().split(/\s+/);const o=[];for(let i=0;i+2<a.length;i+=3)o.push([toX(+a[i+1]),+a[i+2],toZ(+a[i])]);return o;}
export function* polys(s){ // yields {ext:[[x,y,z]..], holes:[]}
  const re=/<gml:Polygon[^>]*>([\s\S]*?)<\/gml:Polygon>/g;let m;
  while((m=re.exec(s))){const b=m[1];const ex=/<gml:exterior>[\s\S]*?<gml:posList[^>]*>([^<]*)</.exec(b);if(!ex)continue;const holes=[];const hr=/<gml:interior>[\s\S]*?<gml:posList[^>]*>([^<]*)</g;let h;while((h=hr.exec(b)))holes.push(open(parsePos(h[1])));yield{ext:open(parsePos(ex[1])),holes};}
}
function open(p){const a=p[0],b=p[p.length-1];if(p.length>1&&Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<1e-4)p.pop();return p;}
export function area2(p){let s=0;for(let i=0,n=p.length;i<n;i++){const a=p[i],b=p[(i+1)%n];s+=a[0]*b[1]-b[0]*a[1];}return s/2;}
export const read=f=>fs.readFileSync(f,'latin1');
export const readU=f=>fs.readFileSync(f,'utf8');
export function* blocks(s,tag){const o='<'+tag+' ',c='</'+tag+'>';let i=0;while((i=s.indexOf(o,i))>=0){const e=s.indexOf(c,i);yield s.slice(i,e);i=e;}}
