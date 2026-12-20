/* Footswitch layouts: effect 199. Nine layouts (the last is the Master Layout) of twelve switches, each with a tap and a hold action. */
const FOOT=199,FOOT_LAYOUTS=9,FOOT_SW=12;
/* Where each field starts: [tap, hold]. Options take six numbers per switch, the rest one. */
const FOOT_AT={cat:[0,972],fn:[108,1080],label:[216,1188],opt:[324,1296]};
const footPid=(field,hold,layout,sw,i=0)=>{const c=layout*FOOT_SW+sw;return FOOT_AT[field][hold]+(field==='opt'?c*6+i:c)};
/* Not yet compared with a real FM9, so a real one is view-only. FOOT_FIRST: 1 if scenes, layouts and so on are stored counting from 0. */
const FOOT_CHECKED=true,FOOT_FIRST=0; // FM9 13.00, Dec 2026: numbers are stored as shown (Scene 1 = 1)
/* Footswitch effects use the FM9's own list (read from an FM9 13.00), not block numbers. Each entry: short name, first block id. */
const FOOT_FX=(()=>{const fam={Amp:58,Cab:62,Chorus:78,Comp:46,Delay:70,Drive:118,Enhance:122,'FB Rtn':186,'FB Send':182,Filter:114,Flanger:82,Formant:98,Gate:146,GEQ:50,In:37,Looper:166,Megatap:138,Mixer:126,MultCmp:154,MultDly:74,MultPlx:191,NAM:206,Out:42,PEQ:54,Phaser:90,Pitch:110,Plex:178,Reso:162,Reverb:66,RingMod:150,Rotary:86,Synth:130,'Ten-Tap':158,TremPan:106,'Vol/Pan':102,Wah:94,'X-Over':142};
  const l=[];for(const[n,c]of[['Amp',2],['Cab',2],['Chorus',2],['Comp',2],['Controllers',0],['Delay',2],['Drive',3],['Enhance',2],['FB Rtn',2],['FB Send',2],['Filter',4],['Flanger',2],['Formant',2],['Gate',4],['GEQ',4],['In',4],['Looper',0],['Megatap',2],['Mixer',4],['MultCmp',2],['MultDly',2],['MultPlx',2],['NAM',2],['Out',3],['PEQ',4],['Phaser',2],['Pitch',1],['Plex',1],['Reso',2],['Reverb',2],['RingMod',1],['Rotary',2],['Synth',1],['Ten-Tap',2],['TremPan',2],['Vol/Pan',4],['Wah',2],['X-Over',2]])
    if(!c)l.push(fam[n]?fam[n]:null);else for(let i=0;i<c;i++)l.push(fam[n]+i);return l})();
const footFxName=i=>{const id=FOOT_FX[i];return id===undefined?null:id===null?'Controllers':blockInfo(id).name};
const ON=['Off','On'],WRAP=['Wrap','No Wrap'],LOAD=['None','Current','First'],SONG=['None','First'],CS=['CS1','CS2','CS3','CS4','CS5','CS6'];
const L_TOG=['Destination Name','Both #','Destination #','Current Name','Current #','Custom'],L_INC=['Destination Name','Action','Destination #','Current Name','Current #','Custom'],L_FN=['Function','Custom'],L_NAME=['Name','Custom'],L_DEST=['Destination Name','Custom'];
/* Option kinds: n number from-to, s signed step, l list, p preset, b block, c channel. A last `true` marks functions whose options are not known: shown, never offered. */
const n_=(t,a,b)=>[t,'n',a,b],s_=m=>['Step','s',-m,m],l_=(t,l)=>[t,'l',l],inc=(m,a,b,...x)=>[s_(m),l_('Wrap',WRAP),n_('Lower limit',a,b),n_('Upper limit',a,b),...x];
const FOOT_CATS=[
  ['Unassigned',[['Nothing',[],[]]]],
  ['Bank',[['Select',[],['Number','Custom'],true],['Toggle',[],[],true],['Step',[],[],true]]],
  ['Preset',[['Select by number',[['Preset','p'],l_('Press again for previous',ON)],['Name','Number','Custom']],['Select in bank',[n_('Position in bank',1,12),l_('Press again for previous',ON)],['Name','P#','Number','Custom']],
    ['Toggle by number',[['First preset','p'],['Second preset','p']],L_TOG],['Toggle in bank',[n_('First position',1,12),n_('Second position',1,12)],L_TOG],['Step',[s_(10),l_('Wrap',WRAP),['Lower limit','p'],['Upper limit','p']],L_INC]]],
  ['Scene',[['Select',[n_('Scene',1,8),l_('Press again for previous',ON)],['Name','Number','Custom']],['Toggle',[n_('First scene',1,8),n_('Second scene',1,8)],L_TOG],['Step',inc(4,1,8),L_INC]]],
  ['Effect',[['Bypass',[['Effect','b']],['Long Name','Short Name','Long Name + Channel','Short Name + Channel','Custom']],['Channel select',[['Effect','b'],['Channel','c'],l_('Press again',['Off','Smart Bypass','Previous Channel'])],['Short Name + Channel','Long Name + Channel','Custom']],
    ['Channel toggle',[['Effect','b'],['First channel','c'],['Second channel','c']],['Both Channels','Destination Channel','Current Channel','Custom']],['Channel step',[['Effect','b'],s_(2),l_('Wrap',WRAP),['Lower limit','c'],['Upper limit','c']],['Action','Destination Channel','Current Channel','Custom']]]],
  ['Utility',[['Tuner',[],L_FN],['Tap tempo',[],L_FN],['Amp level and save',[],[],true],['Reveal hold',[],[],true],['Scene level and save',[],[],true]]],
  ['Layout',[['Select',[n_('Layout',1,9),n_('View',1,2)],L_NAME],['Master layout',[n_('View',1,2)],L_FN],['Step',inc(4,1,9,n_('View',1,2)),['Action','Custom']]]],
  ['Control switch',[['Momentary',[l_('Control switch',CS)],L_FN],['Latching',[l_('Control switch',CS)],L_FN]]],
  ['Looper',['Record','Play/Stop','Reverse','Once','Undo/Erase','Half speed'].map(t=>[t,[],L_FN])],
  ['Per-preset',[['Placeholder',[n_('Preset switch',1,24)],[]]]],
  ['View',[['Select',[n_('View',1,2)],['Destination','Custom']],['Step',inc(1,1,2),['Action','Custom']]]],
  ['Setlist',[['Select',[n_('Setlist',1,4),l_('Song load',SONG)],L_NAME],['Toggle',[n_('First setlist',1,4),n_('Second setlist',1,4),l_('Song load',SONG)],L_DEST],['Step',inc(1,1,4,l_('Song load',SONG)),L_DEST]]],
  ['Song',[['Select in set',[n_('Song',1,32)],L_NAME],['Toggle in set',[n_('First song',1,32),n_('Second song',1,32)],L_DEST],['Step in set',inc(10,1,32),L_DEST]]],
  ['Song section',[['Select',[n_('Section',1,6)],L_NAME],['Toggle',[n_('First section',1,6),n_('Second section',1,6)],L_DEST],['Step',inc(6,1,6),L_DEST]]],
];
const FOOT_COLOR=['#5b606c','#e8dc7a','#9fd8a4','#ef8a80','#83d3e0','#8fb4ee','#f2d277','#c9a6ee','#ff9466','#c9ccd3','#83cfc9','#f0a8cd','#f0a8cd','#f0a8cd'];
/* Every choice for an option as [stored number, text] */
function footChoices([,k,a,b],names={}){
  const r=(x,y)=>[...Array(y-x+1)].map((_,i)=>x+i);
  if(k==='n')return r(a,b).map(v=>[v-FOOT_FIRST,String(v)]);
  if(k==='s')return r(a,b).filter(Boolean).map(v=>[v&0xffff,v>0?'+'+v:'−'+-v]);
  if(k==='l')return a.map((t,i)=>[i,t]);
  if(k==='c')return['A','B','C','D'].map((t,i)=>[i,t]);
  if(k==='p')return r(0,511).map(v=>[v,String(v).padStart(3,'0')+(names[v]?' '+names[v]:'')]);
  return FOOT_FX.map((_,i)=>[i,footFxName(i)]);
}
const footText=(opt,raw,names)=>raw==null?'–':(footChoices(opt,names).find(c=>c[0]===raw)||[0,'#'+raw])[1];
/* Per-preset switches PP# 1-24, stored in each preset (effect 200). Layout read from an FM9 13.00 and matched against FM9-Edit. */
const PP_BLOCK=200,PP_N=24,PP_MAP=960,PP_COLOR=1069; // PP_MAP: which PP# (from 0, 65535 none) replaces each layout switch
const PP_AT={cat:[0,216],fn:[24,240],label:[48,264],opt:[72,288],text:[432,696]};
const ppPid=(k,hold,pp,i=0)=>PP_AT[k][hold]+pp*(k==='opt'?6:k==='text'?11:1)+i;
const RING_NAMES=['Default','Red','Orange','Yellow','Green','Blue','Cyan','Purple','White','Pink','Turquoise','Lime'];
const RING=[null,'#ef6f6c','#ff9a4d','#f2d64b','#6fd17a','#5b8cff','#5fd3e6','#a77bf0','#f2f2f2','#ff8fc8','#40d0b0','#b6e05a'];
/* What the FM9 shows on a switch: its custom label, a scene's name, or a summary. get(field,i) reads one value; get.text() the custom label. */
function footLabel(get,ctx){
  const cat=get('cat'),fn=get('fn'),F=FOOT_CATS[cat]?.[1][fn],lab=F?.[2][get('label')];
  if(lab==='Custom'&&get.text){const t=get.text();if(t)return t}
  if(cat===3&&fn===0&&(lab??'Name')==='Name'){const n=ctx.scenes?.[get('opt',0)-1-FOOT_FIRST];if(n)return n}
  return footSummary(cat,fn,i=>get('opt',i),ctx.names);
}
/* One line for a switch, such as "Scene 3" or "Drive 1 on/off" */
function footSummary(cat,fn,opt,names){
  const c=FOOT_CATS[cat];if(!c)return cat==null?'':'Unknown';if(!cat)return'';
  const f=c[1][fn];if(!f)return c[0];const o=f[1],t=i=>footText(o[i],opt(i),names);
  if(f[3]||!o.length)return['Utility','Looper'].includes(c[0])?f[0]:c[0]+' '+f[0].toLowerCase();
  if(cat===4)return fn===0?t(0)+' on/off':fn===1?`${t(0)} ch ${t(1)}`:fn===2?`${t(0)} ch ${t(1)}/${t(2)}`:`${t(0)} ch ${t(1)}`;
  if(cat===7)return t(0)+(fn?'':' momentary');
  if(cat===6&&fn===1)return'Master layout';
  if(f[0].startsWith('Toggle'))return`${c[0]} ${t(0)} / ${t(1)}`;
  return`${c[0]} ${t(0)}`;
}
