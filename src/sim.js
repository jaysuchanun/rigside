/* A pretend FM9 that speaks the same SysEx, for demo mode and tests. */
class Simulator{
  constructor(rx){this.rx=rx;this.num=0;this.scene=0;this.bpm=120;this.store={};
    this.names=['Glass Harbour','Brick Lane Crunch','Slow Tide','Copper Lead','Night Bus Clean','Wide Open Fifths'];
    this.sceneNames=['Clean','Edge','Crunch','Rhythm','Lead','Ambient','Swell','Solo'];this.load(0)}
  load(n){this.num=n;const lay=[[37,0,2],[46,1,2],[118,2,2],[58,3,2],[62,4,2],[78,5,2],[70,6,1],[66,6,3],[50,7,2],[42,8,2]];
    if(n===3)lay[3][0]=206; // one demo preset uses a NAM block
    this.cells=lay.map(([id,c,r])=>({id,c,r,from:c===0?[]:c===7?[1,3]:[2]}));
    this.blocks=lay.map(([id])=>({id,channels:4,by:Array.from({length:8},(_,s)=>id===118?s===0||s===5:id===78?s%2===0:id===70?s<4:false),ch:Array.from({length:8},(_,s)=>id===58?Math.min(3,s>>1):0)}));
    const pp=Array(1525).fill(0);for(let i=0;i<108;i++)pp[PP_MAP+i]=65535; // demo preset switch: Drive 1 named "Klon" on switch 6
    if(n===0){pp[PP_MAP+5]=0;pp[ppPid('cat',0,0)]=4;pp[ppPid('label',0,0)]=4;pp[ppPid('opt',0,0)]=11;[...'Klon'].forEach((c,i)=>pp[ppPid('text',0,0,i)]=c.charCodeAt(0));pp[ppPid('cat',1,0)]=4;pp[ppPid('opt',1,0)]=9;pp[PP_COLOR]=2}
    this.vals={200:pp};for(const b of this.blocks){const fam=blockInfo(b.id).fam,ps=CATALOG.params[fam],st=Math.max(...ps.map(p=>p[0]))+1,a=[];
      for(let c=0;c<4;c++)for(let i=0;i<st;i++){const p=ps.find(q=>q[0]===i);let v=0;if(p){if(p[2])v=i===10||i===0?(c*7+n*3+3)%CATALOG.enums[p[3]].length:0;
        else if(/Level|Gain \d|Band/.test(p[1]))v=P.toRaw(p,0);else if(/Balance|Pan/.test(p[1]))v=P.toRaw(p,0);else v=P.toRaw(p,P.toDisplay(p,p[7]?(p[3]+p[4])/2:WIRE_MAX*(.35+((i*37+c*13+n*5)%40)/100)))}a.push(v)}this.vals[b.id]=a}}
  global(pid){this.glob??={8661:2,8662:1};if(this.glob[pid]==null){const p=CATALOG.params.GLOBAL.find(q=>q[0]===pid);this.glob[pid]=!p||p[2]||p[7]?0:p[1]==='Frequency'?P.toRaw(p,[100,400,800,1600,3200][(pid-8664)%15]):p[1]==='Q'?P.toRaw(p,.707):WIRE_MAX/2}return this.glob[pid]}
  /* Demo footswitches: scenes, then effects, then presets */
  footVal(pid){if(!this.foot){this.foot={};const put=(l,s,hold,c,f,...o)=>{const a=(k,v,i)=>this.foot[footPid(k,hold,l,s,i)]=v;a('cat',c);a('fn',f);o.forEach((v,i)=>a('opt',v&0xffff,i))},n=v=>v-FOOT_FIRST;
      for(let i=0;i<8;i++){put(0,i,0,3,0,n(i+1),0);put(2,i,0,2,0,i,0);put(8,i,0,6,0,n(i+1),n(1))}
      put(0,8,0,5,1);put(0,8,1,5,0);put(0,9,0,6,1,n(1));put(0,0,1,3,1,n(1),n(5));put(2,8,0,2,4,1,0,0,511);
      [11,4,9,68,32].forEach((b,i)=>{put(1,i,0,4,0,b);put(1,i,1,4,2,b,0,1)});put(1,5,0,4,1,0,1,1);put(1,6,0,7,1,0);put(1,7,0,8,0);put(1,8,0,8,1);put(3,0,0,5,2)}
    return this.foot[pid]??0}
  out(fn,p=[]){const m=frame(fn,p);setTimeout(()=>this.rx(m),4)}
  pad(s){return[...Array(32)].map((_,i)=>i<s.length?s.charCodeAt(i):32)}
  receive(m){const fn=m[5],p=m.slice(6,-2),q=p[0]===127,id=d14(p[0],p[1]),b=this.blocks.find(x=>x.id===id);
    switch(fn){
      case 0x08:return this.out(8,[0,0,0,0]);
      case 0x0D:{const n=p[0]===127&&p[1]===127?this.num:id;return this.out(0x0D,[...e14(n),...this.pad(this.names[n]||'<EMPTY>'),0])}
      case 0x0C:if(!q)this.scene=p[0];return this.out(0x0C,[this.scene]);
      case 0x0E:return this.out(0x0E,[p[0],...this.pad(this.sceneNames[p[0]]||''),0]);
      case 0x14:if(!(p[0]===127&&p[1]===127))this.bpm=id;return this.out(0x14,e14(this.bpm));
      case 0x10:{const t=Date.now();if(this.lt&&t-this.lt<2500)this.bpm=Math.round(60000/(t-this.lt));this.lt=t;return}
      case 0x0A:if(b){if(p[2]!==127)b.by[this.scene]=!!p[2];this.out(0x0A,[p[0],p[1],b.by[this.scene]?1:0])}return;
      case 0x0B:if(b){if(p[2]!==127)b.ch[this.scene]=p[2];this.out(0x0B,[p[0],p[1],b.ch[this.scene]])}return;
      case 0x13:return this.out(0x13,this.blocks.flatMap(x=>[...e14(x.id),(x.by[this.scene]?1:0)|x.ch[this.scene]<<1|x.channels<<4]));
      case 0x1F:{const v=this.vals[id];if(!v)return this.out(0x64,[0x1F,5]);this.out(0x74,[...e14(id),...e14(v.length),0]);
        for(let i=0;i<v.length;i+=256)this.out(0x75,[0,2,...v.slice(i,i+256).flatMap(x=>[x&127,x>>7&127,x>>14&3])]);return this.out(0x76)}
      case 0x01:return this.sub(p)}}
  sub(p){const id=d14(p[2],p[3]),pid=d14(p[4],p[5]);
    if(p[0]===0x1F){const n=['Harbour Clean','Brick Crunch','<EMPTY>','Copper Lead','Night Edge'][d14(p[6],p[7])]||'<EMPTY>',b=[...n].map(c=>c.charCodeAt(0)).concat(0),s=b.map(x=>x.toString(2).padStart(8,'0')).join(''),o=[];for(let i=0;i<s.length;i+=7)o.push(parseInt(s.slice(i,i+7).padEnd(7,'0'),2));return this.out(1,[...p.slice(0,6),0x5B,0,0,0,0,0,0,...e14(b.length),...o])}
    if(p[0]===0x2E){const body=Array(745).fill(0),set=(bit,n,v)=>{for(let i=0;i<n;i++)if(v>>(n-1-i)&1){const k=bit+i;body[((k/7)|0)+356]|=1<<(6-k%7)}};body[0]=0x2E;
      for(const c of this.cells){const b=42+c.c*192+c.r*32;set(b,12,c.id<<1);set(b+20,8,c.from.reduce((a,s)=>a|1<<(s+1),0))}return this.out(1,body)}
    if(p[0]===0x1B){const v=id===FOOT?this.footVal(pid):this.global(pid);return this.out(1,[...p.slice(0,6),v&127,v>>7&127,v>>14&3,0,0,0,0,0,0])}
    if(p[0]===0x09&&id===PP_BLOCK){const u=p.slice(6,11).reduce((a,x,i)=>(a|(x<<(7*i)))>>>0,0);this.vals[200][pid]=new Float32Array(new Uint32Array([u]).buffer)[0]&0xffff;return}
    if(p[0]===0x09&&id===FOOT){const u=p.slice(6,11).reduce((a,x,i)=>(a|(x<<(7*i)))>>>0,0);this.footVal(0);this.foot[pid]=new Float32Array(new Uint32Array([u]).buffer)[0]&0xffff;return}
    if((p[0]===0x52||p[0]===0x09)&&id===1){const u=p.slice(6,11).reduce((a,x,i)=>(a|(x<<(7*i)))>>>0,0),f=new Float32Array(new Uint32Array([u]).buffer)[0];const g=CATALOG.params.GLOBAL.find(q=>q[0]===pid);this.glob[pid]=p[0]===0x09?f:g[7]?Math.round(g[3]+f*(g[4]-g[3])):Math.round(f*WIRE_MAX);return}
    if(p[0]===0x27)return this.load(d14(p[6],p[7]));
    if(p[0]===0x52||p[0]===0x09){const u=p.slice(6,11).reduce((a,x,i)=>(a|(x<<(7*i)))>>>0,0),f=new Float32Array(new Uint32Array([u]).buffer)[0],b=this.blocks.find(x=>x.id===id);if(!b)return;
      const a=this.vals[id],st=a.length/4,row=CATALOG.params[blockInfo(id).fam].find(q=>q[0]===pid);let v=f;if(p[0]===0x52)v=row[7]?Math.round(row[3]+f*(row[4]-row[3]))&0xffff:Math.round(f*WIRE_MAX);
      a[b.ch[this.scene]*st+pid]=v;this.out(1,p.concat(Array(37).fill(0)))}}
}
