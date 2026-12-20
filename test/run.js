/* Checks message building, value conversion and a full round trip with the simulator. */
const fs=require('fs'),path=require('path'),assert=require('assert');const S=f=>fs.readFileSync(path.join(__dirname,'../src',f),'utf8');
const X=new Function('window','navigator','document','localStorage',S('catalog.js')+S('proto.js')+S('sim.js')+S('device.js')+';return{CATALOG,parse,Cmd,P,Device,blockInfo,frame,Simulator,Transports}')({}, {}, {hidden:false}, {getItem:()=>null,setItem(){}});
const hex=a=>a.map(x=>x.toString(16).padStart(2,'0')).join(' ').toUpperCase();
let n=0;const ok=(d,f)=>{f();n++;console.log('ok  '+d)};
const row=(f,p)=>X.CATALOG.params[f].find(r=>r[0]===p);
ok('request bytes equal the frames the FM9 answered',()=>{assert.equal(hex(X.Cmd.status()),'F0 00 01 74 12 13 04 F7');assert.equal(hex(X.Cmd.scene()),'F0 00 01 74 12 0C 7F 64 F7');assert.equal(hex(X.Cmd.presetName()),'F0 00 01 74 12 0D 7F 7F 1A F7')});
ok('every control converts display -> wire -> display',()=>{for(const f in X.CATALOG.params)for(const p of X.CATALOG.params[f])if(!p[2])for(const t of[0,.25,.5,1]){const v=p[7]?Math.round(p[3]+t*(p[4]-p[3])):p[6]?p[3]*Math.pow(p[4]/p[3],t):p[3]+t*(p[4]-p[3]);assert(Math.abs(X.P.toDisplay(p,X.P.toRaw(p,v))-v)<=Math.abs(p[4]-p[3])*1e-3+1e-9,f+' '+p)}});
(async()=>{const d=new X.Device(()=>{});const w=ms=>new Promise(r=>setTimeout(r,ms));await d.connect('demo');await w(900);
  ok('simulator: connects, names preset, lists blocks and cells',()=>{assert(d.online);assert.equal(d.preset.name,'Glass Harbour');assert.equal(d.blocks.size,10);assert.equal(d.grid.length,10)});
  d.open=58;d.read(58);await w(300);d.setKnob(58,row('DISTORT',11),7.3);d.setBypass(66,true);await w(2300);
  ok('simulator: knob and bypass survive a read-back',()=>{assert.equal(X.P.toDisplay(row('DISTORT',11),d.raw(58,11)).toFixed(2),'7.30');assert.equal(d.blocks.get(66).bypassed,true)});
  d.setChannel(58,2);d.setList(58,10,42);await w(2600);
  ok('simulator: channel and type change',()=>{assert.equal(d.blocks.get(58).channel,2);assert.equal(d.raw(58,10),42)});
  ok('NAM: every control the FM9 13.00 reports is listed once, and gain goes out on 11',()=>{assert.deepEqual(X.CATALOG.params.NAM.map(p=>p[0]).sort((a,b)=>a-b),[1,2,11,12,13,14,15,16,17,18,19,20,23,24,25,26,27,28,29,30,31]);
    const g=row('NAM',11),m=X.Cmd.setKnob(206,11,X.P.toNorm(g,0));assert.deepEqual(m.slice(8,12),[206&127,1,11,0]);assert.equal(X.P.format(g,X.P.toDisplay(g,X.P.toRaw(g,-6))),'-6.00 dB')});
  d.load(3);await w(1200);ok('simulator: preset change',()=>assert.equal(d.preset.name,'Copper Lead'));
  console.log(n+' checks passed');process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
