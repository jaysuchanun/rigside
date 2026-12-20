"""Reduce the Apache-2.0 forgefx-midi FM9 catalogue to what the app needs -> src/catalog.js"""
import json,re,collections,pathlib
here=pathlib.Path(__file__).parent
d=json.load(open(here/'fm9-catalog.json'))['data']
R,E=d['FM9_RANGES'],d['FM9_ENUM_OVERRIDES']
BLOCKS=[('INPUT',37,5,'Input','In'),('OUTPUT',42,4,'Output','Out'),('COMP',46,4,'Compressor','Comp'),('GEQ',50,4,'Graphic EQ','GEQ'),('PEQ',54,4,'Parametric EQ','PEQ'),
('DISTORT',58,4,'Amp','Amp'),('CABINET',62,4,'Cab','Cab'),('REVERB',66,4,'Reverb','Reverb'),('DELAY',70,4,'Delay','Delay'),('MULTITAP',74,4,'Multitap Delay','Multi'),
('CHORUS',78,4,'Chorus','Chorus'),('FLANGER',82,4,'Flanger','Flange'),('ROTARY',86,4,'Rotary','Rotary'),('PHASER',90,4,'Phaser','Phaser'),('WAH',94,4,'Wah','Wah'),
('FORMANT',98,4,'Formant','Formnt'),('VOLUME',102,4,'Volume/Pan','Vol'),('TREMOLO',106,4,'Pan/Tremolo','Trem'),('PITCH',110,4,'Pitch','Pitch'),('FILTER',114,4,'Filter','Filter'),
('FUZZ',118,4,'Drive','Drive'),('ENHANCER',122,4,'Enhancer','Enhnc'),('MIXER',126,4,'Mixer','Mixer'),('SYNTH',130,4,'Synth','Synth'),('VOCODER',134,4,'Vocoder','Vocod'),
('MEGATAP',138,4,'Megatap Delay','Mega'),('CROSSOVER',142,4,'Crossover','Xover'),('GATE',146,4,'Gate/Expander','Gate'),('RINGMOD',150,4,'Ring Modulator','Ring'),
('MULTICOMP',154,4,'Multiband Comp','MBComp'),('TENTAP',158,4,'Ten-Tap Delay','TenTap'),('RESONATOR',162,4,'Resonator','Reson'),('LOOPER',166,4,'Looper','Looper'),
('TONEMATCH',170,4,'Tone Match','TMatch'),('RTA',174,4,'Analyzer','RTA'),('PLEX',178,4,'Plex Delay','Plex'),('FDBKSEND',182,4,'Send','Send'),('FDBKRET',186,4,'Return','Return'),
('MULTIPLEXER',191,4,'Multiplexer','Mux'),('IRPLAYER',195,4,'IR Player','IR'),('NAM',206,2,'NAM','NAM')]
enums=[];eidx={}
def ei(l):
  k=json.dumps(l)
  if k not in eidx: eidx[k]=len(enums); enums.append([str(x).strip() for x in l])
  return eidx[k]
HIDE=re.compile(r'(^|_)(BYPASS|BYPASSMODE|SCENEIGNORE|VERSION|GLOBALMIX|LEARN|AUTO_ALIGN)$|MON$')
fams={}
for fam,*_ in BLOCKS:
  rows=[]
  ps=[p for p in d['FM9_PARAMS'] if p['family']==fam and p['paramId']<1000]
  lab=collections.Counter(p.get('displayLabel') for p in ps)
  for p in ps:
    pid=p['paramId']; r=R.get(fam,{}).get(str(pid)); sym=p['name'].split('_',1)[-1]
    if not r or r['displayMin']==r['displayMax'] or HIDE.search(sym): continue
    en=E.get(fam,{}).get(str(pid)); tc=r.get('typecode') or 0
    if not tc: continue
    isen=r['kind']=='enum' or (en and tc&0xff in(0x10,0xb0,0xc0))
    if isen and not en: continue
    nice=sym.replace('_',' ').capitalize()
    l=p.get('displayLabel')
    if fam=='GEQ' and sym.startswith('GAIN'): l='Band '+sym[4:]
    elif sym=='TYPE' or (sym=='MODEL' and not l): l='Type' if sym=='TYPE' else 'Model'
    elif not l: l=nice
    elif lab[l]>1: l=f'{l} ({nice})' if nice.lower()!=l.lower() else l
    if isen: rows.append([pid,l,1,ei(en)]); continue
    nib=(tc>>4)&15
    tp=r.get('taper'); log=1 if r['displayMin']>0 and (tp=='log' or (tp is None and nib==4)) else 0
    lit=1 if nib in(1,2) else 0                       # device answers with the literal integer
    row=[pid,l,0,round(r['displayMin'],6),round(r['displayMax'],6),tc,log,lit]
    rows.append(row)
  fams[fam]=rows
for r in fams['DISTORT']:
  r[1]={11:'Gain',1:'Level',80:'Overdrive'}.get(r[0],r[1])
# NAM arrived in firmware 13.00, after the forgefx catalogue. Numbers and ranges as the FM9 itself reports them.
fams['NAM']=[[1,'Level',0,-80,20,0x181,0,0],[2,'Balance',0,-100,100,0x91,0,0],[11,'Input Gain',0,-20,20,0x132,0,0],[12,'Polarity',1,ei(['NORMAL','INVERT'])],
[13,'Tonestack Location',1,ei(['PRE','POST','OFF'])],[14,'Tonestack Type',1,ei(['ACTIVE','BROWNFACE','BLACKFACE','BASSGUY','TOP BOOST','PLEXI','USA MARK IV','USA PRE LD2','RECTO ORANGE','RECTO RED','SKYLINE','PVH 6160'])],
[15,'Bass',0,0,10,0x32,0,0],[16,'Mid',0,0,10,0x32,0,0],[17,'Treble',0,0,10,0x32,0,0],[18,'Input Select',1,ei(['LEFT','RIGHT','SUM L+R'])],[19,'Bright',0,-10,10,0x32,0,0],[20,'Bright Cap',0,10,10000,0x841,1,0],
*[[22+i,f'EQ Band {i}',0,-12,12,0x132,0,0] for i in range(1,9)],[31,'EQ Type',1,ei(['8 Band','5 Band'])]]
# Global settings (effect 1), numbers and ranges as the FM9 itself reports them.
G=[[1,'Reverb Mix',0,50,150,0x531,0,0],[2,'Effects Mix',0,50,150,0x531,0,0],[3,'Cabinet Modeling',1,ei(['ACTIVE','BYPASSED'])],[4,'Power Amp Modeling',1,ei(['ON','OFF'])],[5,'Tuner Calibration',0,430,450,0x231,0,0],
[6,'Tuner Mute',1,ei(['OFF','OUTPUT','INPUT'])],[7,'Spillover',1,ei(['OFF','DELAY','REVERB','DLY & REV','ALL'])],[50,'Noisegate Offset',0,-40,40,0x132,0,0],[51,'Tap Tempo',1,ei(['AVERAGE','LAST TWO'])],
[71,'Output 2 Copies Output 1',1,ei(['OFF','ON'])],[116,'Output 3 Copies Input 1',1,ei(['OFF','ON'])],[119,'Default Scene',1,ei(['AS SAVED']+[f'SCENE {i}' for i in range(1,9)])]]
for o in (1,2,3):
  G+=[[58+o,f'Output {o} Mode',1,ei(['STEREO','SUM L+R','COPY L->R']+(['MUTE'] if o<3 else []))],[62+o,f'Output {o} Phase',1,ei(['NORMAL','INVERT'])],
    [66+o,f'Output {o} '+('Level' if o<3 else 'Boost/Pad'),1,ei(['+4 dBu','-10 dBV'] if o<3 else ['0 dB','6 dB','12 dB','18 dB'])],[8660+o,'EQ Type',1,ei(['OFF','GRAPHIC','PARAMETRIC'])],[14+11*o,'Level',0,-12,12,0x162,0,0]]
  G+=[[4+11*o+i,f,0,-12,12,0x132,0,0] for i,f in enumerate(['31 Hz','63 Hz','125 Hz','250 Hz','500 Hz','1 kHz','2 kHz','4 kHz','8 kHz','16 kHz'])]
  b=8664+15*(o-1)
  for i in range(5): G+=[[b+i,'Frequency',0,200 if i==4 else 20,2000 if i==0 else 20000,0x242,1,0],[b+5+i,'Q',0,.1,10,0x43,1,0],[b+10+i,'Gain',0,-20,20,0x132,0,0]]
G+=[[8709,'Input 1 Gain',0,.1,10,0x43,1,0],*[[54+i,f'Input {i} Sensitivity',0,0,100,0x531,0,0] for i in (1,2,3)],*[[136+i,f'USB {2*i-1}/{2*i}',0,-40,20,0x162,0,0] for i in (1,2,3,4)],[145,'SPDIF',0,-40,20,0x162,0,0]]
OO=ei(['OFF','ON'])
G+=[[79,'MIDI Channel',1,ei([*map(str,range(1,17)),'OMNI'])],[80,'Program Change',1,OO],[81,'Ignore Redundant PC',1,OO],[82,'MIDI PC Offset',0,0,383,0x20,0,1],[83,'Display Offset',1,ei(['0','1'])],
[84,'Send MIDI PC',1,ei(['OFF',*[f'CHAN {i}' for i in range(1,17)],'OMNI'])],[107,'Scene Revert',1,OO],[118,'Effect Bypass Mode',1,ei(['VALUE','TOGGLE'])],[127,'Send Realtime SysEx',1,OO],
[14903,'Receive MIDI Clock',1,ei(['OFF','MIDI','USB'])],[14904,'Send MIDI Clock',1,ei(['OFF','MIDI','USB','BOTH'])]]
fams['GLOBAL']=G
out={'blocks':BLOCKS,'params':fams,'enums':enums,'cabs':d['FM9_CAB_IRS']}
(here.parent/'src/catalog.js').write_text('// Generated by tools/make_catalog.py from forgefx-midi (Apache-2.0). See NOTICE.txt\nconst CATALOG='+json.dumps(out,separators=(',',':'),ensure_ascii=False)+';\n')
print(sum(map(len,fams.values())),'params',len(enums),'enums')
