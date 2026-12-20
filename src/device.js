/* Connection, polling and live state. UI subscribes through onchange(kind). */
class Splitter{constructor(cb){this.b=[];this.cb=cb}
  push(bytes){for(const x of bytes){if(x>=0xF8)continue;if(x===0xF0)this.b=[x];else if(this.b.length)this.b.push(x);if(x===0xF7&&this.b.length){const m=this.b;this.b=[];this.cb(m)}}}}

const Transports={
  native:{label:'USB',available:()=>!!(window.webkit?.messageHandlers?.rigsideMidi),
    async open(rx,state){window.__midiIn=rx;window.__midiState=state;const h=window.webkit.messageHandlers.rigsideMidi;h.postMessage({op:'open'});
      return{send:d=>h.postMessage({op:'send',data:d})}}},
  web:{label:'USB',available:()=>!!navigator.requestMIDIAccess,
    async open(rx,state){
      const a=await navigator.requestMIDIAccess({sysex:true});let out=null,inp=null,was=null;
      const all=m=>{const l=[];m.forEach(x=>{if(x.state!=='disconnected')l.push(x)});return l};
      // Some iPhone MIDI browsers leave port names blank, so fall back to the only port there is.
      const choose=l=>l.find(x=>/fm\W?9|fractal/i.test((x.name||'')+' '+(x.manufacturer||'')))||(l.length===1?l[0]:null);
      const scan=()=>{const i=choose(all(a.inputs));out=choose(all(a.outputs));
        if(i!==inp){if(inp)inp.onmidimessage=null;inp=i;if(i)i.onmidimessage=e=>rx(Array.from(e.data))}
        const k=i&&out?i.id+'|'+out.id:'';if(k!==was){was=k;state(!!k)}};
      scan();clearInterval(this.timer);this.timer=setInterval(scan,1500);
      return{send:d=>{try{out?.send(d)}catch(e){console.warn(e)}}}}},
  demo:{label:'Demo',available:()=>true,async open(rx,state){const s=new Simulator(rx);setTimeout(()=>state(true),0);return{send:d=>s.receive(d)}}},
};

const GLOBAL=1; // effect number that holds the global settings
const NAM_SLOT=10,NAM_LAST=50; // the NAM block's model control and its highest value
class Device{
  constructor(onchange){this.emit=onchange;this.reset();this.queue=[];this.names=this.loadNames()}
  reset(){Object.assign(this,{online:false,fw:null,preset:null,scene:0,sceneNames:Array(8).fill(''),tempo:null,blocks:new Map(),grid:[],values:new Map(),dirty:false,open:null,touch:0,burst:null,missed:0,models:null,glob:new Map(),foot:new Map()});clearTimeout(this.mt);this.mq=null}
  async connect(kind){
    this.kind=kind;this.reset();clearInterval(this.pump);clearInterval(this.poll);this.queue=[];
    const sp=new Splitter(m=>this.handle(m));
    this.io=await Transports[kind].open(b=>sp.push(b),up=>{if(up)this.sync();else{this.online=false;this.emit('conn')}});
    this.pump=setInterval(()=>{const q=this.queue.shift();if(q)this.io.send(q.msg)},12);
    this.poll=setInterval(()=>this.tick(),450);
  }
  /* Newest message with the same key replaces a waiting one, so drags never back up. */
  send(msg,key,front){if(key){const i=this.queue.findIndex(q=>q.key===key);if(i>=0){this.queue[i].msg=msg;return}}
    if(!front){this.queue.push({msg,key});return}
    let i=this.queue.findIndex(q=>!q.front);if(i<0)i=this.queue.length;this.queue.splice(i,0,{msg,key,front:true})} // urgent, but still in order
  sync(){this.send(Cmd.firmware(),'fw');this.refresh()}
  refresh(){this.send(Cmd.presetName(),'pn');this.send(Cmd.scene(),'sc');this.send(Cmd.status(),'st');this.send(Cmd.grid(),'gr');this.send(Cmd.tempo(),'tp');for(let i=0;i<8;i++)this.send(Cmd.sceneName(i),'sn'+i);if(this.open)this.read(this.open);if(this.fp)this.read(PP_BLOCK)}
  read(id){this.send(Cmd.readBlock(id),'rd'+id)}
  tick(){
    if(document.hidden)return;
    this.n=(this.n||0)+1;if(++this.missed>6&&this.online){this.online=false;this.emit('conn')}
    if(!this.online){this.send(Cmd.firmware(),'fw');this.send(Cmd.presetName(),'pn');return}
    this.send(Cmd.presetName(),'pn');this.send(Cmd.scene(),'sc');this.send(Cmd.status(),'st');
    if(this.n%4===0){this.send(Cmd.tempo(),'tp');this.send(Cmd.grid(),'gr')}
    if(this.open&&this.n%3===0&&Date.now()-this.touch>1200)this.read(this.open);
    if(this.gp&&this.n%5===0&&Date.now()-this.touch>1200)this.readGlobals();
    if(this.fp&&this.n%6===3&&Date.now()-this.touch>1200)this.read(PP_BLOCK);
    if(this.fp&&this.n%8===0&&Date.now()-this.touch>1200&&this.queue.length<4)this.readFoot();
    if(this.scanAt!=null&&this.queue.length<12){for(let i=0;i<8&&this.scanAt<512;i++)this.send(Cmd.presetName(this.scanAt++));if(this.scanAt>=512){this.scanAt=null;this.saveNames()}}
  }
  /* NAM model names. Replies carry no slot number, so ask for one at a time; if one goes missing, wait and start over. */
  readModels(id,tries=3){if(this.mq||!this.online)return;this.mq={id,tries,list:[]};this.nextModel()}
  nextModel(){const q=this.mq;clearTimeout(this.mt);
    if(q.list.length>NAM_LAST){this.mq=null;this.models=q.list;this.emit('models');return}
    this.send(Cmd.valueText(q.id,NAM_SLOT,q.list.length),'md',true);
    this.mt=setTimeout(()=>{this.mq=null;if(q.tries>1)this.mt=setTimeout(()=>this.readModels(q.id,q.tries-1),1000)},2000)}
  /* Global settings: shared by every preset, read one control at a time */
  watchGlobals(pids){this.gp=pids;this.readGlobals()}
  readGlobals(){if(this.online)for(const p of this.gp||[])this.send(Cmd.rawValue(GLOBAL,p),'g'+p)}
  /* Footswitches: shared by every preset too */
  watchFoot(pids){this.fp=pids;if(pids)this.read(PP_BLOCK);this.queue=this.queue.filter(q=>!/^f\d/.test(q.key||'')); // drop reads for a layout already left
    this.readFoot()}
  readFoot(){if(this.online)for(const p of this.fp||[])this.send(Cmd.rawValue(FOOT,p),'f'+p)}
  setFoot(pid,v){this.foot.set(pid,v&0xffff);this.touch=Date.now();this.send(Cmd.setList(FOOT,pid,v>32767?v-65536:v),'F'+pid,true);this.emit('foot')}
  /* This preset's own switches (PP#): part of the preset, so they need a Save like any other edit */
  setPP(pid,v){const a=this.values.get(PP_BLOCK);if(!a)return;v&=0xffff;a[pid]=v;this.touch=Date.now();this.send(Cmd.setList(PP_BLOCK,pid,v>32767?v-65536:v),'P'+pid,true);if(!this.dirty){this.dirty=true;this.emit('preset')}this.emit('values')}
  scanNames(){if(this.scanAt==null)this.scanAt=0}
  loadNames(){try{return JSON.parse(localStorage.getItem('rigside.names'))||{}}catch{return{}}}
  saveNames(){if(this.kind!=='demo')try{localStorage.setItem('rigside.names',JSON.stringify(this.names))}catch{}}
  handle(m){
    const x=parse(m);if(!x)return;this.missed=0;
    if(!this.online&&x.t!=='other'){this.online=true;this.emit('conn');this.refresh()}
    switch(x.t){
      case'firmware':this.fw=x.major+'.'+String(x.minor).padStart(2,'0');this.emit('conn');break;
      case'preset':{
        this.names[x.num]=x.name;
        // Only the "current preset" query answers outside a name scan; during a scan ignore neighbours.
        if(this.scanAt!=null&&this.preset&&x.num!==this.preset.num&&x.num<this.scanAt){this.emit('names');break}
        if(!this.preset||this.preset.num!==x.num||this.preset.name!==x.name){const moved=!this.preset||this.preset.num!==x.num;this.preset={num:x.num,name:x.name};if(moved){this.dirty=false;this.values.clear();this.refresh()}this.emit('preset')}break}
      case'scene':if(this.scene!==x.scene){this.scene=x.scene;this.send(Cmd.status(),'st');if(this.open)this.read(this.open);this.emit('scene')}break;
      case'sceneName':this.sceneNames[x.scene]=x.name;this.emit('scene');break;
      case'tempo':if(x.bpm!==this.tempo){this.tempo=x.bpm;this.emit('tempo')}break;
      case'status':{if(Date.now()-this.touch<350)break;const k=JSON.stringify(x.list);if(k!==this.sk){this.sk=k;const old=this.blocks;this.blocks=new Map(x.list.map(b=>[b.id,b]));
        if([...this.blocks.keys()].join()!==[...old.keys()].join())this.send(Cmd.grid(),'gr');this.emit('blocks')}break}
      case'bypass':case'channel':this.send(Cmd.status(),'st');break;
      case'grid':{const k=JSON.stringify(x.cells);if(k!==this.gk){this.gk=k;this.grid=x.cells;this.emit('blocks')}break}
      case'head':this.burst={id:x.id,count:x.count,values:[]};break;
      case'body':if(this.burst)for(const v of x.values)this.burst.values.push(v);break;
      case'end':{const b=this.burst;this.burst=null;if(!b||b.values.length!==b.count||Date.now()-this.touch<900)break;
        const k=b.values.join();if(this.values.get(b.id)?.join()!==k){this.values.set(b.id,b.values);this.emit('values')}break}
      case'text':if(this.mq&&x.id===this.mq.id&&x.pid===NAM_SLOT){this.mq.list.push(x.text);this.nextModel()}break;
      case'raw':if(x.id===FOOT){if(Date.now()-this.touch>900&&this.foot.get(x.pid)!==x.value){this.foot.set(x.pid,x.value);this.emit('foot')}break}
        if(x.id===GLOBAL&&Date.now()-this.touch>900&&this.glob.get(x.pid)!==x.value){this.glob.set(x.pid,x.value);this.emit('globals')}break;
      case'result':if(x.code)console.warn('FM9 refused',x);break;
    }
  }
  /* --- block helpers --- */
  stride(id){const v=this.values.get(id),n=this.blocks.get(id)?.channels||4;return v?v.length/n:0}
  raw(id,pid){if(id===GLOBAL)return this.glob.get(pid)??null;const v=this.values.get(id);if(!v)return null;const s=this.stride(id);return pid<s?v[(this.blocks.get(id)?.channel||0)*s+pid]:null}
  poke(id,pid,raw){if(id===GLOBAL){this.glob.set(pid,raw);this.touch=Date.now();this.emit('globals');return}const v=this.values.get(id);if(v)v[(this.blocks.get(id)?.channel||0)*this.stride(id)+pid]=raw;this.touch=Date.now();if(!this.dirty){this.dirty=true;this.emit('preset')}}
  setKnob(id,p,v){const n=P.toNorm(p,v);this.poke(id,p[0],P.toRaw(p,v));this.send(Cmd.setKnob(id,p[0],n),`k${id}.${p[0]}`,true)}
  setList(id,pid,i){this.poke(id,pid,i);this.send(Cmd.setList(id,pid,i),`l${id}.${pid}`,true);this.emit('values');setTimeout(()=>id===GLOBAL?this.readGlobals():this.read(id),950)}
  setBypass(id,b){const x=this.blocks.get(id);if(!x)return;x.bypassed=b;this.sk=null;this.touch=Date.now();this.dirty=true;this.send(Cmd.bypass(id,b),'b'+id,true);this.emit('blocks')}
  setChannel(id,c){const x=this.blocks.get(id);if(!x)return;x.channel=c;this.sk=null;this.touch=Date.now();this.dirty=true;this.send(Cmd.channel(id,c),'c'+id,true);this.emit('blocks');this.emit('values')}
  setScene(n){this.scene=n;this.send(Cmd.scene(n),'sc',true);setTimeout(()=>{this.send(Cmd.status(),'st');if(this.open)this.read(this.open)},120);this.emit('scene')}
  load(n){n=Math.min(511,Math.max(0,n));this.send(Cmd.loadPreset(n),'ld',true);this.dirty=false;this.values.clear();this.gk=this.sk=null;this.preset={num:n,name:this.names[n]||''};this.emit('preset');setTimeout(()=>this.refresh(),250)}
  store(){this.send(Cmd.storePreset(this.preset.num),'sv',true);this.dirty=false;this.emit('preset')}
  setTempo(b){b=Math.min(250,Math.max(24,Math.round(b)));this.tempo=b;this.dirty=true;this.send(Cmd.tempo(b),'ts',true);this.emit('tempo')}
  tap(){this.send(Cmd.tap(),null,true);clearTimeout(this.tt);this.tt=setTimeout(()=>this.send(Cmd.tempo(),'tp'),500)}
}
