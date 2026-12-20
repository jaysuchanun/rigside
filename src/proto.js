/* FM9 SysEx codec. Pure functions: no DOM, no I/O. */
const MODEL=0x12, WIRE_MAX=65534;
const cks=b=>b.reduce((a,x)=>a^x,0)&0x7f;
const e14=n=>[n&127,(n>>7)&127], d14=(a,b)=>a|(b<<7);
function frame(fn,p=[]){const b=[0xF0,0,1,0x74,MODEL,fn,...p];return [...b,cks(b),0xF7]}
function f32s(v){const u=new Uint32Array(new Float32Array([v]).buffer)[0];return [0,7,14,21,28].map(s=>(u>>>s)&127)}
const sub=(s,eid,pid,val5)=>frame(1,[s,0,...e14(eid),...e14(pid),...val5,0,0,0,0]);
const Cmd={
  firmware:()=>frame(0x08),
  presetName:n=>frame(0x0D,n==null?[127,127]:e14(n)),
  scene:n=>frame(0x0C,[n==null?127:n]),
  sceneName:n=>frame(0x0E,[n]),
  status:()=>frame(0x13),
  tempo:n=>frame(0x14,n==null?[127,127]:e14(n)),
  tap:()=>frame(0x10),
  tuner:on=>frame(0x11,[on?1:0]),
  looper:n=>frame(0x0F,[n==null?127:n]),
  bypass:(id,b)=>frame(0x0A,[...e14(id),b?1:0]),
  channel:(id,c)=>frame(0x0B,[...e14(id),c]),
  readBlock:id=>frame(0x1F,e14(id)),
  grid:()=>frame(1,[0x2E,...Array(14).fill(0)]),
  setKnob:(id,pid,norm)=>sub(0x52,id,pid,f32s(Math.min(1,Math.max(0,norm)))),
  setList:(id,pid,ord)=>sub(0x09,id,pid,f32s(ord)),
  /* Read-only: the text the FM9 shows for one value of a control */
  valueText:(id,pid,v)=>frame(1,[0x1F,0,...e14(id),...e14(pid),...e14(v),0,0,0,0,0,0,0]),
  /* Read-only: one control's stored value */
  rawValue:(id,pid)=>frame(1,[0x1B,0,...e14(id),...e14(pid),0,0,0,0,0,0,0,0,0]),
  loadPreset:n=>frame(1,[0x27,0,0,0,0,0,...e14(n),0,0,0,0,0,0,0]),
  storePreset:n=>frame(1,[0x26,0,0,0,0,0,...e14(n),0,0,0,0,0,0,0]),
};
const bits=(d,b,n)=>{let v=0;for(let i=b;i<b+n;i++)v=v*2+(((d[(i/7)|0]||0)>>(6-i%7))&1);return v};
const text=b=>{let s='';for(const c of b){if(!c)break;s+=String.fromCharCode(c)}return s.trim()};
function parse(m){
  if(m.length<8||m[0]!==0xF0||m[1]!==0||m[2]!==1||m[3]!==0x74||m[4]!==MODEL||m[m.length-1]!==0xF7)return null;
  if(cks(m.slice(0,-2))!==m[m.length-2])return null;
  const fn=m[5],p=m.slice(6,-2);
  switch(fn){
    case 0x08:return{t:'firmware',major:p[0],minor:p[1]};
    case 0x0A:return{t:'bypass',id:d14(p[0],p[1]),bypassed:!!p[2]};
    case 0x0B:return{t:'channel',id:d14(p[0],p[1]),channel:p[2]};
    case 0x0C:return{t:'scene',scene:p[0]};
    case 0x0D:return{t:'preset',num:d14(p[0],p[1]),name:text(p.slice(2))};
    case 0x0E:return{t:'sceneName',scene:p[0],name:text(p.slice(1))};
    case 0x0F:return{t:'looper',state:p[0]};
    case 0x14:return{t:'tempo',bpm:d14(p[0],p[1])};
    case 0x13:{const l=[];for(let i=0;i+2<p.length;i+=3)l.push({id:d14(p[i],p[i+1]),bypassed:!!(p[i+2]&1),channel:(p[i+2]>>1)&7,channels:(p[i+2]>>4)&7});return{t:'status',list:l}}
    case 0x74:return{t:'head',id:d14(p[0],p[1]),count:d14(p[2],p[3])};
    case 0x75:{const v=[];for(let i=2;i+2<p.length;i+=3)v.push((p[i]|p[i+1]<<7|p[i+2]<<14)&0xffff);return{t:'body',values:v}}
    case 0x76:return{t:'end'};
    case 0x64:return{t:'result',fn:p[0],code:p[1]};
    case 0x01:{
      if(p[0]===0x2E&&m.length>700)return{t:'grid',cells:parseGrid(m)};
      if(p[0]===0x1B&&p.length>=9)return{t:'raw',id:d14(p[2],p[3]),pid:d14(p[4],p[5]),value:(p[6]|p[7]<<7|p[8]<<14)&0xffff};
      if(p[0]===0x1F&&p.length>=15){const n=d14(p[13],p[14]),s=p.slice(15),o=[];for(let i=0;i<n&&(i+1)*8<=s.length*7;i++)o.push(bits(s,i*8,8));return{t:'text',id:d14(p[2],p[3]),pid:d14(p[4],p[5]),text:text(o)}}
      if((p[0]===0x52||p[0]===0x09)&&p.length>=11)return{t:'echo',id:d14(p[2],p[3]),pid:d14(p[4],p[5])};
    }
  }
  return{t:'other',fn};
}
/* 14 columns x 6 rows, one 32-bit cell each, packed into 7-bit bytes */
function parseGrid(m){
  const g=m.slice(362),cells=[];
  for(let c=0;c<14;c++)for(let r=0;r<6;r++){
    const b=42+c*192+r*32,id=Math.floor(bits(g,b,12)/2),type=bits(g,b+12,8),cable=bits(g,b+20,8);
    if(!id&&type!==8)continue;
    const from=[];for(let s=0;s<6;s++)if(cable>>(s+1)&1)from.push(s);
    cells.push({c,r,id:type===8?null:id,shunt:type===8,from});
  }
  return cells;
}
/* Parameter rows: [pid,label,1,enumIndex] or [pid,label,0,min,max,typecode,log,literal] */
const P={
  isList:p=>p[2]===1,
  toDisplay(p,raw){const[,,,min,max,,log,lit]=p;
    if(lit){const v=min<0&&raw>32767?raw-65536:raw;return Math.min(max,Math.max(min,v))}
    const f=Math.min(1,raw/WIRE_MAX);return log?min*Math.pow(max/min,f):min+f*(max-min)},
  toNorm(p,v){const[,,,min,max,,log]=p;v=Math.min(max,Math.max(min,v));return log?Math.log(v/min)/Math.log(max/min):(v-min)/(max-min)},
  toRaw(p,v){return p[7]?(Math.round(v)&0xffff):Math.round(this.toNorm(p,v)*WIRE_MAX)},
  unit:p=>['','dB','Hz','s','ms','%','°','%','pF','%','%'][(p[5]>>8)&15]||((p[5]&0xff)===0x91?'%':''),
  format(p,v){let u=this.unit(p),d=Math.min(3,p[5]&15);if(p[7])d=0;
    if(u==='Hz'&&v>=1000)return(v/1000).toFixed(2)+' kHz';
    if(u==='ms'&&v>=1000)return(v/1000).toFixed(2)+' s';
    if(u==='%')d=1;if(u==='Hz'&&p[5]!==0x231)d=v<10?2:v<100?1:0;if(u==='ms')d=v<100?1:0;
    const s=v.toFixed(d);return(Number(s)===0?s.replace('-',''):s)+(u?(u==='%'||u==='°'?u:' '+u):'')}
};
/* The NAM block's EQ sliders (controls 23 up) sit at different frequencies for each EQ Type; 5 Band uses only the first five. */
const NAM_EQ=[['80 Hz','160 Hz','320 Hz','640 Hz','1.25 kHz','2.5 kHz','5 kHz','10 kHz'],['80 Hz','240 Hz','750 Hz','2.2 kHz','6.6 kHz']];
const namParams=(ps,eqType)=>{const f=NAM_EQ[eqType]||NAM_EQ[0];return ps.filter(p=>p[0]<23||p[0]>30||f[p[0]-23]).map(p=>p[0]<23||p[0]>30?p:[p[0],'EQ '+f[p[0]-23],...p.slice(2)])};
const BLOCK_BY_ID={};CATALOG.blocks.forEach(([fam,first,n,name,short])=>{for(let i=0;i<n;i++)BLOCK_BY_ID[first+i]={id:first+i,fam,name:n>1?`${name} ${i+1}`:name,short,inst:i+1}});
const blockInfo=id=>BLOCK_BY_ID[id]||{id,fam:null,name:`Block ${id}`,short:`#${id}`,inst:1};
