// Entry hall furnishings. Each wall bay has a six-unit frontage, with local +Z facing the aisle.
export function entryProps(root, T, p, masonry=root) {
  const {stone, trim, metal, glow, dark} = p
  const brass = 0xcc9951, oak = 0x845034, bark = 0x50342a, bone = 0xead3a4
  const wine = 0x863546, navy = 0x302951, snow = 0xc9e8f4, ice = 0x689aba
  const pi = Math.PI, up = new T.Vector3(0, 1, 0)
  const cube = new T.BoxGeometry(), rod = new T.CylinderGeometry(1, 1, 1, 10)
  const tip = new T.ConeGeometry(1, 1, 6), gem = new T.OctahedronGeometry()
  const rock = new T.DodecahedronGeometry(), orb = new T.IcosahedronGeometry(1, 1)
  const rim = new T.TorusGeometry(1, .045, 5, 32)
  const materials = new Map()
  function group(parent, name, x, y, z, yaw = 0) {
    const g = new T.Group()
    g.name = name
    g.position.set(x, y, z)
    g.rotation.y = yaw
    parent.add(g)
    return g
  }
  function mesh(g, geom, color, x, y, z, w, h = w, d = w) {
    if (!materials.has(color)) {
      const alloy = color === brass || color === metal
      const m = new T.MeshStandardMaterial({color, roughness: alloy ? .42 : .86, metalness: alloy ? .54 : 0})
      if (color === glow) {
        m.emissive.setHex(glow)
        m.emissiveIntensity = 1.25
      }
      materials.set(color, m)
    }
    const obj = new T.Mesh(geom, materials.get(color))
    obj.position.set(x, y, z)
    obj.scale.set(w, h, d)
    g.add(obj)
    return obj
  }
  const box = (g, ...args) => mesh(g, cube, ...args)
  const drum = (g, c, x, y, z, r, h) => mesh(g, rod, c, x, y, z, r, h, r)
  function line(g, c, a, b, size, shape = rod) {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a))
    const m = v.clone().multiplyScalar(.5).add(new T.Vector3(...a))
    const obj = mesh(g, shape, c, m.x, m.y, m.z, size, v.length(), size)
    obj.quaternion.setFromUnitVectors(up, v.normalize())
    return obj
  }
  function radial(n, radius, fn) {
    for (let i = 0; i < n; i++) {
      const a = 2 * pi * i / n
      fn(Math.cos(a) * radius, Math.sin(a) * radius, a, i)
    }
  }
  function candles(g, x, y, z) {
    drum(g, brass, x, y + .04, z, .35, .08)
    radial(3, .16, (dx, dz, a, i) => {
      const h = .28 + i * .16
      drum(g, bone, x + dx, y + .08 + h / 2, z + dz, .089, h)
      mesh(g, gem, glow, x + dx, y + h + .2, z + dz, .065, .15, .065).rotation.z = .16
    })
  }
  function pedestal(g, x, z) {
    for (const [y, r, h, c] of [[.12, 1.12, .24, stone],[.3, .94, .12, trim],
      [.73, .72, .74, dark],[1.13, .81, .08, brass],[1.25, .96, .16, metal]]) {
      drum(g, c, x, y, z, r, h)
    }
    radial(10, .71, (dx, dz) => drum(g, trim, x + dx, .73, z + dz, .065, .74))
  }
  function armillary(g, side) {
    pedestal(g, 0, 0)
    drum(g, brass, 0, 1.46, 0, .23, .32)
    const frame = group(g, 'Graduated star cage', 0, 3.2, 0)
    mesh(frame, rim, brass, 0, 0, 0, 1.66)
    mesh(frame, rim, metal, 0, 0, 0, 1.5).rotation.y = 1.16
    mesh(frame, rim, glow, 0, 0, 0, 1.28).rotation.set(1.1, .28, .25)
    mesh(frame, rim, trim, 0, 0, 0, 1.14).rotation.set(-.58, .85, 0)
    radial(32, 1.62, (x, y, a, i) => {
      box(frame, i % 4 ? trim : glow, x, y, .06, i % 4 ? .14 : .29, .042, .07).rotation.z = a
    })
    line(frame, brass, [-side * .77, -1.69, 0], [side * .77, 1.69, 0], .047)
    mesh(frame, orb, glow, 0, 0, 0, .44)
    mesh(frame, orb, brass, side * .77, 1.69, 0, .16)
    mesh(frame, orb, trim, -.83, .74, .64, .24)
    mesh(frame, orb, glow, 1.28, 0, 0, .13)
    candles(g, 1.99, 0, .5)
  }
  function telescope(g, side) {
    radial(3, 1.43, (x, z) => {
      line(g, oak, [x, .12, z], [0, 2.45, 0], .19, cube)
      drum(g, brass, x, .1, z, .19, .2)
      line(g, metal, [x * .7, .8, z * .7], [0, .8, 0], .046)
    })
    drum(g, metal, 0, 1.61, 0, .12, 1.73)
    drum(g, brass, 0, 2.34, 0, .44, .24)
    const tube = group(g, 'Nested telescope barrel', 0, 2.88, 0, -.39 * side)
    tube.rotation.z = -side * .96
    for (const [y, r, h, c] of [[-1.78, .18, .68, metal],[-2.09, .25, .11, brass],
      [-1.12, .29, .72, brass],[-.12, .42, 1.35, navy],[1.03, .5, .99, brass],
      [1.74, .59, .47, metal],[1.99, .64, .12, brass],[2.06, .54, .04, glow]]) {
      drum(tube, c, 0, y, 0, r, h)
    }
    for (const y of [-.78, -.47, .27, .52]) drum(tube, brass, 0, y, 0, .46, .09)
    line(g, metal, [0, 2.64, -.61], [0, 2.64, .61], .28)
    mesh(g, rim, brass, 0, 2.64, .62, .4)
    radial(6, .31, (x,y) => mesh(g, orb, brass, x, y + 2.64, .62, .052))
  }
  function charts(g, side) {
    box(g, bark, 0, 2.55, -.82, 4.94, 3.25, .18)
    box(g, navy, 0, 2.55, -.7, 4.64, 2.98, .11)
    for (const s of [-1, 1]) {
      box(g, brass, 0, 2.55 + s * 1.52, -.59, 4.84, .07, .07)
      box(g, oak, s * 2.4, 2.12, -.79, .19, 4.24, .32)
      mesh(g, gem, brass, s * 2.4, 4.36, -.79, .16, .3, .16)
    }
    const stars = [[-2,.4],[-1.48,.05],[-.96,.87],[-.5,.28],[.3,.13],[.89,-.55],[1.66,-.34],[1.91,.5],[.73,.91]]
    const coords = stars.map(([x,y]) => [x * side, y + 2.63, -.55])
    for (const [i, star] of coords.entries()) {
      if (i) line(g, brass, coords[i-1], star, .022)
      mesh(g, gem, glow, ...star, .075, i % 3 ? .11 : .23, .07)
    }
    mesh(g, rim, brass, .3 * side, 2.76, -.6, 1.13)
    box(g, oak, 0, 1.09, .48, 4.34, .2, 1.55)
    for (const x of [-1.8, 1.8]) for (const z of [-.05, 1]) box(g, bark, x, .5, z, .21, 1, .22)
    box(g, bone, 0, 1.21, .51, 1.86, .04, 1.12)
    for (const x of [-.91,.91]) line(g, bone, [x,1.29,-.1], [x,1.29,1.11], .11)
    mesh(g, rim, navy, 0, 1.24, .51, .44).rotation.x = pi / 2
    candles(g, -1.64, 1.19, .54)
    for (let i = 0; i < 3; i++) {
      const book = group(g, 'Almanac', 1.53, 1.28 + i * .18, .58, i * .21)
      box(book, [wine, navy, bark][i], 0, 0, 0, .74, .18, .89)
      box(book, bone, 0, 0, .03, .71, .12, .87)
    }
  }
  function crystals(g, side) {
    const frozen = p.index === 5
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * .55, h = [1.1, 2.2, 1.65, 3.2, 4.8, 2.65, 1.44, 2.1, .87][i]
      const z = i % 2 ? .44 : -.32, c = i % 4 === 1 ? glow : frozen ? (i % 3 ? ice : snow) : (i % 3 ? metal : trim)
      const shard = group(g, 'Cleaved prism', x * side, .08, z)
      shard.rotation.z = -side * x * .118
      drum(shard, c, 0, h * .36, 0, .37, h * .72)
      mesh(shard, tip, c, 0, h * .86, 0, .39, h * .28, .39)
      mesh(g, rock, frozen ? snow : stone, x * side, .2, z + .32, .62, .32, .59)
    }
  }
  function wheel(g) {
    const mill = p.index === 3
    const frame = mill ? oak : brass
    for (const z of [-1, 1]) {
      for (const x of [-1.38, 1.38]) line(g, bark, [x, 0, z], [0, 2.48, z], .27, cube)
      mesh(g, rim, frame, 0, 2.32, z * .64, 1.86)
      mesh(g, rim, metal, 0, 2.32, z * .64, 1.62)
      radial(8, 1.81, (dx, dy) => line(g, frame, [0,2.32,z * .64], [dx,2.32+dy,z * .64], .15, cube))
    }
    radial(20, 1.94, (dx, dy, a, i) => {
      box(g, i % 2 ? frame : mill ? bark : metal, dx, 2.32 + dy, 0, .43, .29, 1.48).rotation.z = a
    })
    line(g, metal, [0,2.32,-1.38], [0,2.32,1.38], .38)
    line(g, brass, [0,2.32,1.38], [0,2.32,1.49], .23)
    box(g, dark, 0, .16, 0, 5.5, .32, 3.15)
    box(g, mill ? 0x458898 : glow, 0, .33, 0, 5.18, .04, 2.78)
  }
  function forge(g, side) {
    const inferno = p.index === 8
    pedestal(g, 0, 0)
    drum(g, dark, 0, 1.56, 0, 1.24, .48)
    drum(g, glow, 0, 1.8, 0, 1.16, .12)
    radial(12, 1.23, (x,z,a,i) => {
      box(g, i % 2 ? metal : trim, x, 1.76, z, .22, .34, .61).rotation.y = -a
      const h = (.8 + (i * 7 % 11) / 8) * (inferno ? 1.68 : .76)
      mesh(g, gem, i % 3 ? glow : 0xffc452, x * .53, 1.78 + h * .38, z * .53, .29, h * .65, .3).rotation.z = x * .23
    })
    for (const x of [-2,2]) {
      const h = 3.9 + side * x * .48
      drum(g, inferno ? dark : brass, x, h / 2, -.44, .38, h)
      for (const y of [.23, h * .56, h - .2]) drum(g, metal, x, y, -.44, .49, .2)
      if (inferno) mesh(g, tip, metal, x, h + .61, -.44, .4, 1.24, .4)
      else drum(g, dark, x, h + .01, -.44, .31, .04)
    }
  }
  function grove(g, side) {
    const frozen = p.index === 5
    const wood = frozen ? ice : bark
    const joint = [.37 * side, 2.4, -.37]
    line(g, wood, [0,0,0], joint, .58)
    radial(8, 1, (dx, dz, a, i) => {
      const bend = [dx * 1.49, .23 + .39 * (i % 2), dz * .95]
      line(g, wood, [0,1.55,0], bend, .245)
      line(g, wood, bend, [dx * 2.57, .07, dz * 1.54], .23, tip)
      const fork = [dx * 1.38, 2.95 + (i * 5 % 7) * .22, dz * .74]
      const end = [dx * 2.22, fork[1] + .85, dz * 1.19]
      line(g, wood, joint, fork, .21)
      line(g, wood, fork, end, .21, tip)
      if (frozen) {
        line(g, snow, fork, [fork[0],fork[1] - 1.1,fork[2]], .17, tip)
      } else {
        mesh(g, rock, i % 2 ? 0x637348 : 0x46573b, ...end, .72, .51, .66)
        line(g, oak, fork, [fork[0],fork[1] - .58,fork[2]], .023)
        mesh(g, gem, glow, fork[0], fork[1] - .73, fork[2], .14, .29, .14)
      }
    })
  }
  function arms(g, side) {
    for (const x of [-2.12,2.12]) {
      box(g, bark, x, 1.47, -.66, .32, 2.94, .32)
      box(g, metal, x, .15, -.66, .5, .3, 2.1)
    }
    for (const y of [.45, 2.36]) box(g, oak, 0, y, -.66, 4.84, .27, .24)
    for (let i = -3; i <= 3; i++) {
      const x = i * .64, h = 3.3 + .32 * Math.cos(i * 2)
      line(g, oak, [x,.04,.33], [x,h,-.42], .074)
      mesh(g, gem, trim, x, h + .28, -.48, .19, .56, .09).rotation.x = -.21
      drum(g, brass, x, h - .11, -.39, .12, .21)
    }
    for (const x of [-1.3,.7]) {
      const shield = group(g, 'Boss and radial studs', x * side, 1.03, .69)
      shield.rotation.x = -.28
      line(shield, wine, [0,0,-.13], [0,0,.13], 1.04)
      mesh(shield, rim, trim, 0, 0, .12, 1.01)
      mesh(shield, orb, metal, 0, 0, .17, .32, .32, .24)
      radial(12, .84, (dx,dy) => mesh(shield, gem, brass, dx, dy, .15, .074))
    }
  }
  function court(g, side) {
    for (const i of [-1,0,1]) {
      const seat = group(g, 'Vacant witness seat', 1.73 * i, 0, -.2, -i * .16)
      const h = i ? 3.15 : 4.3
      box(seat, dark, 0, .55, 0, 1.47, 1.1, 1.56)
      box(seat, wine, 0, 1.16, 0, 1.27, .18, 1.49)
      box(seat, metal, 0, h / 2, -.72, 1.51, h, .31)
      box(seat, navy, 0, h / 2 + .55, -.53, 1.23, h - 1.34, .12)
      for (const x of [-.67,.67]) {
        box(seat, trim, x, 1.33, 0, .18, .5, 1.53)
        mesh(seat, tip, brass, x, h + .38, -.72, .17, .79, .17)
      }
      mesh(seat, gem, glow, 0, h - .63, -.42, .21, .41, .09)
      if (i === side) candles(seat, 0, 1.25, .17)
    }
  }
  function stores(g, side) {
    const c = p.index === 5 ? snow : p.index === 8 ? metal : oak
    for (let i = 0; i < 4; i++) {
      const crate = group(g, 'Braced supply chest', (i === 3 ? -.73 : (i - 1) * 1.53) * side, i === 3 ? 1.42 : 0, -.32, i === 3 ? .17 : 0)
      box(crate, bark, 0, .71, 0, 1.36, 1.4, 1.35)
      for (let j = -2; j <= 2; j++) {
        box(crate, c, j * .26, .71, .68, .247, 1.29, .07)
        box(crate, c, j * .26, 1.38, 0, .247, .08, 1.36)
      }
      for (const x of [-.57,.57]) {
        box(crate, metal, x, .71, .74, .13, 1.42, .09)
        box(crate, metal, x, 1.42, 0, .13, .07, 1.39)
      }
      line(crate, c, [-.54,.12,.76], [.54,1.31,.76], .14, cube)
    }
    candles(g, 1.51 * side, 1.42, -.19)
    for (let i = 0; i < 3; i++) {
      const x = side * (1.4 - 1.27 * i)
      drum(g, bark, x, .68, 1.11, .55, 1.36)
      for (const y of [.12,.69,1.26]) drum(g, metal, x, y, 1.11, .579, .11)
      drum(g, c, x, 1.36, 1.11, .51, .05)
    }
  }
  function cover(x,z) {
    const side = Math.sign(x), g = group(masonry, 'Breached parapet', x, 0, z, side * .31)
    const cap = p.index === 5 ? snow : trim
    box(g, dark, 0, .15, 0, 3.45, .3, 1.18)
    for (let i = -1; i <= 1; i++) {
      const x = i * side * 1.11, h = i === 1 ? .42 : 1.06
      if(p.index===4){
        const courses=i===1?1:2
        for(let j=0;j<courses;j++)
          box(g,stone,x,.3+(j+.5)*h/courses,0,1.08,h/courses-.016,.92)
        const high=i===1?.027:0
        box(g,cap,x,.37+h,0,1.095,.14,1.09).rotation.z=-side*high
        for(const s of [-1,1])box(g,dark,x,.32+h,s*.51,1.08,.062,.07)
      }else{
        box(g, stone, x, .3 + h / 2, 0, 1.08, h, .92)
        box(g, cap, x, .37 + h, 0, 1.09, .14, 1.06)
      }
      for (const z of [-.47,.47]) {
        box(g, metal, x, .3 + h / 2, z, .15, h, .07)
        mesh(g, gem, brass, x, .3 + h / 2, z * 1.09, .13, .17, .077)
      }
    }
    for (let i = 0; i < 6; i++) {
      mesh(g, rock, i % 2 ? stone : cap, side * (1.22 - .44 * i), .13, (i % 2 ? 1 : -1) * .8, .29, .21, .26).rotation.y = i
    }
    if (p.index === 0 || p.index === 6) candles(g, -1.09 * side, 1.5, 0)
  }
  const bays = {
    0: [charts, armillary, telescope, crystals],
    1: [stores, forge, wheel, arms],
    2: [grove, arms, grove, stores],
    3: [grove, wheel, stores, wheel],
    4: [arms, stores, arms, forge],
    5: [grove, crystals, stores, crystals],
    6: [court, charts, court, armillary],
    8: [crystals, forge, arms, forge]
  }[p.index]
  if (!bays) return
  const positions = [-19.5, -12, -4.5, 19.5]
  for (const pair of p.cover) cover(...pair)
  for (const side of [-1, 1]) {
    bays.forEach((build, i) => {
      const z = positions[side < 0 ? i : (i + 1) % 4]
      const bay=group(root, build.name, side * 22, 0, z, -side * pi / 2)
      const bed=masonry===root?bay:group(masonry,'Sill',side*22,0,z,-side*pi/2)
      box(bed,dark,0,-2.55,0,6.6,4.9,5.7)
      box(bed,metal,0,-.21,0,6.72,.12,5.82)
      box(bed,stone,0,-.075,0,6.7,.15,5.8)
      build(bay, side)
    })
  }
}


