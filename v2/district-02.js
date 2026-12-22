// Tusk Run. The terrace paving and compass inlay share a flush walking plane.
const ash = 0x777672, chalk = 0xc9bda3, bronze = 0xba873d, gold = 0xf4cc73
const slate = 0x414d59, blue = 0x233d69, ice = 0x8fecff, pine = 0x74462d

export function buildSites(d, kit) {
  const sites = d.survey.construction.structures
  for (const site of sites) {
    const [west, north, east, south] = site.bounds_XZ
    const x = (west + east) / 2, z = (north + south) / 2
    const box = (u, y, v, ...args) => kit.box(x + u, site.pad_Y + y, z + v, ...args)
    const point = ([u, y, v]) => [x + u, site.pad_Y + y, z + v]
    const beam = (a, b, r, c) => kit.beam(point(a), point(b), r, c)
    if (site.id === 'A') terrace(box, beam, site.face_cut_width)
    if (site.id === 'B') monolith((a, b, c, tint) => kit.triangle(point(a), point(b), point(c), tint))
    if (site.id === 'C') shelter(box, beam)
  }
}

function terrace(box, beam, cut) {
  box(0, -.56, 0, 31.9, .5, 19.9, ash)
  const stones = [0xb2aa99, 0xbcb4a1, 0xaaa699, 0xc2b8a5, 0xb8ae9d]
  for (let row = 0; row < 10; row++) {
    const count = row % 2 ? 11 : 12
    const width = 31 / count
    for (let i = 0; i < count; i++) {
      box((i + .5) * width - 15.5, -.252, (row - 4.5) * 1.9,
        width - .025, .496, 1.88, stones[(i * 3 + row) % stones.length])
    }
  }
  // Separate the approach apron at the surveyed oblique cut.
  box(0, -.25, 9.75, cut, .5, .5, stones[1])
  for (const side of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      box(side * 15.75, -.25, i * 2 - 9, .5, .5, 1.975, i % 3 ? chalk : ash)
    }
    for (const end of [-1, 1]) {
      const start = end === 1 ? cut / 2 : 0
      const span = (15.5 - start) / 7
      for (let i = 0; i < 7; i++) {
        box(side * (start + span * (i + .5)), -.25, end * 9.75, span - .022, .5, .5, chalk)
      }
    }
    // Paired rear waystones leave the center strip open to the far lip.
    const u = side * 13.8
    box(u, .28, -8.4, 1.8, .56, 1.8, ash)
    box(u, 2.44, -8.4, 1.22, 3.84, 1.22, chalk)
    box(u, 2.48, -7.77, .88, 3.38, .065, blue)
    for (const y of [.63, 4.34]) box(u, y, -8.4, 1.53, .17, 1.53, bronze)
    box(u, 4.58, -8.4, 1.4, .31, 1.4, ash)
    box(u, 4.86, -8.4, .92, .28, .92, gold)
    for (const s of [-1, 1]) {
      beam([u, 1.55, -7.71], [u + s * .3, 2.8, -7.71], .046, gold)
      beam([u, 3.55, -7.71], [u + s * .3, 2.8, -7.71], .046, gold)
    }
  }
  for (let i = 0; i < 32; i++) {
    const a = i * Math.PI / 16
    const mark = (r, width, length, color) =>
      box(Math.sin(a) * r, -.012, Math.cos(a) * r, width, .024, length, color, a)
    mark(4.6, .91, .18, slate)
    mark(4.35, .86, .09, bronze)
    if (i % 4 === 0) mark(2.7, .17, i % 8 ? 1.45 : 2.96, bronze)
    else mark(4.05, .08, .26, slate)
  }
}

function monolith(tri) {
  const iron = 0x433839, patina = 0x396966, copper = 0x9a6339
  const granite = [0x887e75, 0x726e6d, 0x736e69, 0x968875, 0x817c78, 0xa59885, 0x90857a, 0x766f6c]
  // Closed courses. Clip the corners and turn the cut faces toward the east path.
  function carve(rows) {
    let last
    for (const [y, x, z, cut, color, offset = 0] of rows) {
      const ring = [[-x+cut,z],[x-cut,z],[x,z-cut],[x,-z+cut],[x-cut,-z],
        [-x+cut,-z],[-x,-z+cut],[-x,z-cut]].map(([u,v])=>[u+offset,y,v])
      for (let i = 0; i < 8; i++) {
        const n = (i+1)%8
        if (!last) tri([offset,y,0],ring[n],ring[i],slate)
        else {
          const tint = Array.isArray(color) ? color[i] : color
          tri(last[i],last[n],ring[n],tint)
          tri(last[i],ring[n],ring[i],tint)
        }
      }
      last = ring
    }
    for (let i = 1; i < 7; i++) tri(last[0],last[i],last[i+1],chalk)
  }

  // The western edge of the 5 × 5 bed meets steep talus. Pull the two sockets
  // inside the level part of the survey before bringing the stone above grade.
  for (const sign of [-1,1]) {
    carve([
      [-.25,1.245,2.5,.19,ash,sign*1.255],
      [.01,.982,2.47,.15,slate,sign*.998],
      [.16,.97,2.32,.17,0x716964,sign*.989],
      [.63,.956,2.31,.18,granite,sign*.982],
      [.72,.953,2.3,.18,iron,sign*.981],
      [.79,.964,2.32,.18,bronze,sign*.984],
      [.87,.964,2.32,.18,copper,sign*.984],
      [.99,.941,2.18,.23,0xb7a58d,sign*.973]
    ])
  }

  // One granite blade, dress-cut around the lower compass and rough-hewn
  // into an asymmetric summit. Its peak meets the survey at Y 17.3.
  carve([
    [.88,1.88,1.94,.39],
    [1.12,1.88,1.94,.39,iron],
    [1.29,1.81,1.73,.64,granite],
    [1.38,1.83,1.75,.64,bronze],
    [1.49,1.83,1.75,.64,copper],
    [1.61,1.78,1.62,.61,0xb2a18e],
    [3.33,1.78,1.62,.64,[0x797069,0x635e5b,0x6f6965,0x837865,0x787372,0x968977,0x83776c,0x706c6a]],
    [5.94,1.78,1.62,.78,[0x877e75,0x797472,0x716b69,0x908578,0x797473,0xa09483,0x8c8275,0x807975]],
    [7.67,1.78,1.62,.69,granite],
    [7.81,1.75,1.55,.68,0xafa18d],
    [8.04,1.69,1.46,.67,granite,-.03],
    [8.14,1.64,1.43,.69,0x5d5650,-.04],
    [8.24,1.66,1.43,.68,0x91897d,-.05],
    [9.51,1.42,1.23,.62,granite,.02],
    [10.42,.64,.8,.33,0xb2a696,.22],
    [11,.16,.28,.1,0xcbb999,.39]
  ])

  // Tangent, height and relief above the dressed surface. The approach runs
  // almost parallel to the south face, so repeat the mark around the blade.
  for (let face = 0; face < 4; face++) {
    const sign = face < 2 ? 1 : -1
    const at = (u,y,r) => face%2 ? [sign*(1.78+r),y,-sign*u] : [sign*u,y,sign*(1.62+r)]
    function facets(outline, apex, colors) {
      for(let i=0;i<outline.length;i++)
        tri(outline[i],outline[(i+1)%outline.length],apex,colors[i%colors.length])
    }
    // Cut-glass lozenges seat directly in the stone. A raised central ridge
    // splits the reflected sky tint from the darker, weathered edge.
    function inlay(x,y,w,h,base,depth,palette) {
      facets([at(x,y+h,base),at(x-w,y,base),at(x,y-h,base),at(x+w,y,base)],
        at(x,y,depth),palette)
    }
    const brass = [gold,bronze,copper,0xffdf92]
    const glass = [0xc3f6ff,0x4993af,0x216388,ice]
    inlay(0,5.37,.32,2.28,-.02,.15,[iron,bronze,copper,iron])
    inlay(0,5.42,.22,2.14,-.006,.22,glass)
    for (const s of [-1,1]) {
      // Two pairs of forked trail marks rise like the tips of tusks.
      for (const y of [3.58,5.04]) {
        const arm = (width,edge,tip,palette) => {
          const p=(u,h,r)=>at(s*u,y+h,r)
          const outline=[p(.05,-width,edge),p(.82,.73-width,edge),
            p(.93,1.43,edge),p(.67,.85+width,edge),p(.05,width,edge)]
          facets(s>0?outline:outline.reverse(),p(.76,.79,tip),palette)
        }
        arm(.2,-.012,.105,[iron,copper,bronze,iron,iron])
        arm(.105,-.006,.165,[0x3c96b0,ice,0xe2faff,ice,0x4993af])
      }
      inlay(s*.81,1.91,.087,.16,-.008,.077,brass)
      inlay(s*.79,7.01,.075,.18,-.008,.075,brass)
    }
    // A tapered chisel cut across each corner joins the slab to its socket.
    // Recessed bronze studs anchor the stone shoulders.
    const corner = (t, y, r) => {
      const cut = y<3.33 ? .61+.03*(y-1.61)/1.72 : .64+.14*(y-3.33)/2.61
      const x = 1.78-cut*.5+t+r, z = 1.62-cut*.5-t+r
      return [sign*x,y,(face%2?-sign:sign)*z]
    }
    const edge = (t,y) => corner(t,y,-.008)
    facets([edge(0,4.27),edge(-.205,2.37),edge(-.18,1.63),edge(.18,1.63),edge(.205,2.37)],
      corner(0,2.18,.137),[0xab9d8a,0x8d8276,slate,0x675f5b,0x817970])
    facets([edge(0,2.69),edge(-.248,2.28),edge(0,1.74),edge(.248,2.28)],
      corner(0,2.28,.226),brass)
    // A battered bronze compass with cardinal points and a turquoise boss.
    const cy=2.53
    const bands=[[.85,-.014],[.78,.114],[.65,.117],[.59,.045]]
    for (let i=0;i<24;i++) {
      const rim=(j,r,h)=>at(Math.cos(j*Math.PI/12)*r,cy+Math.sin(j*Math.PI/12)*r,h)
      for(let j=0;j<3;j++){
        const color=[i%2?iron:copper,i%3?bronze:gold,0x835232][j]
        const a=rim(i,...bands[j]),b=rim(i+1,...bands[j])
        const c=rim(i+1,...bands[j+1]),d=rim(i,...bands[j+1])
        tri(a,b,c,color)
        tri(a,c,d,color)
      }
      tri(rim(i,.59,.045),rim(i+1,.59,.045),at(0,cy,.052),i%2?patina:0x32565b)
      if(i%3===0){
        const tip=i%6===0 ? rim(i,.745,.109) : rim(i,.52,.043)
        const center=at(0,cy,.155),ridge=rim(i,.25,.228)
        for(const s of [-1,1]){
          const corner=rim(i+s*1.5,.24,.043)
          tri(center,corner,ridge,s>0?bronze:gold)
          tri(ridge,corner,tip,s>0?0xffe7a4:copper)
        }
      }
    }
    inlay(0,cy,.254,.254,.048,.31,glass)
  }
}

function shelter(box, beam) {
  for (const s of [-1, 1]) {
    const u = s * 4.18
    box(u, 3.15, 0, .25, .28, 6, pine)
    for (const v of [-2.7, 2.7]) {
      box(u, .08, v, .55, .96, .55, ash)
      box(u, 1.84, v, .32, 2.8, .32, pine)
      for (const h of [.6, 2.81]) box(u, h, v, .38, .12, .38, bronze)
      beam([u, 2.2, v], [u, 3.12, v * .59], .105, pine)
      beam([u, 2.36, v], [s * 3.2, 3.36, v], .11, pine)
    }
    for (const v of [-2.84, -1.42, 0, 1.42, 2.84]) {
      beam([0, 3.73, v], [s * 4.37, 3.18, v], .12, pine)
    }
    // Narrow stepped sod courses follow the shallow rafter pitch.
    for (let i = 0; i < 18; i++) {
      const y = 3.9 - i * .031
      const x = s * (i + .5) * .25
      box(x, y, 0, .25, .2, 6, [0x72763d, 0x86884a, 0x777c41, 0x909254][i % 4])
      for (const v of [-2.96, 2.96]) box(x, y - .105, v, .25, .15, .08, 0x966139)
    }
  }
  box(0, 3.62, 0, .26, .31, 6, pine)
}

