/** Static burial goods and the remains of a failed expedition. Local +Z faces the nave. */
export function dressing(root, T) {
  let seed = 143895
  const rand = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296)
  const range = (a, b) => a + (b - a) * rand()
  const pick = list => list[Math.floor(rand() * list.length)]
  const pi = Math.PI
  const stone = [0x777a6e, 0x686f65, 0x858579, 0x595f58, 0x707569]
  const wood = [0x69442f, 0x513a2c, 0x886247, 0x705039]
  const leaf = [0x61703c, 0x4b5a33, 0x879256, 0x36432b]
  const brass = 0xba8d4d, iron = 0x444748, ivory = 0xd2c29e, umber = 0x332b24
  const wine = 0x762e34, slate = 0x48524f, limestone = 0xa6a48f
  const materials = new Map()
  const cube = new T.BoxGeometry(), chip = new T.DodecahedronGeometry(), pebble = new T.IcosahedronGeometry()
  const pole = new T.CylinderGeometry(1, 1, 1, 8), point = new T.ConeGeometry(1, 1, 7)
  const hoop = new T.TorusGeometry(1, .12, 5, 12)
  const up = new T.Vector3(0, 1, 0)
  function group(parent, name, x, y, z, yaw = 0) {
    const g = new T.Group()
    g.name = name
    g.position.set(x, y, z)
    g.rotation.y = yaw
    parent.add(g)
    return g
  }
  function mesh(g, geo, color, x, y, z, w = 1, h = 1, d = 1) {
    if (!materials.has(color)) {
      const metal = color === brass || color === iron
      materials.set(color, new T.MeshStandardMaterial({color, roughness: metal ? .55 : .94, metalness: metal ? .47 : 0}))
    }
    const obj = new T.Mesh(geo, materials.get(color))
    obj.position.set(x, y, z)
    obj.scale.set(w, h, d)
    g.add(obj)
    return obj
  }
  const box = (g, ...args) => mesh(g, cube, ...args)
  const disc = (g, color, x, y, z, r, h) => mesh(g, pole, color, x, y, z, r, h, r)
  function beam(g, col, a, b, width, depth = width, geo = cube) {
    const delta = new T.Vector3(...b).sub(new T.Vector3(...a))
    const c = delta.clone().multiplyScalar(.5).add(new T.Vector3(...a))
    const obj = mesh(g, geo, col, c.x, c.y, c.z, width, delta.length(), depth)
    obj.quaternion.setFromUnitVectors(up, delta.normalize())
    return obj
  }
  // The rims return into a dark hollow, visible from the overhead camera.
  function turned(profile, sides = 12) {
    return new T.LatheGeometry(profile.map(([r,y]) => new T.Vector2(r,y)), sides)
  }
  const vessel = turned([[0,0],[.23,0],[.23,.09],[.16,.12],[.34,.42],[.36,.59],[.20,.77],[.19,.88],[.25,.91],[.25,.98],[.18,.98],[.15,.88],[.15,.68],[0,.68]])
  const jarRing = turned([[.365,.58],[.33,.63],[.32,.65]])
  const rim = turned([[.255,.91],[.255,.98],[.18,.98]])
  function urn(g, x, y, z, size, fallen = false) {
    const u = group(g, 'Ash urn', x, y + (fallen ? .35 * size : 0), z, range(-.8,.8))
    u.scale.setScalar(size)
    if (fallen) u.rotation.x = pi/2
    mesh(u, vessel, pick([0x884940, 0x465654, 0x585750]), 0,0,0)
    mesh(u, rim, brass, 0,0,0)
    mesh(u, jarRing, brass, 0,0,0)
    disc(u, 0x181715, 0,.694,0,.15,.02)
    for (const side of [-1,1]) mesh(u, hoop, brass, .298*side,.705,0,.105,.145,.125)
  }
  function skull(g, x, y, z, yaw) {
    const s = group(g, 'Skull', x,y,z,yaw)
    s.rotation.x = -.45
    mesh(s, chip, ivory, 0,.136,0,.136,.146,.16)
    box(s, ivory, 0,.067,.097,.163,.11,.124)
    for (const sign of [-1,1]) mesh(s, pebble, umber, .054*sign,.131,.133,.048,.05,.033)
    mesh(s, point, umber, 0,.077,.162,.023,.045,.016)
    for (let i=-2;i<=2;i++) box(s, limestone, i*.03,.016,.144,.023,.032,.031)
  }
  function bone(g, a, b) {
    beam(g, ivory, a,b,.043)
    for (const p of [a,b]) mesh(g, pebble, ivory, ...p,.046,.042,.054)
  }
  function remains(g, x,y,z, yaw, intact = false) {
    const s = group(g,'Fallen guard', x,y,z,yaw)
    skull(s, 0,.055,-.77,range(-.7,.7))
    beam(s, ivory, [0,.086,-.62],[.045,.074,.037],.077)
    for (const sign of [-1,1]) {
      for (let i=0;i<6;i++) {
        const r = .168 - .003 * (i-2)**2
        const z = -.54+i*.063
        beam(s, ivory,[0,.085,z],[sign*r,.14,z+.014],.029)
        beam(s, ivory,[sign*r,.14,z+.014],[sign*.073,.218,z+.03],.027)
      }
      mesh(s, chip, ivory, sign*.093,.09,.034,.112,.089,.136)
      const knee = [sign*range(.105,.205),.07,.47]
      bone(s, [sign*.098,.079,.123],knee)
      bone(s, knee,[sign*(intact?.161:range(.13,.38)),.068,.88])
      const elbow = [sign*range(.216,.294),.06,-.195]
      bone(s, [sign*.195,.088,-.54],elbow)
      bone(s, elbow,[sign*(intact?.043:.51),intact?.137:.058,intact?-.21:-.03])
    }
  }
  function rubble(g, x,z, spread, count, scale = 1) {
    const h = group(g,'Spalled masonry', x,0,z,rand()*pi)
    for (let i=0;i<count;i++) {
      const a = i*2.4, t = Math.sqrt(rand()), r = (.06 + (1-t)**2*.68)*range(.6,1.5)*scale
      const obj = mesh(h, i%3 ? pebble : chip, pick(stone), Math.sin(a)*spread*t,.31*r,Math.cos(a)*t*spread*.75,r,r*range(.45,.85),r*range(.5,1.28))
      obj.rotation.set(range(-.34,.34),a,range(-.34,.34),'YXZ')
    }
  }
  function growth(g, x,y,z, size) {
    const f = group(g,'Cave sedge',x,y,z,rand()*pi)
    f.scale.setScalar(size)
    for (let i=0;i<12;i++) {
      const a = i*2.4, dx = Math.sin(a), dz = Math.cos(a), h = range(.2,.69), r = .72-h*.72
      const blade = mesh(f, pebble, pick(leaf),dx*r*.52,h*.5,dz*r*.52,.06,h*.78,.026)
      blade.rotation.order = 'YXZ'
      blade.rotation.set(Math.atan2(r,h),a,0)
    }
    for (let i=0;i<4;i++) mesh(f, pebble, pick(leaf),range(-.36,.36),.014,range(-.3,.3),.31,.079,.24)
  }
  function tomb(x,z,yaw,broken,variant) {
    const t = group(root,broken ? 'Plundered sarcophagus' : 'Votive sarcophagus',x,0,z,yaw)
    box(t,slate,0,.096,0,2.35,.23,3.97)
    box(t,stone[2],0,.256,0,2.14,.155,3.74)
    box(t,0x302e28,0,.345,0,1.59,.044,3.11)
    for (const side of [-1,1]) {
      box(t,stone[1],side*.839,.72,0,.205,.8,3.46)
      box(t,stone[1],0,.72,side*1.63,1.49,.8,.2)
      for (const j of [-1,0,1]) {
        box(t,slate,side*.949,.715,j*1.04,.035,.52,.83)
        box(t,stone[2],side*.975,.725,j*1.04,.044,.34,.34).rotation.x = pi/4
        box(t,brass,side*1.005,.725,j*1.04,.052,.157,.157).rotation.x = pi/4
      }
      for (const end of [-1,1]) {
        box(t,stone[2],side*.875,.721,end*1.625,.332,.824,.343)
        for (const y of [.413,1.06]) box(t,limestone,side*.875,y,end*1.625,.395,.125,.392)
      }
      mesh(t,hoop,brass,0,.672,side*1.773,.193,.193,.193)
      box(t,brass,0,.842,side*1.753,.128,.161,.098)
    }
    const lid = group(t,'Carved lid',broken?.56:0,1.114,broken?-1.071:0,broken?-.275:0)
    const len = broken ? 1.55 : 3.77
    box(lid,stone[0],0,.099,0,2.197,.217,len)
    box(lid,limestone,0,.236,0,1.984,.102,len-.183)
    box(lid,slate,0,.297,0,1.766,.045,len-.392)
    box(lid,stone[1],0,.328,0,1.606,.044,len-.53)
    for (const side of [-1,1]) box(lid,brass,side*.694,.358,0,.042,.022,len-.61)
    if (broken) {
      remains(t,0,.365,.33,.05,true)
      box(t,stone[0],.038,.195,2.288,1.915,.24,.826).rotation.set(.14,.26,.044)
      rubble(t,-.81,2.35,1.132,18,.82)
      urn(t,-1.366,0,.737,.84,true)
    } else {
      box(lid,variant ? wine : slate,0,.361,0,.61,.025,3.19)
      for (const s of [-1,1]) {
        box(lid,brass,0,.395,s*.908,.061,.052,1.14)
        for (let j=0;j<3;j++) mesh(lid,pebble,limestone,s*(.264+j*.102),.424,-.12+j*.209,.112,.093,.416).rotation.y = -.46*s
      }
      box(lid,brass,0,.47,0,.477,.131,.477).rotation.y = pi/4
      box(lid,slate,0,.541,0,.327,.054,.327).rotation.y = pi/4
      mesh(lid,chip,variant ? wine : limestone,0,.601,0,.136,.086,.18)
      urn(t,-1.43,0,-.885,1.18)
      urn(t,-1.39,0,.059,.69)
    }
    growth(t,.92,.023,1.97,1.1)
    growth(t,-1.111,0,-1.48,.69)
    if (variant) {
      disc(t,brass,.054,.067,2.376,.433,.132)
      disc(t,umber,.054,.14,2.376,.356,.024)
      for (let i=0;i<16;i++) disc(t,brass,range(-.178,.269),.16+i*.003,range(2.182,2.584),.069,.02)
    }
  }
  function crate(g,x,y,z,size,yaw) {
    const c = group(g,'Supply crate',x,y,z,yaw)
    c.scale.setScalar(size)
    box(c,umber,0,.5,0,.94,.94,.94)
    for (let j=-2;j<=2;j++) {
      box(c,pick(wood),j*.182,.969,0,.173,.04,.932)
      for (const s of [-1,1]) {
        box(c,pick(wood),j*.182,.5,s*.467,.173,.92,.041)
        box(c,pick(wood),s*.467,.5,j*.182,.041,.92,.173)
      }
    }
    for (const s of [-1,1]) {
      for (const k of [-1,1]) {
        box(c,wood[2],s*.458,.5,k*.458,.11,.981,.11)
        box(c,wood[2],0,.5+k*.439,s*.47,.999,.108,.103)
        box(c,wood[2],s*.47,.5+k*.439,0,.103,.108,.999)
      }
      beam(c,wood[2],[-.397,.115,s*.491],[.397,.885,s*.491],.098,.052)
      box(c,iron,s*.329,.997,0,.061,.023,1)
    }
  }
  const cask = turned([[0,0],[.392,0],[.452,.18],[.495,.61],[.452,1.04],[.392,1.22],[0,1.22]],14)
  function barrel(g,x,z,fallen = false) {
    const b = group(g,'Water cask',x,fallen?.494:0,z,range(-.41,.41))
    if (fallen) b.rotation.x = pi/2
    mesh(b,cask,wood[1],0,0,0)
    for (const y of [.103,.359,.861,1.117]) disc(b,iron,0,y,0,y<.2||y>1?.443:.491,.084)
    for (let j=0;j<14;j++) {
      const a=j*pi/7, dx=Math.sin(a), dz=Math.cos(a)
      for (const s of [-1,1]) beam(b,wood[0],[dx*.491,.61,dz*.491],[dx*.424,.61+.504*s,dz*.424],.022)
    }
    disc(b,wood[2],0,1.22,0,.332,.024)
    disc(b,umber,.157,1.237,.103,.054,.025)
  }
  function shield(g,x,y,z,yaw) {
    const a=group(g,'Broken watch shield',x,y,z,yaw)
    a.rotation.x = -.39
    disc(a,brass,0,0,0,.53,.081).rotation.x=pi/2
    disc(a,wine,0,0,.044,.47,.065).rotation.x=pi/2
    box(a,brass,0,0,.081,.42,.42,.02).rotation.z=pi/4
    mesh(a,chip,iron,0,0,.108,.165,.165,.124)
    for (let i=0;i<8;i++) mesh(a,pebble,brass,Math.sin(i*pi/4)*.409,Math.cos(i*pi/4)*.409,.086,.031,.031,.021)
  }
  function barricade(x,z,yaw,index) {
    const g=group(root,'Ruined fieldwork '+index,x,0,z,yaw)
    const length=[4.8,3.1,4.2,2.8][index]
    const end=length/2
    for (const side of [-1,1]) {
      const u=side*(end-.45)
      beam(g,wood[1],[u,.074,-.714],[u,1.09,.385],.186)
      beam(g,wood[0],[u,.074,.714],[u,1.09,-.385],.186)
      box(g,iron,u,.704,0,.235,.167,.503)
    }
    for (let j=0;j<3;j++) {
      const y=.303+j*.319
      const piece = index===1&&j===2 || index===3&&j===1
      const a=piece ? -.41 : -end
      beam(g,pick(wood),[a,y,-.136],[end,y+range(-.113,.093),-.136],.208,.211)
    }
    const n=Math.round(length/.447)
    for (let j=0;j<n;j++) {
      const u=(j/(n-1)-.5)*(length-.314)
      const snapped=(j+index*3)%5===2 || (index===1&&j<3)
      const h=snapped ? range(.336,.691) : range(.886,1.29)
      const a=[u,.058,.256], b=[u+range(-.15,.15),h,.44+h*.19]
      beam(g,pick(wood),a,b,.257,.137)
      if (!snapped) {
        beam(g,wood[2],b,[b[0],h+.331,b[2]+.113],.153,.09,point)
        box(g,iron,b[0],h-.062,b[2]-.014,.27,.069,.15).rotation.x=.3
      }
    }
    if (index===1||index===2) shield(g,.813,.509,.939,.163)
    if (index===0) crate(g,-1.073,0,-.924,.86,.21)
    if (index===3) barrel(g,1.073,-.919)
    for (let j=0;j<4;j++) {
      const a=range(-end,end)
      beam(g,pick(wood),[a,.073,.915],[a+range(-.715,.716),.057,1.583],.081,.044)
    }
    rubble(g,-end,.2,.813,15,.677)
    growth(g,end-.135,0,.582,.712)
  }
  function camp(x,z,yaw) {
    const c=group(root,'Expedition shelter',x,0,z,yaw)
    // A broken ridge pole pulls one end of the canvas down over the bedding.
    beam(c,wood[1],[-1.55,0,-.4],[-1.55,1.873,-.4],.124)
    beam(c,wood[0],[1.55,0,-.4],[1.55,.622,-.4],.124)
    beam(c,wood[2],[-1.776,1.695,-.4],[1.875,.371,-.4],.101)
    for (let j=0;j<18;j++) {
      const u=-1.61+j*.19, h=1.094-.364*u
      const color=j===1 || j===16 ? wine : j%3 ? 0x8c7959 : 0x807054
      beam(c,color,[u,.056,-1.797],[u,h,-.4],.193,.038)
      if (j>7) beam(c,color,[u,h,-.4],[u,.115,.339+range(.17,.69)],.194,.04)
    }
    box(c,slate,-1.017,.06,.405,.895,.124,2.092)
    disc(c,wine,-1.017,.19,1.284,.196,.951).rotation.z=pi/2
    for (const dx of [-.287,.287]) disc(c,umber,-1.017+dx,.19,1.284,.206,.064).rotation.z=pi/2
    crate(c,-2.74,0,-.665,1.219,-.13)
    crate(c,-2.633,1.207,-.645,.802,.117)
    barrel(c,-2.704,.605)
    barrel(c,2.376,-.914,true)
    disc(c,0x262522,.653,.039,2.41,.887,.071)
    for (let j=0;j<10;j++) mesh(c,chip,pick(stone),.653+Math.sin(j*.628)*.828,.131,2.41+Math.cos(j*.628)*.828,.289,.197,.277)
    for (let j=0;j<6;j++) box(c,0x27211e,.653,.117+j*.033,2.41,1.047,.101,.113).rotation.y=j*1.586
    remains(c,-1.61,.008,2.884,-1.342)
    shield(c,-2.846,.501,1.437,-.497)
    rubble(c,2.546,1.207,1.12,22,.795)
  }
  // Side passages stay open between z = 10 and 18 on both sides of the nave.
  for (const s of [-1,1]) {
    const yaw=-s*pi/2
    tomb(s*21.78,-26.37,yaw,s<0,true)
    tomb(s*21.78,-21.917,yaw,s>0,false)
    tomb(s*21.78,-5.194,yaw,s>0,true)
    tomb(s*21.78,.117,yaw,false,false)
    tomb(s*21.78,5.32,yaw,s<0,true)
    tomb(s*21.78,21.941,yaw,s<0,false)
    if (s===1) camp(21.447,28.589,yaw)
    else {
      tomb(-21.78,27.694,yaw,false,true)
      remains(root,-18.049,0,28.918,-1.203)
      barrel(root,-20.521,30.505)
      crate(root,-21.789,0,31.272,1.071,-.195)
    }
    const stores=group(root,'Abandoned cargo',s*12.2,0,30.289,pi+s*.253)
    crate(stores,0,0,0,1.419,.11)
    crate(stores,-.086,1.422,0,.833,-.269)
    crate(stores,1.435,0,.117,1.077,-.249)
    barrel(stores,-1.275,.033)
    barrel(stores,-1.04,1.196,true)
    rubble(stores,1.695,1.236,1.79,24)
    for (const z of [-30.98,-19.964,-7.75,7.839,19.882,32.235]) {
      const x=s*range(19.21,22.485)
      rubble(root,x,z,1.626,27,1.229)
      growth(root,x-s*.746,0,z,1.48)
      growth(root,x+s*.54,0,z+.825,.879)
    }
    for (const z of [-26,-13,0,13,26]) {
      const x=s*17.39
      rubble(root,x,z+.846,1.251,15,.656)
      growth(root,x,0,z+.587,.954)
    }
    remains(root,s*17.81,0,-3.923,s*.872)
    remains(root,s*13.369,0,18.53,-s*1.241)
  }
  barricade(-11,-6,-.27,0)
  barricade(10,-9,.759,1)
  barricade(-10,9,pi+.825,2)
  barricade(10,10,pi-1.12,3)
}

