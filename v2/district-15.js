// Grave March. Barrel vault and gable openings share the measured pad datum.
const sides=[-1,1],slate=[0x484554,0x575466,0x646174,0x706a79]
const lime=[0x97909a,0xaca4a4,0x888392,0x968c92,0xb4adad]
const marble=0xd0c9bb,bronze=0xa47951,violet=0xa970e7,amber=0xffbf61
const vault=x=>5+6*Math.sqrt(Math.max(0,1-(x/13)**2))
const graves=Array.from({length:6},(_,i)=>({v:2*i-5,h:[1.22,1.64,.86,2,1.58,1.14][i]}))

export function siteTop(p,x,z){
  const [w,n,e,b]=p.bounds_XZ
  if(x<w||x>e||z<n||z>b)return -Infinity
  const u=x-(w+e)/2,v=z-(n+b)/2,a=Math.abs(u)
  if(p.kind==='room'){
    const front=z>=b-p.thickness&&Math.abs(x-p.opening_XZ[0])>p.face_cut_width/2
    const back=z<=n+p.thickness&&Math.abs(x-p.exit_XZ[0])>p.clear_width/2
    return front||back||a>=12.2?p.pad_Y+vault(a):-Infinity
  }
  if(p.kind==='deck'){
    for(const g of graves){
      if(Math.abs(a-10.47)<=.42&&Math.abs(v-g.v)<=.62)return p.pad_Y+g.h
    }
    return -Infinity
  }
  if(Math.abs(a-3.46)<=.54&&Math.abs(Math.abs(v)-2.93)<=.54)return p.pad_Y+3.65
  if(Math.abs(u+3.46)<=.46&&Math.abs(v)<=1.42)return p.pad_Y+1.18
  return -Infinity
}

export function buildSites(d,kit){
  for(const p of d.survey.construction.structures){
    const [w,n,e,b]=p.bounds_XZ,x=(w+e)/2,z=(n+b)/2
    const at=([u,h,v])=>[x+u,p.pad_Y+h,z+v]
    const box=(u,h,v,...a)=>kit.box(...at([u,h,v]),...a)
    const beam=(a,b,...args)=>kit.beam(at(a),at(b),...args)
    const rock=(u,h,v,...a)=>kit.rock(...at([u,h,v]),...a)
    function quad(a,b,c,d,tint){
      kit.triangle(at(a),at(b),at(c),tint)
      kit.triangle(at(a),at(c),at(d),tint)
    }
    if(p.kind==='room')crypt(p,box,beam,rock,quad)
    if(p.kind==='deck')terrace(box,quad)
    if(p.kind==='shed')shrine(box,beam,rock,quad)
  }
}

function crypt(p,box,beam,rock,quad){
  // Angular stations concentrate facets where the vault curves into its walls.
  for(let i=0;i<36;i++){
    const a=-13*Math.cos(i*Math.PI/36),b=-13*Math.cos((i+1)*Math.PI/36)
    const h=vault(a),k=vault(b)
    for(const drop of [0,.4]){
      quad([a,h-drop,-9],[b,k-drop,-9],[b,k-drop,9],[a,h-drop,9],
        drop?lime[i%5]:slate[i%4])
    }
    for(const s of sides){
      const v=s*9
      quad([a,h,v],[b,k,v],[b,k-.4,v],[a,h-.4,v],marble)
    }
    for(const v of [-7.9,-4,0,4,7.9])beam([a,h-.54,v],[b,k-.54,v],.16,i%3?lime[1]:bronze)
  }
  for(const s of sides){
    for(let j=0;j<10;j++){
      const z=(j-4.5)*1.64
      box(s*12.6,2,z,.8,5.2,1.64,lime[j%5])
      const h=vault(12.2)-.4
      quad([s*12.2,4.6,z-.82],[s*12.2,h,z-.82],[s*12.2,h,z+.82],[s*12.2,4.6,z+.82],lime[j%5])
      for(const y of [.55,3.9])box(s*12.61,y,z,.78,.17,1.64,slate[2])
    }
    const gap=(s===1?p.face_cut_width:p.clear_width)/2
    const outside=s*9,inside=s*8.2
    const arch=u=>4.18+3.38*(1-Math.abs(u/gap))**.74
    for(let i=0;i<20;i++){
      const a=(i/10-1)*gap,b=((i+1)/10-1)*gap
      for(const v of [inside,s*8.77]){
        quad([a,arch(a),v],[b,arch(b),v],[b,vault(b)-.4,v],[a,vault(a)-.4,v],lime[i%5])
      }
      quad([a,arch(a),inside],[b,arch(b),inside],[b,arch(b),outside],[a,arch(a),outside],slate[i%4])
      for(const rise of [.24,.68]){
        beam([a,arch(a)+rise,s*8.84],[b,arch(b)+rise,s*8.84],.16,rise>.5?slate[1]:marble)
      }
    }
    for(const dir of sides){
      // Split cheek masonry at the actual jamb, independent of the roof facets.
      for(let i=0;i<12;i++){
        const step=(13-gap)/12,a=dir*(gap+i*step),b=a+dir*step
        const h=vault(a)-.4,k=vault(b)-.4
        for(const v of [inside,s*8.71]){
          quad([a,-.6,v],[b,-.6,v],[b,k,v],[a,h,v],lime[i%5])
        }
        quad([a,h,inside],[b,k,inside],[b,k,s*8.71],[a,h,s*8.71],lime[0])
        if(i===0||i===11){
          const u=i===0?a:b,y=i===0?h:k
          quad([u,-.6,inside],[u,-.6,outside],[u,y,outside],[u,y,inside],slate[2])
        }
      }
      for(const offset of [.36,3.15,6.14]){
        const u=dir*(gap+offset),h=vault(Math.abs(u)+.33)-.5
        box(u,h/2,s*8.83,.64,h,.32,slate[1])
        box(u,h/2,s*8.94,.24,h,.12,marble)
        for(const y of [.48,h-.5])box(u,y,s*8.82,.7,.32,.36,bronze)
      }
      // Hooded mourners in recessed niches, carved into the front masonry.
      const u=dir*(gap+1.72)
      box(u,3.16,s*8.735,1.86,5.6,.06,slate[0])
      box(u,.72,s*8.87,1.82,.65,.26,marble)
      box(u,2.62,s*8.84,1.1,3.22,.18,lime[1])
      rock(u,4.58,s*8.84,.62,.77,.16,marble)
      box(u,4.56,s*8.973,.59,.62,.05,slate[1])
      for(const k of sides){
        beam([u+k*.57,3.88,s*8.9],[u,3.1,s*8.9],.1,marble)
        box(u+k*.14,4.66,s*8.999,.1,.08,.002,violet)
      }
    }
    for(let i=0;i<12;i++){
      const point=(j,r)=>[r*Math.sin(Math.PI*j/6),9.28+r*Math.cos(Math.PI*j/6),s*8.88]
      beam(point(i,.82),point(i+1,.82),.086,bronze)
      if(i%2===0)beam(point(i,.82),point(i+5,.82),.048,violet)
    }
  }
}

function terrace(box,quad){
  box(0,-.48,0,21.98,.58,13.98,slate[0])
  for(const s of sides){
    for(const {v,h} of graves){
      for(let i=0;i<3;i++){
        const u=s*(3.05+2.8*i)
        box(u,-.148,v,2.64,.3,1.78,slate[(i+2)%4])
        box(u,-.035,v,1.95,.08,1.16,slate[1])
        box(u+s*.5,-.02,v,.13,.056,.84,lime[2])
      }
      const x=s*10.47
      box(x,.14,v,.84,.28,1.24,slate[0])
      box(x,(h+.06)/2,v,.38,h-.5,.94,lime[0])
      for(const k of sides){
        const u=x+k*.19
        quad([u,h-.22,v-.47],[u,h-.22,v+.47],[u,h-.13,v+.47],[u,h,v-.47],lime[2])
      }
      quad([x-.19,h,v-.47],[x+.19,h,v-.47],[x+.19,h-.13,v+.47],[x-.19,h-.13,v+.47],lime[1])
      for(const k of sides){
        const z=v+k*.47,y=k>0?h-.13:h
        quad([x-.19,h-.22,z],[x+.19,h-.22,z],[x+.19,y,z],[x-.19,y,z],lime[0])
      }
      box(x-s*.195,h*.53,v,.02,.36,.13,slate[1])
      box(x-s*.195,h*.6,v,.02,.09,.46,slate[1])
    }
  }
}

function shrine(box,beam,rock,quad){
  for(const s of sides){
    const u=s*3.46
    for(const end of sides){
      const v=end*2.93
      box(u,.08,v,1.08,.96,1.08,slate[1])
      box(u,1.89,v,.64,2.8,.64,marble)
      for(const h of [.68,3.12])box(u,h,v,.81,.19,.81,bronze)
      box(u,3.41,v,1.08,.48,1.08,lime[1])
      for(const k of sides)box(u+.14*k,1.92,v+end*.32,.055,2.18,.036,lime[2])
      beam([u,3.36,v],[s*2,4.42,v],.14,marble)
    }
    for(let i=0;i<14;i++){
      const a=i*.5-3.5,b=a+.5
      for(const drop of [0,.2]){
        quad([0,6-drop,a],[s*4,3.68-drop,a],[s*4,3.68-drop,b],[0,6-drop,b],slate[i%4])
      }
      quad([s*4,3.68,a],[s*4,3.48,a],[s*4,3.48,b],[s*4,3.68,b],bronze)
    }
    for(const v of [-3.5,3.5])quad([0,6,v],[s*4,3.68,v],[s*4,3.48,v],[0,5.8,v],marble)
  }
  box(-3.46,.5,0,.92,1,2.84,lime[0])
  box(-3.46,1.09,0,.92,.18,2.84,bronze)
  for(let j=-2;j<=2;j++){
    const h=.28+.1*(j%2)
    box(-3.46,1.18+h/2,j*.47,.16,h,.16,marble)
    rock(-3.46,1.26+h,j*.47,.065,.14,.065,amber)
  }
}
