import fs from 'fs';import zlib from 'zlib';const R='./',W=R+'work/',O=R+'game/site/data/';const cpu=fs.readFileSync(W+'cpu.bin');
const net=JSON.parse(fs.readFileSync(W+'net.json'));
const gz=(n,b)=>{const z=zlib.gzipSync(b,{level:9});fs.writeFileSync(O+n+'.gz',z);console.log(n,(b.length/1e6).toFixed(2),'→',(z.length/1e6).toFixed(2),'MB');};
gz('net.json',Buffer.from(JSON.stringify(net)));
const dem=new Float32Array(fs.readFileSync(W+'dem2.bin').buffer.slice(0));gz('dem.bin',Buffer.from(Uint16Array.from(dem,v=>Math.round(v*200)).buffer));
gz('cpu.bin',cpu);const sv=new Float32Array(fs.readFileSync(W+'slab_v.bin').buffer.slice(0));gz('slab_v.bin',Buffer.from(Int16Array.from(sv,(v,i)=>i%4===1?Math.round(v*200):i%4===3?v:Math.round(v*40)).buffer));gz('slab_i.bin',fs.readFileSync(W+'slab_i.bin'));
const f2=f=>new Float32Array(fs.readFileSync(W+f).buffer.slice(0));gz('side.bin',Buffer.from(Int16Array.from(f2('side.bin'),v=>Math.round(v*40)).buffer));gz('marks.bin',Buffer.from(Int16Array.from(f2('marks.bin'),(v,i)=>i%6===5?v:i%6===4?Math.round(v*100):Math.round(v*40)).buffer));
