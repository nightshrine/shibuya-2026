// OpenStreetMap の店・会社を、建物と階に割り当てる
import fs from 'fs';import zlib from 'zlib';import {toX,toZ,area2} from './geo.mjs';import {createCanvas,GlobalFonts} from '@napi-rs/canvas';
const S='./';const city=JSON.parse(zlib.gunzipSync(fs.readFileSync(S+'game/site/data/city.json.gz')));const ids=JSON.parse(fs.readFileSync(S+'work/ids2.json'));const fac=JSON.parse(fs.readFileSync(S+'work/facade.json'));const E=JSON.parse(fs.readFileSync(S+'research/poi.json')).elements;
if(ids.length!==city.b.length)throw 1;
const un=r=>{const o=[];for(let i=0;i<r.length;i+=2)o.push([r[i]/100,r[i+1]/100]);return o;};
const inP=(p,x,z)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
const dSeg=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1];const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz+1e-9)));return Math.hypot(a[0]+dx*t-x,a[1]+dz*t-z);};
const B=city.b.map((b,i)=>{const ps=b.p.map(p=>un(p.r[0]));let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,A=0,h=0;for(const p of ps){A+=Math.abs(area2(p));for(const q of p){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1]);}}for(const p of b.p)h=Math.max(h,(p.t-b.b)/100);return{i,ps,x0,x1,z0,z1,A,h,st:b.s,u:b.u,n:b.n,k:b.k,t:[]};});
const find=(x,z,R)=>{let best=null,bd=R;for(const b of B){if(x<b.x0-R||x>b.x1+R||z<b.z0-R||z>b.z1+R)continue;for(const p of b.ps){if(inP(p,x,z))return b;for(let i=0;i<p.length;i++){const d=dSeg(x,z,p[i],p[(i+1)%p.length]);if(d<bd){bd=d;best=b;}}}}return best;};
// ---- 種類
const CAT={conv:'convenience supermarket chemist variety_store general lottery ticket greengrocer alcohol deli confectionery bakery pastry chocolate florist pet hardware fishing stationery copyshop printing bicycle outdoor sports dry_cleaning laundry tea coffee houseware medical_supply department_store mall',cloth:'clothes shoes fashion_accessories bag boutique tailor jewelry watches optician perfumery cosmetics second_hand collector furniture gift model',media:'books music musical_instrument video video_games games toys anime hobby electronics computer photo trade rental',serv:'mobile_phone hairdresser beauty massage pawnbroker travel_agency estate_agent repair car yes'};const shopCat={};for(const k in CAT)for(const v of CAT[k].split(' '))shopCat[v]=k;
const amen={restaurant:'food',fast_food:'fast',cafe:'cafe',bar:'bar',pub:'bar',nightclub:'play',karaoke_box:'play',cinema:'play',theatre:'play',studio:'play',internet_cafe:'play',bank:'bank',pharmacy:'conv',car_rental:'serv'};
const offOK=new Set('company it coworking advertising_agency insurance estate_agent consulting yes courier'.split(' '));
const C=['conv','cloth','media','serv','food','fast','cafe','bar','play','bank','off'];
const NG=/法律|弁護士|司法書士|行政書士|税理士|会計事務所|探偵|クリニック|医院|歯科|眼科|外科|病院|診療|皮膚科|整骨|整体院|鍼灸|教会|神社|寺$|不動尊|稲荷|宗教|家庭連合|協会|組合|交番|警察|消防|税務|労働|年金|ハローワーク|区役所|学校|高校|中学|保育|幼稚|大使館|政党|党本部|トイレ|駐車|喫煙|エージェンシー|風俗|ヌード|ストリップ|ソープ|ヘルス|アダルト|個室|DVD|テレクラ|ガールズ|キャバ|ホスト|Love|LOVE HOTEL|センター3rd|空き/i;
const clean=s=>{s=s.normalize('NFKC').replace(/[\s　]+/g,' ').trim();s=s.replace(/^(株式会社|有限会社|合同会社)\s*|\s*(株式会社|有限会社|合同会社)$|,?\s*(Co\.?,?\s*Ltd\.?|Inc\.?|co\.,ltd\.)$/gi,'').trim();
 s=s.replace(/[ 　]*[(（][^)）]*[)）]\s*/g,' ').trim();
 // 店名だけにする (支店名は落とす)
 const m=s.replace(/\s*(渋谷|澁谷|道玄坂|宮益坂|神南|宇田川|センター街|桜丘|公園通り|宮下公園|文化村|松濤|ヒカリエ|マークシティ|東急|東京|スクランブル|パルコ|公園|ハチ公|円山|百軒|公会堂|並木橋|明治通り|青山|神宮前|Shibuya)[^\s]{0,14}(店|館)$/,'');if(m.trim().length>1)s=m.trim();
 const w=s.split(' ');if([...s].length>16&&w.length>1&&/[^\x00-\x7f]/.test(s)){let t='';for(const q of w){if([...(t+q)].length>14)break;t+=(t?' ':'')+q;}if(t.length>1)s=t;}return s;};
const floor=t=>{const f=t['addr:floor']||t['addr:level'];if(f){const m=/^(B)?(\d+)/i.exec(f.trim());if(m)return m[1]?-+m[2]:+m[2];}const l=t.level;if(l!=null){const m=/^-?\d+/.exec(l);if(m){const v=+m[0];return v<0?v:v+1;}}return null;};
let skip=0,far=0;const seen=new Set();
for(const e of E){const t=e.tags;if(!t.name)continue;let c=null;if(t.shop&&t.shop!=='vacant'&&t.shop!=='money_lender'&&t.shop!=='bookmaker')c=shopCat[t.shop];else if(t.amenity)c=amen[t.amenity];else if(t.office&&offOK.has(t.office))c='off';if(!c||NG.test(t.name)){skip++;continue;}
 if(t.building&&(t.shop==='mall'||t.shop==='department_store'))continue;const la=e.lat??e.center?.lat,lo=e.lon??e.center?.lon;const x=toX(lo),z=toZ(la);if(Math.max(Math.abs(x),Math.abs(z))>630)continue;const n=clean(t.name);if(/^三千里薬/.test(n)||n==='ハンズ'&&x<0)continue;/* 閉店 */if(n.length<1||[...n].length>26){skip++;continue;}const b=find(x,z,9);if(!b){far++;continue;}const f=floor(t);const key=b.i+n;if(seen.has(key))continue;seen.add(key);b.t.push({n,c,f,x,z,sh:t.shop});}
// ---- 建物名 (目印になるもの、商業・業務の建物だけ)
const resid=/マンション|ハイツ|コーポ|レジデンス|ハウス|プラウド|メゾン|パーク(コート|アクシス|ホームズ)|シャト|ヴィラ|Villa|住宅|寮|アパート|フラット|松濤|セザール|コート|ライオンズ|リージェンシー|ホテル|HOTEL$|Hotel|児童|保育|老人|郵便|学校|会館|神社|寺|不動|交番|警察|消防|署|役所|公園地|医院|眼科|研究所|大学|研修|組合|デッキ|駅|号館|コア$|薬局/;
const LM={'渋谷Parco':'渋谷PARCO','渋谷 PARCO':'渋谷PARCO','渋谷パルコ':'渋谷PARCO','Q-FRONT':'QFRONT','Shibuya 109':'SHIBUYA 109','渋谷ヒカリエ':'渋谷ヒカリエ','マークシティ':'SHIBUYA MARK CITY','セルリアンタワー東急ホテル':'CERULEAN TOWER','渋谷ストリーム':'SHIBUYA STREAM'};
let nb=0;for(const e of E){const t=e.tags;if(!t.building||!t.name)continue;const la=e.center?.lat??e.lat,lo=e.center?.lon??e.lon;const x=toX(lo),z=toZ(la);if(Math.max(Math.abs(x),Math.abs(z))>620)continue;const b=find(x,z,3);if(!b||b.k)continue;const nm=clean(t.name);if((resid.test(t.name)&&!/セルリアン|インディゴ|エクセル|R-25/.test(t.name))||NG.test(t.name))continue;if(/^[一-龥々]{2,4}(第?\d*)?(ビル|ビルディング)$/.test(nm)&&!/渋谷|宮益|道玄|神南|宇田川/.test(nm))continue;if([...nm].length>18||nm==='渋谷'||nm==='東急'||nm.length<2)continue;if(b.bn&&b.bnA>=1)continue;b.bn=LM[nm]||nm;b.bnA=1;nb++;}
for(const b of B)if(b.n){if(LM[b.n])b.bn=LM[b.n];}
for(const b of B)if(String(ids[b.i]).startsWith('now:'))b.bn=b.n;
if(B[384].bn==='西武')B[384].bn='渋谷ロフト';else throw '西武の番号が変わった';B[222].bn=null;
// ---- 階を決める
const r01=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s);};
const G1={conv:9,fast:8,cafe:6,bank:7,cloth:6,media:4,serv:3,food:4,bar:1,play:2,off:-3};let out={},tot=0,flo={};
for(const b of B){const nf=b.st>0&&b.st<200?b.st:Math.max(1,Math.round((b.h-1)/3.7));b.nf=nf;for(const t of b.t){if(t.f!=null&&t.f>nf)t.f=b.t.length>1&&nf>1?null:nf;}
 const cap=Math.max(1,Math.min(10,Math.round(Math.sqrt(b.A)/6)));let g=b.t.filter(t=>t.f===1).length;const free=b.t.filter(t=>t.f==null).sort((p,q)=>G1[q.c]-G1[p.c]||(p.n<q.n?-1:1));const cnt={};for(const t of b.t)if(t.f!=null)cnt[t.f]=(cnt[t.f]||0)+1;
 for(const t of free){if(g<cap&&t.c!=='off'){t.f=1;g++;continue;}let f=2,best=1e9,bf=2;for(f=t.c==='bar'&&b.A<400?-1:2;f<=nf;f++){if(f===0||f===1)continue;const v=(cnt[f]||0)+Math.abs(f-2)*.12+(t.c==='off'?-.08*f:0);if(v<best){best=v;bf=f;}}t.f=nf>1?bf:1;cnt[t.f]=(cnt[t.f]||0)+1;}
 for(const t of b.t){tot++;flo[t.f]=(flo[t.f]||0)+1;}}
// ---- 文字の一覧画像 (横書き・縦書き、白黒 1 枚ずつ)
GlobalFonts.registerFromPath(S+'raw/fonts/NotoSansJP%5Bwght%5D.ttf','noto');
const names=[...new Set([...B.flatMap(b=>b.t.map(t=>t.n)),...B.filter(b=>b.bn).map(b=>b.bn)])];const W=4096,PX=36,ROW=44,T=8192;const mk=(w,h)=>{const c=createCanvas(w,h),g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font=`800 ${PX}px noto`;g.textBaseline='alphabetic';return[c,g];};
const[ch,gh]=mk(W,T),[cv,gv]=mk(T,W);const RH=[],RV=[];let UH=0,UV=0;
{const m=names.map((n,i)=>[i,Math.min(1400,Math.ceil(gh.measureText(n).width))]).sort((a,b)=>b[1]-a[1]);const rows=[];for(const[i,w]of m){let r=rows.find(r=>r.x+w+10<=W);if(!r){r={x:4,y:rows.length*ROW};rows.push(r);}if(r.y+ROW>T)throw 'h full '+rows.length;gh.fillText(names[i],r.x,r.y+34);RH[i]=[r.x,r.y+3,w,40];r.x+=w+10;}UH=Math.ceil(rows.length*ROW/256)*256;console.log('横',UH);}
const rot=/[ー~〜\-–—―()「」『』【】\[\]…=:|]/,small=/[ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ、。]/;
const vl=n=>{let y=0;const o=[];for(const q of n.match(/[\x21-\x7eÀ-ÿ'’&. ]+|[^\x21-\x7eÀ-ÿ'’&. ]/gu)||[]){if(/^[\x20-\x7eÀ-ÿ’]+$/.test(q)){const s=q.trim();if(!s){y+=14;continue;}if(s.length<=2&&/^[A-Z0-9]+$/.test(s)){o.push([s,'t',y]);y+=PX;}else{const w=gv.measureText(s).width;o.push([s,'r',y]);y+=w+6;}}else{o.push([q,rot.test(q)?'c':small.test(q)?'s':'n',y]);y+=PX*1.02;}}return[o,Math.ceil(y)];};
{const L=names.map((n,i)=>[i,...vl(n)]).sort((a,b)=>b[2]-a[2]);const cols=[];for(const[i,o,h0]of L){const h=Math.min(h0,1400);let c=cols.find(c=>c.y+h+10<=W);if(!c){c={y:4,x:cols.length*ROW};cols.push(c);}if(c.x+ROW>T)throw 'v full '+cols.length;const cx=c.x+ROW/2;for(const[s,k,y]of o){if(y>1390)break;gv.save();if(k==='r'){gv.translate(cx-14,c.y+y+2);gv.rotate(Math.PI/2);gv.fillText(s,0,0);}else if(k==='c'){gv.translate(cx,c.y+y+PX/2);gv.rotate(Math.PI/2);gv.textAlign='center';gv.fillText(s,0,14);}else{gv.textAlign='center';gv.fillText(s,cx+(k==='s'?4:0),c.y+y+33-(k==='s'?4:0),PX+4);}gv.restore();}RV[i]=[c.x+3,c.y,40,h];c.y+=h+10;}UV=Math.ceil(cols.length*ROW/256)*256;console.log('縦',UV);}
const sharp=(await import('sharp')).default;for(const[c,n,w,h]of[[ch,'nameh',W,UH],[cv,'namev',UV,W]]){const f=S+`game/site/tex/${n}.webp`;await sharp(c.toBuffer('image/png')).extract({left:0,top:0,width:w,height:h}).grayscale().webp({quality:72}).toFile(f);console.log(n,(fs.statSync(f).size/1e6).toFixed(2)+'MB');}
// ---- 外壁の色・型
const ix=new Map(names.map((n,i)=>[n,i]));let nw=0;const bo=B.map(b=>{const o={};const f=ids[b.i]&&fac[ids[b.i]];if(f?.w){o.w=f.w.map(v=>Math.min(255,v));o.g=f.g.map(v=>Math.min(255,v));o.q=[Math.round(f.sd),Math.round(f.rr*100),Math.round(f.rc*100),Math.round(f.ac*100),f.m];nw++;}if(f?.r)o.r=f.r.map(v=>Math.min(255,v));if(b.bn)o.n=ix.get(b.bn);if(b.t.length)o.t=b.t.sort((p,q)=>p.f-q.f).flatMap(t=>[ix.get(t.n),C.indexOf(t.c),t.f,Math.round(t.x*10),Math.round(t.z*10)]);return o;});
fs.writeFileSync(S+'game/site/data/shops.json.gz',zlib.gzipSync(Buffer.from(JSON.stringify({c:C,hs:UH,vs:UV,n:names,h:RH.flat(),v:RV.flat(),b:bo})),{level:9}));
console.log('割当',tot,'建物',B.filter(b=>b.t.length).length,'名前',names.length,'建物名',nb,'除外',skip,'建物が遠い',far,'色',nw,'階',JSON.stringify(flo),(fs.statSync(S+'game/site/data/shops.json.gz').size/1e3).toFixed(0)+'KB');
fs.writeFileSync(S+'work/names.txt',B.filter(b=>b.t.length||b.bn).map(b=>`${b.bn||'-'} (${b.nf}F ${b.A|0}m2 ${(b.x0+b.x1)/2|0},${(b.z0+b.z1)/2|0}): `+b.t.map(t=>t.f+'F '+t.n+'/'+t.c).join(', ')).join('\n'));
