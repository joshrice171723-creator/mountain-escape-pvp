// One north-up map per entrance. All platform fragments share the same room UVs.
export function entrySurface(T, p) {
  const canvas = document.createElement('canvas')
  const size = 1024, tau = Math.PI * 2
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d', {alpha: false})
  const cx = size * (.5 + (p.cx ?? 0) / 50), cy = size * (.5 + (p.cz ?? 0) / 54)
  let seed = 81133 + 999 * p.index
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const pick = list => list[Math.floor(rand() * list.length)]
  const rect = (color, x = 0, y = 0, w = size, h = size) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function path(points, color, width = 0) {
    c.beginPath()
    for (const [x,y] of points) c.lineTo(x, y)
    if (width) {
      c.strokeStyle = color
      c.lineWidth = width
      c.stroke()
    } else {
      c.closePath()
      c.fillStyle = color
      c.fill()
    }
  }
  function circle(x, y, r, color, width = 0) {
    c.beginPath()
    c.arc(x, y, r, 0, tau)
    if (width) {
      c.lineWidth = width
      c.strokeStyle = color
      c.stroke()
    } else {
      c.fillStyle = color
      c.fill()
    }
  }
  function haze(x, y, radius, color) {
    const fill = c.createRadialGradient(x,y,0,x,y,radius)
    fill.addColorStop(0, color)
    fill.addColorStop(1, color.slice(0,7) + '00')
    rect(fill, x-radius, y-radius, radius*2, radius*2)
  }
  function star(x, y, r, color, n = 4) {
    const pts = []
    for (let i = 0; i < n*2; i++) {
      const a = i * Math.PI / n, d = i % 2 ? r*.26 : r
      pts.push([x + d*Math.cos(a), y + d*Math.sin(a)])
    }
    path(pts, color)
  }
  // Keep decorative wear independent of the original board, leaf and fissure layout.
  function weather(draw) {
    const layoutSeed = seed
    draw()
    seed = layoutSeed
  }
  function observatory() {
    rect('#141733')
    for (let i = 0; i < 38; i++) haze(rand()*size, rand()*size, 120+rand()*175, pick(['#694b985e','#29559555','#10162c66']))
    for (let i = 0; i < 1300; i++) {
      const x = rand()*size, y = rand()*size
      if (i%16) circle(x,y,.45+rand()*1.35,'#c1d4f8b0')
      else star(x,y,3+rand()*6,'#c9eaff')
    }
    c.save()
    c.translate(cx,cy)
    c.scale(1,50/54)
    const gold = '#d7a960'
    for (const r of [150,293,480]) {
      circle(0,0,r,'#0c112b',25)
      circle(0,0,r-12,gold,3)
      circle(0,0,r+12,gold,2)
      weather(() => {
        c.save()
        for (let i = 0; i < 24; i++) {
          c.rotate(rand()*tau)
          rect(i%3 ? '#fff0bc88' : '#5d473caa',r-13,-2,2,3+rand()*11)
        }
        c.restore()
      })
      for (let i = 0; i < 96; i++) {
        c.rotate(tau/96)
        rect(i%4 ? '#937e70' : '#eac786',r-10,-1,i%4 ? 8 : 20,2)
      }
    }
    for (let i = 0; i < 12; i++) {
      c.rotate(tau/12)
      path([[163,0],[281,0]],'#dcb974aa',1.7)
      path([[305,0],[468,0]],'#dcb974aa',1.7)
      for (const r of [222,390]) {
        circle(r,0,16,'#191730')
        circle(r,0,16,gold,2.5)
        star(r,0,13,'#bff3ff')
      }
      circle(293,0,8,'#ffe4a5')
    }
    for (let i = 0; i < 3; i++) {
      c.rotate(tau/3)
      c.beginPath()
      c.ellipse(0,0,453,191,.27,0,tau)
      c.strokeStyle = '#90bde6aa'
      c.lineWidth = 2
      c.stroke()
    }
    c.restore()
  }
  // Shared displaced vertices keep adjacent fracture edges coincident.
  function fractures(frozen) {
    const nodes = []
    for (let j = 0; j < 13; j++) {
      nodes.push([])
      for (let i = 0; i < 13; i++) nodes[j].push([(i-1)*106+rand()*64,(j-1)*106+rand()*64])
    }
    const edges = []
    for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) {
      const a = nodes[j][i], b = nodes[j][i+1], d = nodes[j+1][i], e = nodes[j+1][i+1]
      const grad = c.createLinearGradient(...a,...e)
      grad.addColorStop(0, frozen ? pick(['#164c87','#247cae','#216296']) : pick(['#4c373c','#3b343d','#412d31']))
      grad.addColorStop(1, frozen ? pick(['#51d6ea','#9addff','#4a9fd9']) : '#201c26')
      path([a,b,e,d],grad)
      path([a,d,e],frozen ? '#c7ffff30' : '#150e182d')
      edges.push([a,b],[a,d])
      if (rand() < .28) edges.push(rand() < .5 ? [a,e] : [b,d])
    }
    weather(() => {
      for (let i = 0; i < 450; i++) {
        const x = rand()*size, y = rand()*size
        if (frozen) {
          // Parallel skate-like abrasions and small air pockets below the ice.
          const d = 6+rand()*51
          path([[x,y],[x+d,y-d*.48],[x+d*.35,y-d*.12]],'#d9ffff38')
          if (i%3 === 0) circle(x,y,1+rand()*3,'#cefaff70',1)
        } else {
          const r = 2+rand()*7
          path([[x-r,y],[x,y-r*.6],[x+r,y-1],[x+r*.35,y+r*.5]],'#130f1a68')
          path([[x-r,y],[x,y-r*.6],[x+r,y-1]],'#bf90834d',1.4)
        }
      }
    })
    c.lineJoin = 'round'
    for (const [a,b] of edges) {
      const chain = [a]
      for (let j = 1; j < 6; j++) chain.push([a[0]+(b[0]-a[0])*j/6+rand()*20-10,a[1]+(b[1]-a[1])*j/6+rand()*20-10])
      chain.push(b)
      const w = .45+rand()**2*1.44
      path(chain,frozen ? '#17548791' : '#140d16',9*w)
      if (frozen || rand() < .47) {
        path(chain,frozen ? '#8de6ff70' : '#ef522346',18*w)
        path(chain,frozen ? '#a0f4ff' : '#de3f16',4.5*w)
        path(chain,frozen ? '#efffff' : '#ffb13f',1.9*w)
      }
    }
  }
  function iron() {
    rect('#231f25')
    for (let y = 0; y < size; y += 128) for (let x = 0; x < size; x += 128) {
      rect('#9e6038', x+2,y+2,124,124)
      rect('#dfa265', x+2,y+2,124,3)
      rect('#553526', x+6,y+6,116,116)
      rect(pick(['#41414a','#493d3a','#524846']),x+9,y+9,110,110)
      c.save()
      c.translate(x+64,y+64)
      if ((x+y)%256) c.rotate(Math.PI/2)
      for (let j = -4; j <= 4; j++) {
        const k = 10*j
        rect('#9e8774',-39,k-3,78,7)
        rect('#17161e',-39,k-4,78,6)
        if (rand() < .28) rect('#ce5424',-36+rand()*36,k-1,32,2)
      }
      rect('#79503c',-5,-47,10,94)
      rect('#d69953',-5,-47,2,94)
      weather(() => {
        for (let i = 0; i < 9; i++) {
          const u = (i%2 ? 1 : -1)*(41+rand()*14), v = rand()*90-45
          rect('#351e1b90',u,v,2+rand()*3,3+rand()*9)
          rect('#ec9b5566',u,v,1.5,3)
        }
      })
      for (const u of [-46,46]) for (const v of [-46,46]) {
        circle(u,v,5,'#261e21')
        circle(u,v-1,3,'#e4af6d')
      }
      c.restore()
    }
  }
  function grove() {
    rect('#685239')
    for (let i = 0; i < 235; i++) {
      const x = rand()*size, y = rand()*size, r = 30+rand()*104
      haze(x,y,r,pick(['#212f1ccc','#899448be','#44632ad9','#9b7548bb']))
      for (let j = 0; j < 23; j++) {
        const a = rand()*tau, d = rand()*r*.76
        circle(x+d*Math.cos(a),y+d*Math.sin(a),1+rand()*5,pick(['#192e213f','#b1bf6a55','#4a56283f']))
      }
    }
    for (let i = 0; i < 27; i++) {
      let x = rand()*size, y = rand()*size, a = rand()*tau
      for (let k = 0; k < 14; k++) {
        a += rand()-.5
        const u = x+Math.cos(a)*29, v = y+Math.sin(a)*29
        path([[x,y],[u,v]],'#382e24',17-k)
        path([[x,y-3],[u,v-3]],'#96724a',8-k*.55)
        x = u
        y = v
      }
    }
    for (let i = 0; i < 820; i++) {
      c.save()
      c.translate(rand()*size, rand()*size)
      c.rotate(rand()*tau)
      const r = 5+rand()*11
      path([[-r,2],[1,-r*.28],[r+2,3],[1,r*.55+3]],'#1b201d65')
      path([[-r,0],[0,-r*.45],[r,0],[0,r*.45]],pick(['#929b42','#bc823d','#c89e4a','#55752e','#344724']))
      path([[-r,0],[r*.57,0]],'#422f2688',1.4)
      c.restore()
    }
  }
  function dock() {
    rect('#201b1d')
    for (let y = 0; y < size; y += 32) {
      for (let x = -64*((y/32)%4); x < size; x += 256) {
        rect(pick(['#845438','#986843','#956142','#714632','#a67a51','#82563a']),x+2,y+2,252,29)
        rect('#d1a471',x+3,y+2,250,2)
        rect('#4f3326',x+3,y+28,250,3)
        for (let i = 0; i < 12; i++) {
          const start = x+rand()*112, h = y+5+rand()*21
          path([[start,h],[start+48,h+rand()*4-2],[start+74,h],[start+85+rand()*54,h-1]],pick(['#3c201f59','#ecbb733e']),.7+rand())
        }
        weather(() => {
          const end = rand()<.5 ? x+2 : x+254, dir = end<x+128 ? 1 : -1
          const h = y+8+rand()*15, tip = end+dir*(15+rand()*44)
          path([[end,h-2],[tip,h+1],[end+dir*11,h+1],[end,h+3]],'#372022a0')
          path([[end,h+3],[tip,h+1]],'#ffcf9270',1)
        })
        for (const u of [x+11,x+245]) for (const v of [y+9,y+23]) circle(u,v,2.5,'#302627')
        if (rand() < .38) {
          c.save()
          c.translate(x+40+rand()*171,y+16)
          c.scale(2.65,1)
          circle(0,0,3,'#492e24')
          circle(0,0,6,'#5b3b2b',1)
          c.restore()
        }
      }
    }
  }
  function keep() {
    rect('#302e35')
    for (let y = 0; y < size; y += 64) for (let x = -(y%128); x < size; x += 128) {
      rect('#47454a',x+2,y+2,125,61)
      rect(pick(['#77777d','#686971','#838181','#716e70']),x+2,y+2,122,57)
      rect('#aaa69e',x+3,y+2,119,2.5)
      weather(() => {
        const u = x+14+rand()*94, r = 3+rand()*9
        path([[u-r,y+2],[u,y+r*.72],[u+r,y+2]],'#48454b')
        path([[u-r,y+3],[u,y+r*.72+1],[u+r,y+3]],'#bab4a9',1.5)
        for (let i = 0; i < 8; i++) {
          const a = x+8+rand()*99, b = y+12+rand()*40
          rect('#37323c49',a,b,2+rand()*6,2)
          rect('#ffe6c333',a,b+2,3,1)
        }
      })
      rect('#96908a',x+2,y+4,2,52)
    }
    c.save()
    c.translate(cx,cy)
    for (let i = 0; i < 2; i++) {
      c.rotate(Math.PI/2)
      rect('#4b1525',-84,-1100,168,2200)
      rect('#942033',-76,-1100,152,2200)
      for (let y = -1100; y < 1100; y += 7) rect('#ffd9af12',-75,y,150,2)
      for (const x of [-70,70]) {
        rect('#dea652',x-2,-1100,4,2200)
        rect('#c39656',x*.74,-1100,2,2200)
        for (let y = -1056; y <= 1056; y += 32) star(x*.87,y,7,'#f4c87c')
      }
      for (let y = -1080; y <= 1080; y += 120) {
        path([[-32,y],[0,y-38],[32,y],[0,y+38],[-32,y]],'#c16d478d',3)
        star(0,y,18,'#d6a456',6)
      }
    }
    c.restore()
  }
  function marble() {
    rect('#b78953')
    c.save()
    c.translate(cx,cy)
    c.rotate(Math.PI/4)
    for (let i = -13; i <= 13; i++) for (let j = -13; j <= 13; j++) {
      const x = i*96, y = j*96, light = (i+j)%2
      rect(light ? '#e4d7ce' : '#30223d',x+1,y+1,94,94)
      rect(light ? '#fff9e8ab' : '#b99cbd66',x+2,y+2,92,2)
      rect('#20162855',x+2,y+92,92,3)
      for (let k = 0; k < 4; k++) {
        const v = y+16+rand()*54
        path([[x+1,v],[x+29,v-9],[x+48,v+5],[x+59,v+1],[x+95,v+17]],light ? '#8a658b33' : '#ab8dba25',1+rand()*2)
      }
    }
    for (let x = -1248; x <= 1248; x += 96) for (let y = -1248; y <= 1248; y += 96) {
      circle(x,y,10,'#daac69')
      circle(x,y,6,'#542645')
    }
    for (const r of [172,356,540]) {
      circle(0,0,r,'#311c37',39)
      for (const d of [-19,-13,13,19]) circle(0,0,r+d,'#dfa95e',3)
      for (let i = 0; i < 48; i++) {
        c.rotate(tau/48)
        star(r,0,i%2 ? 5 : 11,'#ffdc99')
      }
    }
    c.restore()
  }
  const draw = [observatory, iron, grove, dock, keep, () => fractures(true), marble, null, () => fractures(false)]
  draw[p.index]()
  // Fine surface wear under the larger motifs. Mipmaps filter this at distance.
  const pixels = c.getImageData(0,0,size,size)
  const grain = [9,26,24,19,25,12,10,0,27][p.index]
  for (let i = 0; i < pixels.data.length; i += 4) {
    const n = (rand()-.5)*grain
    pixels.data[i] += n
    pixels.data[i+1] += n
    pixels.data[i+2] += n
  }
  c.putImageData(pixels,0,0)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.MirroredRepeatWrapping
  map.anisotropy = 4
  return new T.MeshStandardMaterial({
    map, roughness: p.index === 5 || p.index === 6 ? .39 : .84,
    metalness: p.index === 1 ? .3 : .04,
    emissiveMap: map, emissive: 0xffffff, emissiveIntensity: p.index === 8 ? .39 : .16
  })
}
