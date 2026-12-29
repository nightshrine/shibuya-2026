// 橋・高架・デッキの「中身が詰まっている所」。見えている壁と当たり判定をそろえる (ゲームと tools/cargraph.mjs の両方で使う)
// 国のデータで、地面から屋根までの箱として入っている橋を直す
export function fixBridges(B){B[30].p=B[30].p.filter(p=>{for(let i=2;i<p.length;i+=3)if(p[i]>18.6)return false;return true;});
 B[35].p=[];// 駅とマークシティをつなぐ連絡通路。建物のデータ (887 番) と同じ物で、こちらは下の道路までふさぐ箱だった
 for(const p of B[34].p)for(let i=1;i<p.length;i+=3)if(p[i]<20)p[i]=26.1;// 銀座線の高架: 西側の歩道をふさぐ箱を、桁の高さまで上げる
 return B;}
// 点が橋の中にあるか: 真上にある面の「上向き - 下向き」が正なら中
export function solidBridges(B,R=640){const N=R*2,T=[],lo=new Int16Array(N*N).fill(32767),hi=new Int16Array(N*N).fill(-32768),H=new Map();
 B.forEach((b,bi)=>{for(const p of b.p){const n=p.length/3;for(let i=1;i+1<n;i++){const a=0,c=i*3,d=i*3+3;const ax=p[a],ay=p[a+1],az=p[a+2],bx=p[c]-ax,by=p[c+1]-ay,bz=p[c+2]-az,cx=p[d]-ax,cy=p[d+1]-ay,cz=p[d+2]-az;const D=bx*cz-bz*cx;if(Math.abs(D)<.002)continue;const gx=(by*cz-bz*cy)/D,gz=(bx*cy-by*cx)/D;const id=T.push([ax,ay,az,bx,bz,cx,cz,D,gx,gz,D<0?1:-1,bi])-1;
   const x0=ax+Math.min(0,bx,cx),x1=ax+Math.max(0,bx,cx),z0=az+Math.min(0,bz,cz),z1=az+Math.max(0,bz,cz),y0=ay+Math.min(0,by,cy),y1=ay+Math.max(0,by,cy);
   for(let j=Math.max(0,Math.floor(z0+R));j<=Math.min(N-1,z1+R);j++)for(let k=Math.max(0,Math.floor(x0+R));k<=Math.min(N-1,x1+R);k++){const q=j*N+k;if(y0*100<lo[q])lo[q]=y0*100;if(y1*100>hi[q])hi[q]=y1*100;}
   for(let j=Math.floor((z0+R)/4);j<=(z1+R)/4;j++)for(let k=Math.floor((x0+R)/4);k<=(x1+R)/4;k++){const q=j*4096+k;let s=H.get(q);if(!s)H.set(q,s=[]);s.push(id);}}}});
 return(x,y,z,off)=>{const k=Math.floor(x+R),j=Math.floor(z+R);if(k<0||j<0||k>=N||j>=N)return false;const q=j*N+k;if(y*100<lo[q]||y*100>hi[q])return false;let s=0;for(const id of H.get(Math.floor((z+R)/4)*4096+Math.floor((x+R)/4))||[]){const t=T[id];if(off&&off[t[11]])continue;const dx=x-t[0],dz=z-t[2],u=(dx*t[6]-dz*t[5])/t[7],v=(t[3]*dz-t[4]*dx)/t[7];if(u<0||v<0||u+v>1)continue;if(t[1]+dx*t[8]+dz*t[9]>y)s+=t[10];}return s>0;};}
