// Short mono one-shots, generated once on first use. The melody shares the
// music's D / B minor palette. Each layer has its own attack and decay.
const rate=24000
const ring=(hz,ms,level,at=0,to=hz,rise=3)=>({hz,ms,level,at,to,rise})
const air=(...args)=>({...ring(...args),noise:true})
const chime=(hz,at,level,ms)=>[
  ring(hz,ms,level,at,hz,9),ring(hz*2.004,ms*.58,level*.28,at),
  ring(hz*3.01,ms*.31,level*.12,at)
]
const sounds={
  // Weapon release and contact are independent. A missed swing has no thud.
  swing:[air(680,154,.054,0,320,36)],
  slash:[air(1500,175,.041,0,420,38),ring(680,112,.012,26,330,10)],
  stab:[air(2300,100,.042,0,810,18),ring(930,69,.011,12,600)],
  crush:[air(580,195,.055,0,320,44),ring(153,153,.023,9,81,36)],
  ranged:[air(2200,82,.034),ring(313,187,.034,0,229),ring(626,109,.016,3,441)],
  magic:[air(890,225,.026,0,1930,44),ring(370,251,.029,0,880,39),ring(739,261,.013,15,1175,60)],
  hit:[air(2500,89,.036),ring(195,161,.048,0,84),ring(1230,127,.015,4)],
  arrowHit:[air(1700,77,.036),ring(214,113,.046,0,122),ring(478,104,.023,6,360)],
  spellHit:[air(2200,162,.031),ring(173,226,.044,0,64),ring(880,215,.02,0,584)],
  hurt:[air(810,146,.036),ring(151,241,.061,0,63,6),ring(252,143,.018,5,134)],
  block:[air(1400,81,.022),ring(486,111,.023),ring(1164,132,.013,4)],
  // A pick's bright overtones and loose stone, a split log, water drops.
  mine:[air(2400,87,.034),ring(282,133,.043,0,145),ring(1350,264,.018),
    ring(2011,111,.01),air(1650,62,.023,90),air(1140,74,.019,142)],
  wood:[air(1900,87,.034),ring(235,148,.051,0,161),ring(496,74,.018),
    air(1450,127,.031,42,800),ring(322,97,.021,51,258)],
  fish:[air(1730,216,.03,0,850,21),ring(398,124,.038,3,776),
    ring(686,102,.026,69,1130),ring(523,91,.019,143,823)],
  fire:[air(2810,312,.025,0,1560,22),air(1730,43,.037,77),air(3100,44,.025,127)],
  smith:[air(2500,76,.03),ring(344,128,.04),ring(884,305,.026),ring(1715,237,.013)],
  craft:[air(1640,146,.036,0,2830,19),air(2400,116,.029,71,870,8),ring(394,84,.022,82)],
  loot:[ring(1175,142,.024),ring(2148,67,.009),ring(1480,195,.022,51),air(2510,65,.018,49)],
  kill:[ring(185,331,.041,0,123,8),...chime(440,14,.026,257),...chime(294,94,.036,338)],
  heal:[ring(440,344,.029,0,494,43),ring(587,294,.023,86,591,55)],
  level:[...chime(294,0,.04,524),...chime(440,96,.036,463),...chime(494,173,.032,370),
    ...chime(587,271,.041,648),ring(294,654,.029,272,294,45)],
  death:[ring(196,780,.051,0,73,35),ring(293,640,.029,24,110,58),air(935,514,.022,0,375,39)],
  dragonPet:[ring(740,150,.024,0,1270),ring(1120,210,.018,130,860)],
  grave:[ring(392,450,.05)]
}

function synthesize(ctx,layers){
  const size=Math.ceil(Math.max(...layers.map(l=>l.at+l.ms))*rate/1000)
  const buffer=ctx.createBuffer(1,size,rate)
  const pcm=buffer.getChannelData(0)
  let seed=401
  for(const {hz,ms,level,at,to,rise,noise} of layers){
    const start=Math.round(at*rate/1000),length=Math.floor(ms*rate/1000)
    const attack=Math.round(rise*rate/1000)
    const fall=Math.exp(-4.5/(length-attack))
    let phase=0,low=0,base=0,env=1
    for(let i=0;i<length;i++){
      const step=(hz+(to-hz)*i/length)*2*Math.PI/rate
      let sample
      if(noise){
        // A sweep of band-limited air, deterministic across clients.
        seed=(Math.imul(seed,1664525)+1013904223)>>>0
        low+=step*(seed/2147483648-1-low)
        base+=step*.22*(low-base)
        sample=(low-base)*1.8
      }else{
        phase+=step
        sample=Math.sin(phase)
      }
      if(i>=attack)env*=fall
      const fade=Math.min(1,i/attack,(length-i-1)/120)
      pcm[start+i]+=sample*level*fade*env
    }
  }
  return buffer
}

const skills={
  mineXP:'mine',woodXP:'wood',fishXP:'fish',cookXP:'fire',fireXP:'fire',smithXP:'smith',
  herbXP:'craft',leatherXP:'craft',tailorXP:'craft',inscriptionXP:'craft',fletchXP:'craft',
  jewelXP:'craft',enchantXP:'craft',alchemyXP:'craft'
}
const skillKeys=Object.keys(skills)

// Realm remaps the local player to "hero" like Solo. Kill receipts belong
// only to the winner, but their actorId names the defeated actor.
function cue(e,items){
  const own=e.actorId==='hero'
  switch(e.type){
    case 'attack':{
      if(!own&&e.targetId!=='hero')return
      if(e.style==='magic'||e.style==='ranged')return e.style
      const type=items[e.weapon]?.type
      return ['slash','stab','crush'].includes(type)?type:'swing'
    }
    case 'damage':
      if(!own&&e.sourceId!=='hero')return
      if(!(e.amount>0))return e.outcome==='blocked'?'block':undefined
      if(own)return 'hurt'
      return e.style==='magic'?'spellHit':e.style==='ranged'?'arrowHit':'hit'
    case 'heal':if(own&&e.amount>0)return 'heal';break
    case 'kill':return 'kill'
    case 'dragonPet':case 'loot':case 'level':case 'death':if(own)return e.type
  }
}

export function createEffects(ctx,game,items,initialVolume){
  const bus=ctx.createGain()
  let mix=initialVolume
  bus.gain.value=mix
  bus.connect(ctx.destination)
  const cache=new Map(),next=new Map(),voices=new Set()
  const previous=skillKeys.map(key=>game[key])
  function volume(value){
    if(value===mix)return
    mix=value
    const now=ctx.currentTime
    bus.gain.setTargetAtTime(mix,now,.004)
    if(!mix)for(const source of voices)source.stop(now+.024)
  }
  function play(name,group=name,delay=0,custom){
    if(!mix||ctx.state!=='running')return
    const now=ctx.currentTime
    if(now<next.get(group))return
    // Keep headroom for a grave warning even during a dense combat round.
    if(voices.size>=5&&name!=='grave'&&name!=='death'&&name!=='level')return
    next.set(group,now+(group==='level'?.85:group==='reward'?.25:.09))
    if(!cache.has(name))cache.set(name,synthesize(ctx,custom||sounds[name]))
    const source=ctx.createBufferSource()
    source.buffer=cache.get(name)
    source.connect(bus)
    voices.add(source)
    source.onended=()=>{voices.delete(source);source.disconnect()}
    source.start(now+delay)
  }
  function frame(events){
    // Skills publish XP totals, not combat-style events. Follow the player's
    // confirmed gains, never a timer or an attempted action. Track while muted.
    let skill
    for(let i=0;i<skillKeys.length;i++){
      const key=skillKeys[i],xp=game[key]
      if(xp>previous[i]&&Number.isFinite(previous[i]))skill=skills[key]
      previous[i]=xp
    }
    if(!mix||ctx.state!=='running')return
    if(skill)play(skill,'skill')
    if(!events.length)return
    // Coalesce snapshot bursts and automatic heals on a kill.
    const batch=new Set()
    for(const e of events){
      const name=cue(e,items)
      if(name)batch.add(name)
    }
    if(batch.has('death'))return play('death')
    if(batch.has('hurt'))play('hurt')
    const attack=['slash','stab','crush','swing','ranged','magic'].find(name=>batch.has(name))
    if(attack)play(attack,'attack')
    const contact=['hit','arrowHit','spellHit','block'].find(name=>batch.has(name))
    if(contact)play(contact,'contact',attack&&contact==='hit'?.038:0)
    if(batch.has('level'))play('level','level',.06)
    else{
      const reward=['kill','loot','heal','dragonPet'].find(name=>batch.has(name))
      if(reward)play(reward,'reward',contact?.06:0)
    }
  }
  return {
    frame,volume,
    warn:()=>play('grave'),
    tone:(hz,end,seconds)=>play('ui'+hz,'ui',0,[ring(hz,seconds*1000,.035,0,end,9)])
  }
}

