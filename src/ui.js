const $=(s,r=document)=>r.querySelector(s);
const h=(tag,props={},...kids)=>{const e=document.createElement(tag);for(const k in props){const v=props[k];if(v==null)continue;if(k==='style'||k.startsWith('aria')||k==='role')e.setAttribute(k,v);else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else e[k]=v}e.append(...kids.filter(x=>x!=null));return e};
/* Tape colours by job in the chain */
const TAPE={INPUT:'#c9ccd3',OUTPUT:'#c9ccd3',DISTORT:'#ff9466',NAM:'#ff9466',FUZZ:'#ffc857',CABINET:'#d9b38c',IRPLAYER:'#d9b38c',COMP:'#9fd8a4',GATE:'#9fd8a4',MULTICOMP:'#9fd8a4',GEQ:'#8fc9e8',PEQ:'#8fc9e8',FILTER:'#8fc9e8',CROSSOVER:'#8fc9e8',TONEMATCH:'#8fc9e8',
DELAY:'#b7b1f0',MULTITAP:'#b7b1f0',MEGATAP:'#b7b1f0',TENTAP:'#b7b1f0',PLEX:'#b7b1f0',REVERB:'#83cfc9',CHORUS:'#f0a8cd',FLANGER:'#f0a8cd',PHASER:'#f0a8cd',ROTARY:'#f0a8cd',TREMOLO:'#f0a8cd',WAH:'#e8dc7a',VOLUME:'#e8dc7a',FORMANT:'#e8dc7a',PITCH:'#d5a6e8',SYNTH:'#d5a6e8',VOCODER:'#d5a6e8',RINGMOD:'#d5a6e8'};
const tape=f=>TAPE[f]||'#b9bdc7';
/* Controls shown first for each block; everything else sits under "More controls" */
const MAIN={DISTORT:[10,11,80,12,13,14,30,26,15,1,45,46,51,60,139],NAM:[11,15,16,17,19,1,2,13,14,31,23,24,25,26,27,28,29,30],FUZZ:[0,1,2,3,4,12,13,15,8,9],CABINET:[0,4,8,1,5,9,38,39,28,35,36,41,34],REVERB:[10,0,11,19,15,12,20,21,22,1],DELAY:[10,0,12,19,14,22,24,26,20,21,18,1],
COMP:[12,0,13,1,2,3,11,4,36,35],CHORUS:[0,2,3,4,10,1,6,11],FLANGER:[0,1,2,3,4,5,11,12],PHASER:[0,2,4,5,6,1,19,11,12],ROTARY:[0,4,1,2,3,5,6],TREMOLO:[0,1,2,5,3,7],WAH:[0,5,1,2,3,10,6],FILTER:[0,1,2,3,12,13,4],PITCH:[0,1,38,4,5,8,9,11,12,15,16,39],
GEQ:[15,0,1,2,3,4,5,6,7,8,9,11],PEQ:[0,10,5,1,11,6,2,12,7,3,13,8,4,14,9,20],GATE:[14,0,4,1,2,3,15,9],ENHANCER:[6,0,1,2,3,4],INPUT:[7,0,1,3,2,5,4],OUTPUT:[12,13,18,19,20,21,22,23,24,25],VOLUME:[0,1,9,6],MIXER:[0,1,2,3,4,5,12],FORMANT:[0,1,2,3,4,5,6],LOOPER:[0,1,2,5,6],PLEX:[0,1]};
const ui={tab:'chain',more:false};
const dev=new Device(kind=>{
  if(kind==='conn'||kind==='preset')drawHead();
  if(kind==='scene'||kind==='conn')drawScenes();
  if(kind==='names'){clearTimeout(ui.nt);ui.nt=setTimeout(()=>ui.presetList?.(),150);return}
  if(kind==='globals'||kind==='conn'){clearTimeout(ui.gt);ui.gt=setTimeout(drawGlobals,80)}
  if(['foot','conn','values','preset','scene'].includes(kind)&&ui.f){clearTimeout(ui.ft);ui.ft=setTimeout(drawFoot,60)}
  if(ui.dragging)return;
  if(['blocks','scene','conn','preset','tempo'].includes(kind))drawMain();
  if(ui.sheet&&['blocks','values','conn','models'].includes(kind))drawBlock();
});
const num=n=>String(n).padStart(3,'0');
function drawHead(){
  const p=dev.preset;$('#preset').replaceChildren(h('b',{textContent:p?(p.name||'Untitled'):'Rigside'}),h('span',{},p?`Preset ${num(p.num)}`:'No FM9 yet',dev.dirty?h('i',{textContent:', edited'}):''));
  const c=$('#conn');c.hidden=dev.online&&dev.kind!=='demo';
  if(dev.kind==='demo')c.replaceChildren(h('span',{textContent:'Demo rig. Nothing is sent to an FM9.'}),h('button',{className:'link',textContent:'Connect FM9',onclick:()=>start()}));
  else c.replaceChildren(h('span',{textContent:ui.err||'Looking for your FM9. Plug in the USB cable and switch it on.'}),h('button',{className:'link',textContent:'Try demo',onclick:()=>start('demo')}));
}
function drawScenes(){
  const s=$('#scenes');s.hidden=!dev.online||ui.tab==='stage';s.style.display=s.hidden?'none':'';
  s.replaceChildren(...dev.sceneNames.map((n,i)=>h('button',{className:'scene','aria-pressed':dev.scene===i,onclick:()=>dev.setScene(i)},h('small',{textContent:'Scene '+(i+1)}),n||'Untitled')));
  const a=s.children[dev.scene];if(a&&ui.lastScene!==dev.scene){ui.lastScene=dev.scene;s.scrollTo({left:a.offsetLeft-40})}
}
function drawMain(){
  const m=$('#main'),x=m.scrollLeft,y=m.scrollTop;
  if(!dev.online)m.replaceChildren(h('p',{className:'empty',textContent:dev.kind==='demo'?'Starting the demo rig.':'Your signal chain appears here once the FM9 answers.'}));
  else m.replaceChildren(...({chain:drawChain,stage:drawStage,global:drawGlobalTab,rig:drawRig}[ui.tab])());
  m.scrollLeft=x;m.scrollTop=y;
}
/* tap opens, hold toggles bypass */
function holdable(el,tap,hold){let t,held;el.addEventListener('pointerdown',()=>{held=false;t=setTimeout(()=>{held=true;hold()},480)});for(const e of['pointerup','pointerleave','pointercancel'])el.addEventListener(e,()=>clearTimeout(t));el.addEventListener('contextmenu',e=>e.preventDefault());el.addEventListener('click',()=>{if(!held)tap()})}
const typeName=id=>{const b=blockInfo(id),pid=(MAIN[b.fam]||[])[0],p=(CATALOG.params[b.fam]||[]).find(q=>q[0]===pid);const r=dev.raw(id,pid);return p&&p[2]&&r!=null?CATALOG.enums[p[3]][r]:''};
function drawChain(){
  if(!dev.grid.length)return[h('p',{className:'empty',textContent:'This preset has no blocks yet. Build the layout on the FM9, then edit the sound here.'})];
  let W=78,H=62;const gx=26,gy=20,wide=$('#main').clientWidth-32,tall=innerHeight>innerWidth||innerWidth<600;
  const straight=new Set(dev.grid.map(c=>c.c)).size===dev.grid.length; // no parallel paths: wrap like text
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');let d='',bw,bh,at;
  if(straight){
    const list=dev.grid.filter(c=>!c.shunt).sort((a,b)=>a.c-b.c),per=Math.max(2,Math.floor(tall?(wide+16)/86:(wide+18)/(W+18))),g=tall?16:Math.min(40,(wide-per*W)/(per-1));if(tall)W=Math.floor((wide-(per-1)*g)/per);
    at=new Map(list.map((c,i)=>[c,[(i%per)*(W+g),Math.floor(i/per)*(H+gy)]]));bw=wide;bh=Math.ceil(list.length/per)*(H+gy)-gy;
    const linked=c=>c.from.length>0;
    list.forEach((c,i)=>{if(!i||!linked(c))return;const[x,y]=at.get(c),m=y+H/2;if(i%per)d+=`M${x-g} ${m}h${g}`;else{const[px,py]=at.get(list[i-1]);d+=`M${px+W/2} ${py+H}v${gy/2}H${W/2}v${gy/2}`}});
  }else if(tall){
    /* Upright phone: the signal runs top to bottom and parallel paths sit side by side, so nothing scrolls sideways. */
    const rows=[...new Set(dev.grid.map(c=>c.r))].sort((a,b)=>a-b),n=rows.length,g=n>4?6:12,cols=Math.max(...dev.grid.map(c=>c.c))+1,vy=18,tops=[],hs=[];
    W=Math.min(120,Math.floor((wide-(n-1)*g)/n));H=54;
    let y=0;for(let c=0;c<cols;c++){tops[c]=y;hs[c]=dev.grid.some(q=>q.c===c&&!q.shunt)?H:0;y+=hs[c]+vy}
    const x0=(wide-(n*W+(n-1)*g))/2,X=r=>x0+rows.indexOf(r)*(W+g);
    at=new Map(dev.grid.map(c=>[c,[X(c.r),tops[c.c]]]));bw=wide;bh=y-vy;
    for(const c of dev.grid){const x2=X(c.r)+W/2,y2=tops[c.c];for(const s of c.from)if(rows.includes(s)&&c.c){const x1=X(s)+W/2,y1=y2-vy;d+=`M${x1} ${y1}C${x1} ${y1+vy/2} ${x2} ${y2-vy/2} ${x2} ${y2}`}if(c.shunt)d+=`M${x2} ${y2}v${hs[c.c]}`}
  }else{
    const rows=[...new Set(dev.grid.map(c=>c.r))].sort((a,b)=>a-b),R=r=>rows.indexOf(r)*(H+gy),C=c=>c*(W+gx);
    at=new Map(dev.grid.map(c=>[c,[C(c.c),R(c.r)]]));bw=(Math.max(...dev.grid.map(c=>c.c))+1)*(W+gx)-gx;bh=rows.length*(H+gy)-gy;
    for(const c of dev.grid){for(const s of c.from)if(rows.includes(s)){const x2=C(c.c),y2=R(c.r)+H/2,x1=x2-gx,y1=R(s)+H/2;d+=`M${x1} ${y1}C${x1+gx/2} ${y1} ${x2-gx/2} ${y2} ${x2} ${y2}`}if(c.shunt)d+=`M${C(c.c)} ${R(c.r)+H/2}h${W}`}
  }
  svg.setAttribute('width',bw);svg.setAttribute('height',bh);
  svg.innerHTML=`<path d="${d}" fill="none" stroke="#7b808c" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`;
  const els=dev.grid.filter(c=>!c.shunt).map(c=>{const b=blockInfo(c.id),s=dev.blocks.get(c.id)||{},el=h('button',{className:'blk'+(s.bypassed?' off':'')+(W<70?' slim':''),style:`left:${at.get(c)[0]}px;top:${at.get(c)[1]}px;width:${W}px;height:${H}px;--c:${tape(b.fam)}`,'aria-label':`${b.name}, ${s.bypassed?'bypassed':'on'}`},
      h('span',{className:'tape',textContent:b.short+(b.inst>1||['FUZZ','DISTORT'].includes(b.fam)?' '+b.inst:'')}),h('span',{className:'meta'},s.channels>1?(W<70?'':'Ch ')+'ABCD'[s.channel]:'',s.bypassed?h('span',{textContent:'Off'}):null));
    holdable(el,()=>openBlock(c.id),()=>dev.setBypass(c.id,!s.bypassed));return el});
  return[h('div',{className:'board',style:`width:${bw}px;height:${bh}px`},svg,...els),h('p',{className:'hint',style:'position:sticky;left:16px;width:calc(100vw - 32px)',textContent:'Tap a block to edit it. Hold to switch it on or off.'})];
}
function drawStage(){
  const fx=[...dev.grid].filter(c=>!c.shunt&&!['INPUT','OUTPUT'].includes(blockInfo(c.id).fam));
  return[h('div',{className:'pads'},...dev.sceneNames.map((n,i)=>h('button',{className:'pad','aria-pressed':dev.scene===i,onclick:()=>dev.setScene(i)},h('small',{textContent:i+1}),n||'Scene '+(i+1)))),
    tempoRow(),h('h2',{textContent:'Blocks in this scene'}),
    h('div',{className:'sw'},...fx.map(c=>{const b=blockInfo(c.id),s=dev.blocks.get(c.id)||{};return h('button',{className:s.bypassed?'off':'',style:`--c:${tape(b.fam)}`,'aria-pressed':!s.bypassed,textContent:b.name,onclick:()=>dev.setBypass(c.id,!s.bypassed)})}))];
}
const tempoRow=()=>h('div',{className:'tempo'},h('output',{textContent:dev.tempo??'--'}),h('button',{className:'btn','aria-label':'Slower',textContent:'−',onclick:()=>dev.setTempo(dev.tempo-1)}),h('button',{className:'btn','aria-label':'Faster',textContent:'+',onclick:()=>dev.setTempo(dev.tempo+1)}),h('button',{className:'btn tap',textContent:'Tap tempo',onpointerdown:()=>dev.tap()}));
function drawRig(){
  return[h('h2',{textContent:'Preset'}),h('div',{className:'tools'},
      h('button',{className:'btn',textContent:'Save to '+num(dev.preset?.num??0),onclick:async()=>{if(await ask(`Save over preset ${num(dev.preset.num)}?`,`This replaces what is stored there with the sound you hear now. It can't be undone from here.`,'Save'))dev.store()}}),
      h('button',{className:'btn',textContent:'Discard edits',onclick:async()=>{if(await ask('Discard your edits?','The stored version of this preset loads again.','Discard'))dev.load(dev.preset.num)}}),
      h('button',{className:'btn',textContent:'Reload from FM9',onclick:()=>{dev.gk=dev.sk=null;dev.values.clear();dev.refresh()}})),
    h('h2',{textContent:'Tempo'}),tempoRow(),
    h('h2',{textContent:'Tuner'}),h('div',{className:'tools'},h('button',{className:'btn','aria-pressed':!!ui.tuner,textContent:ui.tuner?'Tuner on':'Tuner off',onclick:()=>{ui.tuner=!ui.tuner;dev.send(Cmd.tuner(ui.tuner),'tu',true);drawMain()}})),
    h('p',{className:'hint',textContent:'The tuner shows on the FM9 screen. The FM9 does not send tuner readings over USB.'}),
    h('h2',{textContent:'Connection'}),h('p',{className:'hint',textContent:dev.kind==='demo'?'Demo rig':`FM9 firmware ${dev.fw||'unknown'}, over USB`}),
    h('div',{className:'tools'},dev.kind==='demo'?h('button',{className:'btn',textContent:'Connect FM9',onclick:()=>start()}):h('button',{className:'btn',textContent:'Open demo rig',onclick:()=>start('demo')})),
    h('p',{className:'hint',textContent:'Rigside is an independent app. It is not made or endorsed by Fractal Audio Systems.'})];
}
function ask(title,body,yes,input){return new Promise(res=>{const inp=input!=null?h('input',{className:'search',inputMode:input.mode||'decimal',value:input.value}):null;
  const d=h('dialog',{},h('h3',{textContent:title}),h('p',{textContent:body}),inp,h('div',{className:'acts'},h('button',{className:'btn',textContent:'Cancel',onclick:()=>done(null)}),h('button',{className:'btn main',textContent:yes,onclick:()=>done(inp?inp.value:true)})));
  const done=v=>{d.close();d.remove();res(v)};d.addEventListener('cancel',e=>{e.preventDefault();done(null)});inp?.addEventListener('keydown',e=>{if(e.key==='Enter')done(inp.value)});document.body.append(d);d.showModal();inp?.select()})}
/* --- global settings --- */
const span=(a,n)=>[...Array(n)].map((_,i)=>a+i);
const eqGroup=o=>({name:`Output ${o} EQ`,out:o,type:8660+o,pids:[8660+o,...span(4+11*o,11),...span(8664+15*(o-1),15)]});
const parts=(name,sections)=>({name,sections,pids:sections.flatMap(s=>s[1])});
const GROUPS=[eqGroup(1),eqGroup(2),eqGroup(3),{name:'Modeling and mix',pids:[4,3,1,2,50,7]},{name:'Output setup',pids:[59,67,63,60,68,64,71,61,69,65,116]},parts('Input levels',[['Analog inputs',[8709,55,56,57]],['Digital inputs',[137,138,139,140,145]]]),parts('MIDI',[['General',[79,83,107,118,127]],['Clock',[14903,14904]],['Program change',[80,81,84,82]]]),{name:'Tuner, tempo and scenes',pids:[5,6,51,119]}];
const gparam=pid=>CATALOG.params.GLOBAL.find(p=>p[0]===pid),EQ_TYPES=['Off','Graphic','Parametric'];
function drawGlobalTab(){
  return[h('p',{className:'hint',style:'margin-top:4px',textContent:'These settings apply to every preset. Changes take effect straight away.'}),
    h('div',{style:'margin:0 16px 24px'},h('button',{className:'row list',onclick:openFoot},h('span',{className:'nm',textContent:'Footswitches'}),h('span',{className:'val'})),...GROUPS.map(g=>h('button',{className:'row list',onclick:()=>openGlobal(g)},h('span',{className:'nm',textContent:g.name}),h('span',{className:'val',textContent:g.out?EQ_TYPES[dev.raw(GLOBAL,g.type)]??'':''}))))];
}
function watchTab(){dev.watchGlobals(ui.g?ui.g.pids:ui.tab==='global'?GROUPS.filter(g=>g.out).map(g=>g.type):null)}
function openGlobal(g){closeSheet();ui.g=g;ui.was=null;ui.gsheet=h('section',{className:'sheet block',role:'dialog','aria-label':g.name,style:'--c:#8fc9e8'});document.body.append(ui.gsheet);watchTab();drawGlobals()}
function closeGlobal(){if(!ui.g)return;ui.gsheet.remove();ui.g=ui.gsheet=null;watchTab();if(ui.tab==='global')drawMain()}
function undoGlobal(){for(const[pid,raw]of ui.was)if(dev.raw(GLOBAL,pid)!==raw){const p=gparam(pid);P.isList(p)?dev.setList(GLOBAL,pid,raw):dev.setKnob(GLOBAL,p,P.toDisplay(p,raw))}}
function drawGlobals(){
  if(ui.dragging){clearTimeout(ui.gt);ui.gt=setTimeout(drawGlobals,200);return}
  if(!ui.g){if(ui.tab==='global')drawMain();return}
  const g=ui.g,sh=ui.gsheet,top=$('.scroll',sh)?.scrollTop||0,ready=g.pids.every(p=>dev.raw(GLOBAL,p)!=null),r=pid=>row(GLOBAL,gparam(pid)),kids=[];
  if(ready&&!ui.was)ui.was=new Map(g.pids.map(p=>[p,dev.raw(GLOBAL,p)]));
  const changed=ready&&[...ui.was].some(([p,v])=>dev.raw(GLOBAL,p)!==v),type=g.out&&dev.raw(GLOBAL,g.type);
  if(!ready)kids.push(h('p',{className:'empty',textContent:dev.online?'Reading settings from the FM9.':'Connect the FM9 to see these settings.'}));
  else{
    kids.push(h('div',{className:'note'},h('span',{textContent:changed?'Changed for every preset.':'Applies to every preset.'}),changed?h('button',{className:'link',textContent:'Undo changes',onclick:undoGlobal}):null));
    if(g.sections)for(const[t,l]of g.sections)kids.push(h('h3',{className:'band',textContent:t}),...l.map(r));
    else if(!g.out)kids.push(...g.pids.map(r));
    else if(type===0)kids.push(h('p',{className:'empty',style:'padding:16px 0',textContent:'This EQ is off. Choose Graphic or Parametric to use it.'}));
    else{kids.push(r(14+11*g.out));
      if(type===1)kids.push(...span(4+11*g.out,10).map(r));
      else for(let i=0,b=8664+15*(g.out-1);i<5;i++)kids.push(h('h3',{className:'band',textContent:'Band '+(i+1)}),r(b+i),r(b+10+i),r(b+5+i))}
  }
  sh.replaceChildren(h('div',{className:'bar'},h('h1',{textContent:g.name}),h('button',{className:'close',textContent:'Done',onclick:closeGlobal})),h('div',{className:'strip'}),
    g.out&&ready?h('div',{className:'ctl'},h('div',{className:'seg',role:'group','aria-label':'EQ type'},...EQ_TYPES.map((n,i)=>h('button',{textContent:n,'aria-pressed':type===i,onclick:()=>dev.setList(GLOBAL,g.type,i)})))):h('div',{style:'height:12px;flex:none'}),
    h('div',{className:'scroll'},...kids));
  $('.scroll',sh).scrollTop=top;
}
/* --- footswitch editor --- */
const footCan=()=>dev.kind==='demo'||FOOT_CHECKED;
const fraw=(k,hold,sw,i=0)=>dev.foot.get(footPid(k,hold,ui.f.layout,sw,i));
function openFoot(){closeSheet();closeGlobal();ui.f={layout:0,sw:null,hold:0};ui.fsheet=h('section',{className:'sheet block',role:'dialog','aria-label':'Footswitches',style:'--c:#f2d277'});document.body.append(ui.fsheet);if(Object.keys(dev.names).length<500&&dev.kind!=='demo')dev.scanNames();watchFoot();drawFoot()}
function closeFoot(){if(!ui.f)return;ui.fsheet.remove();ui.f=ui.fsheet=null;dev.watchFoot(null)}
/* What each switch is for comes first, so a layout shows up quickly and fills in */
function footPids(sws,layout,opts=5){const l=[],each=(k,i)=>{for(const s of sws)for(const hd of[0,1])l.push(footPid(k,hd,layout,s,i))};each('cat');each('fn');for(let i=0;i<opts;i++)each('opt',i);if(opts===5)each('label');return l}
function watchFoot(){const f=ui.f;dev.watchFoot(f.sw==null?footPids(span(0,12),f.layout,3):footPids([f.sw],f.layout))}
const ppv=i=>dev.values.get(PP_BLOCK)?.[i];
const ppOf=s=>{const v=ppv(PP_MAP+ui.f.layout*12+s);return v!=null&&v<PP_N?v:null};
const ppGet=(hold,pp)=>{const g=(k,i)=>ppv(ppPid(k,hold,pp,i));g.text=()=>{let t='';for(let i=0;i<11;i++){const c=ppv(ppPid('text',hold,pp,i));if(!c)break;t+=String.fromCharCode(c)}return t.trim()};return g};
const footCtx=()=>({names:dev.names,scenes:dev.sceneNames});
/* What the FM9 shows on a switch for the loaded preset: its own per-preset switch if it has one, else the shared one */
const footLine=(hold,sw)=>{const pp=ppOf(sw);return footLabel(pp!=null?ppGet(hold,pp):(k,i)=>fraw(k,hold,sw,i),footCtx())};
/* One switch's tap or hold, wherever it lives: this preset's PP# or the shared layout */
function footAcc(hd,s){const pp=ppOf(s);return pp!=null?{pp,get:(k,i)=>ppv(ppPid(k,hd,pp,i)),set:(k,i,v)=>dev.setPP(ppPid(k,hd,pp,i),v)}:{pp,get:(k,i)=>fraw(k,hd,s,i),set:(k,i,v)=>dev.setFoot(footPid(k,hd,ui.f.layout,s,i),v)}}
function footSet(A,cat,fn){const d=FOOT_CATS[cat][1][fn];A.set('cat',0,cat);A.set('fn',0,fn);A.set('label',0,0);d[1].forEach((o,i)=>{const c=footChoices(o);A.set('opt',i,o[1]==='s'?1:/Upper/.test(o[0])?c[c.length-1][0]:/^Second/.test(o[0])?c[1][0]:o[1]==='b'?Math.max(0,FOOT_FX.findIndex(b=>dev.blocks.has(b))):c[0][0])})}
const ppTitle=pp=>{const g=ppGet(0,pp),t=footLabel(g,footCtx());return`PP# ${pp+1}`+(t?' · '+t:' · unused')};
function drawFoot(){
  const f=ui.f;if(!f)return;const sh=ui.fsheet,top=$('.scroll',sh)?.scrollTop||0,kids=[],can=footCan();
  const lname=f.layout===8?'Master layout':'Layout '+(f.layout+1);
  if(!can)kids.push(h('p',{className:'hint',style:'padding:0;margin:0 0 12px',textContent:'View only for now. Footswitch changes are still being checked against a real FM9.'}));
  if(f.sw==null){
    const ready=span(0,12).every(s=>fraw('cat',0,s)!=null&&fraw('cat',1,s)!=null)&&dev.values.has(PP_BLOCK);
    if(!ready)kids.push(h('p',{className:'empty',textContent:dev.online?'Reading footswitches from the FM9.':'Connect the FM9 to see its footswitches.'}));
    else{const grid=l=>h('div',{className:'fgrid'},...l.map(s=>{const pp=ppOf(s),c=pp!=null?ppv(ppPid('cat',0,pp)):fraw('cat',0,s),t=footLine(0,s),hd=footLine(1,s),col=(pp!=null&&RING[ppv(PP_COLOR+pp)])||FOOT_COLOR[c]||'#5b606c';
        return h('button',{className:'fsw'+(c?'':' none'),style:`--c:${col}`,'aria-label':`Switch ${s+1}${pp!=null?`, this preset's PP# ${pp+1}`:''}, tap ${t||'nothing'}, hold ${hd||'nothing'}`,onclick:()=>{f.sw=s;f.hold=0;f.was=null;watchFoot();drawFoot();$('.scroll',sh).scrollTop=0}},h('small',{textContent:s+1+(pp!=null?` · PP# ${pp+1}`:'')}),h('b',{textContent:t||'Nothing'}),hd?h('span',{textContent:'Hold: '+hd}):null)}));
      kids.push(h('h3',{className:'band',style:'margin-top:0',textContent:'Top row'}),grid([6,7,8]),h('h3',{className:'band',textContent:'Bottom row'}),grid(span(0,6)),h('h3',{className:'band',textContent:'View 2'}),grid([9,10,11]),h('p',{className:'hint',style:'padding:0',textContent:'Layouts are shared by every preset. A switch marked PP# is replaced by this preset\'s own switch. View 2 holds the three switches that do not fit on the FM9 at once.'}))}
  }else{
    const s=f.sw,hd=f.hold,pids=footPids([s],f.layout),ready=pids.every(p=>dev.foot.get(p)!=null)&&dev.values.has(PP_BLOCK);
    if(!ready)kids.push(h('p',{className:'empty',textContent:'Reading this switch.'}));
    else{
      if(!f.was)f.was={foot:new Map(pids.map(p=>[p,dev.foot.get(p)])),pp:[...dev.values.get(PP_BLOCK)]};
      const W=f.was,now=dev.values.get(PP_BLOCK),ppDiff=W.pp.map((v,i)=>now[i]!==v?i:-1).filter(i=>i>=0),footDiff=[...W.foot].filter(([p,v])=>dev.foot.get(p)!==v);
      const A=footAcc(hd,s),pp=A.pp,cat=A.get('cat'),fn=A.get('fn'),C=FOOT_CATS[cat],F=C?.[1][fn],mapPid=PP_MAP+f.layout*12+s;
      const line=(t,v,go)=>can&&go?h('button',{className:'row list',onclick:go},h('span',{className:'nm',textContent:t}),h('span',{className:'val',textContent:v})):h('div',{className:'row',style:'cursor:default'},h('span',{className:'nm',textContent:t}),h('span',{className:'val',style:'display:flex;align-items:center',textContent:v}));
      const changed=ppDiff.length||footDiff.length,where=[ppDiff.length?`preset ${num(dev.preset?.num??0)}`:'',footDiff.length?'every preset':''].filter(Boolean).join(' and ');
      if(can)kids.push(h('div',{className:'note'},h('span',{textContent:changed?`Changed for ${where}.`+(ppDiff.length?' Save the preset to keep it.':''):pp!=null?`Saved with preset ${num(dev.preset?.num??0)}.`:'Applies to every preset.'}),changed?h('button',{className:'link',textContent:'Undo changes',onclick:()=>{for(const i of ppDiff)dev.setPP(i,W.pp[i]);for(const[p,v]of footDiff)dev.setFoot(p,v)}}):null));
      kids.push(line('Switch uses',pp!=null?`This preset's PP# ${pp+1}`:'Shared layout switch',()=>pick('Switch uses',[[-1,'Shared layout switch (every preset)'],...span(0,PP_N).map(i=>[i,"This preset's "+ppTitle(i)])],pp??-1,v=>{if(v!==(pp??-1))dev.setPP(mapPid,v<0?65535:v)})));
      kids.push(line('Type',C?C[0]:'Unknown #'+cat,()=>pick('Type',FOOT_CATS.map((c,i)=>[i,c[0]]).filter(([i])=>FOOT_CATS[i][1].some(q=>!q[3])),cat,i=>{if(i!==cat)footSet(A,i,FOOT_CATS[i][1].findIndex(q=>!q[3]))})));
      if(C&&cat){kids.push(line('Action',F?F[0]:'Unknown #'+fn,()=>pick('Action',C[1].map((q,i)=>[i,q[0]]).filter(([i])=>!C[1][i][3]),fn,i=>{if(i!==fn)footSet(A,cat,i)})));
        if(F?.[3])kids.push(h('p',{className:'hint',style:'padding:0',textContent:(cat===5&&fn!==3?'This action saves the whole preset when you press the switch. ':'')+'Set the details of this action on the FM9.'}));
        else F?.[1].forEach((o,i)=>{const v=A.get('opt',i);kids.push(line(o[0],footText(o,v,dev.names),()=>pick(o[0],()=>footChoices(o,dev.names),v,x=>A.set('opt',i,x))))});
        if(F?.[2].length&&!F[3]){const v=A.get('label'),cust=F[2].indexOf('Custom');kids.push(line('Label on FM9',F[2][v]??'#'+v,()=>pick('Label on FM9',F[2].map((t,i)=>[i,t]).filter(c=>pp!=null||c[1]!=='Custom'),v,x=>A.set('label',0,x))));
          if(pp!=null&&v===cust&&cust>=0){const t=ppGet(hd,pp).text();kids.push(line('Custom label',t||'Not set',async()=>{const n=await ask('Custom label','Up to 10 letters, shown on the FM9 switch.','Set',{value:t,mode:'text'});if(n==null)return;const c=[...n.replace(/[^\x20-\x7e]/g,'').slice(0,10)].map(x=>x.charCodeAt(0));for(let i=0;i<11;i++)A.set('text',i,c[i]||0)}))}}}
      if(pp!=null&&hd===0){const v=ppv(PP_COLOR+pp);kids.push(line('Ring colour',RING_NAMES[v]??'#'+v,()=>pick('Ring colour',RING_NAMES.map((t,i)=>[i,t]),v,x=>dev.setPP(PP_COLOR+pp,x))))}
      if(pp!=null)kids.push(h('p',{className:'hint',style:'padding:0;margin-top:10px',textContent:`PP# ${pp+1} is part of preset ${num(dev.preset?.num??0)}. Other presets use the shared layout switch, or their own PP#.`}));
    }
  }
  sh.replaceChildren(h('div',{className:'bar'},f.sw==null?null:h('button',{className:'close',style:'padding:0 12px 0 0','aria-label':'Back to all switches',textContent:'‹ Back',onclick:()=>{f.sw=null;watchFoot();drawFoot()}}),h('h1',{textContent:f.sw==null?'Footswitches':`${f.layout===8?'Master':'Layout '+(f.layout+1)}, switch ${f.sw+1}`}),h('button',{className:'close',textContent:'Done',onclick:closeFoot})),h('div',{className:'strip'}),
    h('div',{className:'ctl'},f.sw==null?h('div',{className:'seg',role:'group','aria-label':'Layout'},...span(0,9).map(i=>h('button',{textContent:i===8?'M':i+1,'aria-label':i===8?'Master layout':'Layout '+(i+1),'aria-pressed':f.layout===i,onclick:()=>{f.layout=i;watchFoot();drawFoot()}}))):h('div',{className:'seg',role:'group','aria-label':'Press'},...['Tap','Hold'].map((t,i)=>h('button',{textContent:t,'aria-pressed':f.hold===i,onclick:()=>{f.hold=i;drawFoot()}})))),
    h('div',{className:'scroll'},f.sw==null?h('p',{className:'band',style:'margin:0 0 10px;color:var(--ink);font-size:20px',textContent:lname}):null,...kids));
  $('.scroll',sh).scrollTop=top;
}
/* iOS drops the first tap after a touch drag when the touched row was redrawn, unless the page itself listens for touches. */
for(const t of['pointerdown','pointerup','pointercancel','click'])addEventListener(t,()=>{},true);
/* --- block editor --- */
function openBlock(id){closeSheet();dev.open=id;ui.more=false;ui.filter='';dev.read(id);if(blockInfo(id).fam==='NAM')dev.readModels(id);ui.sheet=h('section',{className:'sheet block',role:'dialog','aria-label':blockInfo(id).name});document.body.append(ui.sheet);drawBlock()}
function closeSheet(){closeGlobal();closeFoot();dev.open=null;ui.sheet?.remove();ui.sheet=null}
function drawBlock(){
  const id=dev.open,s=dev.blocks.get(id),b=blockInfo(id);if(!s){closeSheet();return}
  const sh=ui.sheet,top=$('.scroll',sh)?.scrollTop||0,foc=document.activeElement?.classList.contains('search')&&sh.contains(document.activeElement),caret=foc?document.activeElement.selectionStart:0;
  sh.style.setProperty('--c',tape(b.fam));
  const all=CATALOG.params[b.fam]||[],st=dev.stride(id),ok=(b.fam==='NAM'?namParams(all,dev.raw(id,31)):all).filter(p=>p[0]<st),want=MAIN[b.fam]||all.slice(0,8).map(p=>p[0]);
  const main=want.map(i=>ok.find(p=>p[0]===i)).filter(Boolean),f=(ui.filter||'').toLowerCase(),rest=ok.filter(p=>!want.includes(p[0])&&(!f||p[1].toLowerCase().includes(f)));
  const kids=[];
  if(!dev.values.has(id))kids.push(h('p',{className:'empty',textContent:'Reading settings from the FM9.'}));
  else{
    if(b.fam==='NAM')kids.push(modelRow(id),h('p',{className:'hint',style:'margin:8px 0 12px',textContent:'Bass, mid and treble only work when Tonestack Location is PRE or POST.'}));
    kids.push(...main.map(p=>row(id,p)));
    if(!all.length)kids.push(h('p',{className:'empty',textContent:'Bypass and channel work for this block. Its other settings are not mapped yet.'}));
    if(ok.length>main.length){if(ui.more)kids.push(h('input',{className:'search',placeholder:'Find a control',value:ui.filter||'',style:'margin-top:14px',oninput:e=>{ui.filter=e.target.value;drawBlock()}}),...rest.map(p=>row(id,p)));
      else kids.push(h('button',{className:'btn more',textContent:`More controls (${rest.length})`,onclick:()=>{ui.more=true;drawBlock()}}))}
  }
  sh.replaceChildren(h('div',{className:'bar'},h('h1',{textContent:b.name}),h('button',{className:'close',textContent:'Done',onclick:closeSheet})),h('div',{className:'strip'}),
    h('div',{className:'ctl'},h('button',{className:'onoff'+(s.bypassed?' off':''),'aria-pressed':!s.bypassed,textContent:s.bypassed?'Bypassed':'On',onclick:()=>dev.setBypass(id,!s.bypassed)}),
      s.channels>1?h('div',{className:'seg',role:'group','aria-label':'Channel'},...[...Array(s.channels)].map((_,i)=>h('button',{textContent:'ABCD'[i],'aria-label':'Channel '+'ABCD'[i],'aria-pressed':s.channel===i,onclick:()=>dev.setChannel(id,i)}))):null),
    h('div',{className:'scroll'},...kids));
  $('.scroll',sh).scrollTop=top;if(foc){const q=$('.search',sh);q?.focus();q?.setSelectionRange(caret,caret)}
}
/* NAM models live on the FM9, so their names come from it. Slots count from 1, as in FM9-Edit. */
function modelRow(id){
  const raw=dev.raw(id,NAM_SLOT),l=dev.models,used=n=>n&&n!=='<EMPTY>',name=used(l?.[raw])?l[raw]:'Slot '+(raw+1);
  return h('button',{className:'row list',onclick:()=>l?pick('NAM model',l.map((n,i)=>[i,`${i+1}. ${n}`]).filter(([i])=>used(l[i])),raw,i=>dev.setList(id,NAM_SLOT,i)):dev.readModels(id)},h('span',{className:'nm',textContent:'Model'}),h('span',{className:'val',textContent:l?name:'Reading names'}));
}
function row(id,p){
  const raw=dev.raw(id,p[0]);
  if(P.isList(p)){let l=CATALOG.enums[p[3]];
    return h('button',{className:'row list',onclick:()=>l.length===2?(dev.setList(id,p[0],raw?0:1),id===GLOBAL||drawBlock()):pick(p[1],l.map((n,i)=>[i,n]),raw,i=>dev.setList(id,p[0],i))},h('span',{className:'nm',textContent:p[1]}),h('span',{className:'val',textContent:l[raw]??'–'}))}
  const cabs=blockInfo(id).fam==='CABINET'&&(p[0]===4||p[0]===5)?cabList(id,p[0]):null;
  if(cabs)return h('button',{className:'row list',onclick:()=>pick('Cab',cabs.map((n,i)=>[i,n]),raw,i=>{dev.setKnob(id,p,i);drawBlock()})},h('span',{className:'nm',textContent:'Cab '+(p[0]-3)}),h('span',{className:'val',textContent:cabs[raw]??'#'+raw}));
  let v=P.toDisplay(p,raw);const val=h('button',{className:'val',textContent:P.format(p,v)}),fill=h('div',{className:'fill'}),el=h('div',{className:'row',role:'slider',tabIndex:0,'aria-label':p[1],'aria-valuemin':p[3],'aria-valuemax':p[4]},fill,h('span',{className:'nm',textContent:p[1]}),val);
  const show=()=>{fill.style.transform=`scaleX(${P.toNorm(p,v)})`;val.textContent=P.format(p,v);el.setAttribute('aria-valuenow',+v.toFixed(3));el.setAttribute('aria-valuetext',val.textContent)};show();
  const set=x=>{x=Math.min(p[4],Math.max(p[3],x));if(p[7])x=Math.round(x);if(x!==v){v=x;show();dev.setKnob(id,p,v)}};
  const at=n=>{n=Math.min(1,Math.max(0,n));return p[6]?p[3]*Math.pow(p[4]/p[3],n):p[3]+n*(p[4]-p[3])};
  /* Relative drag: touching a row never jumps the sound. Vertical movement still scrolls. */
  let sx=0,sy=0,n0=0,on=false,down=false;
  el.addEventListener('pointerdown',e=>{down=true;on=false;sx=e.clientX;sy=e.clientY;n0=P.toNorm(p,v)});
  el.addEventListener('pointermove',e=>{if(!down)return;const dx=e.clientX-sx;if(!on){if(Math.abs(dx)<7||Math.abs(dx)<Math.abs(e.clientY-sy))return;on=true;sx=e.clientX;ui.dragging=true;el.classList.add('drag');el.setPointerCapture(e.pointerId);return}set(at(n0+dx/(el.clientWidth*1.15)))});
  const end=()=>{down=false;if(on){ui.dragging=false;el.classList.remove('drag');setTimeout(()=>on=false,0)}};el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
  el.addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];if(d){e.preventDefault();set(p[7]?v+d:at(P.toNorm(p,v)+d*(e.shiftKey?.1:.01)))}});
  val.addEventListener('click',async()=>{if(on)return;const u=P.unit(p),r=await ask(p[1],`Type a value from ${P.format(p,p[3])} to ${P.format(p,p[4])}.${u==='Hz'?' Use Hz.':u==='ms'?' Use ms.':''}`,'Set',{value:+v.toFixed(3),mode:p[3]<0?'text':'decimal'});const x=parseFloat(String(r??'').replace(',','.').replace('−','-'));if(!isNaN(x))set(x)});
  return el;
}
function cabList(id,pid){const bank=CATALOG.enums[(CATALOG.params.CABINET.find(q=>q[0]===pid-4))[3]][dev.raw(id,pid-4)];return CATALOG.cabs[bank]||null}
/* --- searchable list --- */
function pick(title,items,cur,cb,opts={}){
  const list=h('div'),q=h('input',{className:'search',placeholder:opts.ph||'Search',autocapitalize:'off',autocomplete:'off',spellcheck:false});
  const sheet=h('section',{className:'sheet',role:'dialog','aria-label':title,style:'z-index:6'},h('div',{className:'bar'},h('h1',{textContent:title}),h('button',{className:'close',textContent:'Cancel',onclick:()=>close()})),h('div',{style:'padding:4px 16px 0'},q),h('div',{className:'scroll'},list));
  const close=()=>{sheet.remove();ui.presetList=null};
  const draw=()=>{const f=q.value.trim().toLowerCase(),src=typeof items==='function'?items():items,m=src.filter(([i,n])=>!f||n.toLowerCase().includes(f)||(opts.num&&num(i).includes(f)));
    list.replaceChildren(...(m.length?m.map(([i,n])=>h('button',{className:'item','aria-current':i===cur,onclick:()=>{close();cb(i)}},opts.num?h('span',{textContent:num(i)}):null,n||(opts.num?'Not read yet':''))):[h('p',{className:'empty',textContent:'Nothing matches that search.'})]))};
  q.addEventListener('input',draw);draw();document.body.append(sheet);$('[aria-current=true]',list)?.scrollIntoView({block:'center'});return draw;
}
function openPresets(){if(!dev.online)return;if(Object.keys(dev.names).length<500)dev.scanNames();
  ui.presetList=pick('Presets',()=>[...Array(512)].map((_,i)=>[i,dev.names[i]]).map(([i,n])=>[i,n||'']),dev.preset?.num,n=>go(n),{num:true,ph:'Name or number'})}
async function go(n){if(dev.dirty&&!await ask('Leave this preset?','Your unsaved edits will be lost.','Leave'))return;closeSheet();dev.load(n)}
async function start(kind){
  closeSheet();ui.err='';kind=kind||['native','web'].find(k=>Transports[k].available());
  if(!kind){dev.kind=null;dev.reset();ui.err="This browser can't reach USB MIDI. On iPhone, open this page in a MIDI browser app such as MIDIWeb Browser.";drawAll();return}
  try{const c=dev.connect(kind);drawAll();await c}catch(e){ui.err='MIDI access was refused. Allow MIDI and SysEx for this page, then reload.';console.warn(e)}drawAll();
}
function drawAll(){drawHead();drawScenes();drawMain()}
$('#prev').onclick=()=>dev.preset&&go((dev.preset.num+511)%512);$('#next').onclick=()=>dev.preset&&go((dev.preset.num+1)%512);$('#preset').onclick=openPresets;
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{ui.tab=b.dataset.t;document.querySelectorAll('nav button').forEach(x=>x===b?x.setAttribute('aria-current','page'):x.removeAttribute('aria-current'));$('#main').scrollTo(0,0);watchTab();drawScenes();drawMain()});
if(/[?#]demo/.test(location.href))start('demo');
else{start();if(!dev.kind){let n=0;const t=setInterval(()=>{if(dev.kind||++n>20)clearInterval(t);else if(['native','web'].some(k=>Transports[k].available())){clearInterval(t);start()}},250)}}
addEventListener('resize',()=>{clearTimeout(ui.rt);ui.rt=setTimeout(drawMain,120)});
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(e=>console.warn('Offline copy unavailable',e));
