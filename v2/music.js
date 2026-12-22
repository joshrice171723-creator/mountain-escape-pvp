// Original 6/8 airs in D major and B minor. Each digit is a scale degree
// above D4 (8 = high D, 9 = high E). Dashes sustain, dots breathe.
const village = [
  ['D','3-523-'], ['G','4--3-2'], ['D','1-235-'], ['A','2---.2'],
  ['B','3-568-'], ['G','6--543'], ['E','2-4321'], ['A','2----.'],
  ['G','6-8865'], ['D','3-535-'], ['E','4-669-'], ['A','7--5-2'],
  ['B','3-586-'], ['G','4--321'], ['A','2-572-'], ['D','1----.']
];
const moor = [
  ['B','6---53'], ['F','3--.23'], ['G','4-31--'], ['E','2----.'],
  ['B','..356-'], ['A','7--5-2'], ['G','4--31-'], ['F','3----.'],
  ['E','2-469-'], ['G','8---64'], ['D','5-32-1'], ['A','2--.57'],
  ['B','8--6-5'], ['E','4-62--'], ['F','3---.5'], ['B','6----.']
];
const pitches = [0,62,64,66,67,69,71,73,74,76];
// Bass, then three close harp strings.
const chords = {
  D:[38,57,62,66], G:[43,59,62,67], A:[45,57,61,64],
  B:[35,59,62,66], E:[40,59,64,67], F:[42,57,61,66]
};
const patterns = [[1,2,3,2,0,3],[2,0,1,3,2,0],[1,3,2,0,3,2],[3,2,0,1,0,2]];

export function createMusic(ctx) {
  const bus = ctx.createGain();
  bus.gain.value = 0;
  bus.connect(ctx.destination);
  const echo = ctx.createDelay(1), wet = ctx.createGain();
  echo.delayTime.value = .417;
  wet.gain.value = .16;
  echo.connect(wet).connect(bus);
  const wave = partials => ctx.createPeriodicWave(new Float32Array(partials.length), new Float32Array(partials));
  const flute = wave([0,1,.14,.09,.025]);
  const harp = wave([0,1,.45,.24,.12,.05]);
  const reed = wave([0,1,.08,.31,.04,.09]);
  const strings = wave([0,1,.39,.13,.07]);
  const sources = new Set();
  let playing = false, disposed = false, town = true, step = 0, next = 0;
  // Six subdivisions per bar. The bass pulse stays below the effects.
  const scores = {
    town: {air:village,tick:5/18},
    outside: {air:moor,tick:5/18},
    pine: {keys:'BBGEFBGF', tune:'6-.36. ..53-- 4-3.1. 2---.. 3.23-. 6--.53 4-.21. 3----.', tick:.248, lead:reed, pulse:'x..x.x', offset:-12},
    frost:{keys:'BGEDBGFE', tune:'9----. ...86- 7-6--- ...... 9--.83 8----. ..75-- 6----.', tick:.34, lead:flute, pulse:'x.....', offset:0},
    scrub:{keys:'EFEGBAGE', tune:'2.42.. .3-5.3 2--.12 4-31.. 6.35-. .5.72- 4--3.1 2----.', tick:.227, lead:harp, pulse:'x.x..x', offset:0},
    clay:{keys:'BFBGEBFF', tune:'6--3.6 7.53-- 6---.. 4.43-. 2--.42 6.63-- ..32.5 3----.', tick:.205, lead:strings, pulse:'x.xx..', offset:-12},
    moor:{air:moor,tick:.307, lead:reed, pulse:'x...x.', offset:-12}
  };
  for (const score of Object.values(scores)) {
    if (!score.air) score.air = score.tune.split(' ').map((line,i)=>[score.keys[i],line]);
  }
  let current = scores.town;
  let tick = current.tick;

  function wildBar(time,bar,beat,chord,line) {
    const {lead,pulse,offset} = current;
    const answer = bar % 16 >= 8;
    if (!beat) voice(time,chord[0],tick*5.9,strings,.067,.12);
    if (pulse[beat]==='x')
      voice(time,chord[beat ? 2 : 1]-12,tick*1.8,harp,beat ? .039 : .062,.011,true);
    if (answer && beat===3 && bar%2===0)
      voice(time,chord[3],tick*2.7,harp,.035,.014,true);
    const pitch = pitches[line[beat]];
    if (!pitch || (answer && bar%4===3)) return;
    let length = 1;
    while (line[beat+length]==='-') length++;
    voice(time,pitch+offset,tick*length*.96,answer ? flute : lead,
      answer ? .043 : .062,lead===harp ? .008 : .045,!answer && lead===harp);
  }

  function voice(time, pitch, duration, shape, level, attack, pluck = false) {
    const osc = ctx.createOscillator(), env = ctx.createGain();
    osc.setPeriodicWave(shape);
    osc.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
    const end = time + duration;
    env.gain.setValueAtTime(0,time);
    env.gain.linearRampToValueAtTime(level,time + attack);
    if (pluck) env.gain.exponentialRampToValueAtTime(.0001,end - .02);
    else env.gain.linearRampToValueAtTime(level * .72,end - Math.min(.25,duration * .4));
    env.gain.linearRampToValueAtTime(0,end);
    osc.connect(env);
    env.connect(bus);
    if (shape !== strings) env.connect(echo);
    sources.add(osc);
    osc.onended = () => { sources.delete(osc); env.disconnect(); osc.disconnect(); };
    osc.start(time);
    osc.stop(end + .01);
  }

  function play(time) {
    const bar = Math.floor(step / 6), beat = step % 6, second = bar >= 16;
    const [key, line] = current.air[bar % current.air.length];
    const chord = chords[key];
    if (current.pulse) {
      wildBar(time,bar,beat,chord,line);
      step = (step + 1) % 192;
      return;
    }
    const swell = .84 + .16 * Math.sin(Math.PI * (bar % 8) / 8);
    if (!beat) {
      voice(time,chord[0],tick * 6.2,strings,.115,.085);
      if (second || bar % 8 >= 4)
        voice(time,chord[2] - 12,tick * 6.4,strings,.052,.32);
    }
    const index = patterns[(Math.floor(bar / 4) + Number(second)) % 4][beat];
    if (index && (town || second || beat % 2 === 0))
      voice(time,chord[index],.85,harp,beat % 3 ? .061 : .087,.007,true);
    if (pitches[line[beat]]) {
      let length = 1;
      while (line[beat + length] === '-') length++;
      const low = town ? second && bar % 8 < 4 : !second || bar % 8 < 4;
      voice(time,pitches[line[beat]] - (low ? 12 : 0),tick * length * .98,
        low ? reed : flute,.108 * swell,.034);
    }
    if (second && beat === 4 && bar % 2 && line[beat] === '-')
      voice(time,chord[3] + 12,1.1,harp,.038,.009,true);
    step = (step + 1) % 192;
  }

  let mix=1
  function volume(value){
    mix=value
    if(playing)bus.gain.setTargetAtTime(.25*mix,ctx.currentTime,.04)
  }
  function update(inTown, enabled, biome) {
    const target = inTown ? scores.town : scores[biome] ?? scores.outside;
    if (disposed) return;
    const now = ctx.currentTime;
    const active = Boolean(enabled && !globalThis.document?.hidden && ctx.state === 'running');
    if (playing !== active) {
      playing = active;
      bus.gain.setTargetAtTime(active ? .25*mix : 0,now,active ? .14 : .035);
      if (active) {
        step -= step % 6;
        next = now + .025;
      } else {
        for (const osc of sources) osc.stop(now + .18);
      }
    }
    if (!active) return;
    if (next < now) next = now + .015;
    while (next < now + .14) {
      // Switch on the next downbeat, letting the previous notes fade.
      if (step % 6 === 0 && current !== target) {
        current = target;
        town = current === scores.town;
        tick = current.tick;
        step = 0;
      }
      play(next);
      next += tick;
    }
  }
  function destroy() {
    if (disposed) return;
    update(false,false);
    disposed = true;
    setTimeout(() => {
      bus.disconnect();
      echo.disconnect();
      wet.disconnect();
    },220);
  }
  return {update,destroy,volume};
}
