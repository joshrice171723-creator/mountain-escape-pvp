// Tileable stone, fired slate and planed oak. All wear is seeded, including the chipped joints.
import * as T from 'three'
export function keepDeck(floor,wall=false){
  const size=768
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  const c=canvas.getContext('2d',{alpha:false})
  let state=9865+floor+(wall?99:0)
  const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
  const wood=!wall&&floor===2
  const paint=(color,...pts)=>{
    c.beginPath()
    for(const [x,y] of pts)c.lineTo(x,y)
    c.closePath()
    c.fillStyle=color
    c.fill()
  }
  const line=(color,w,...pts)=>{
    c.beginPath()
    for(const [x,y] of pts)c.lineTo(x,y)
    c.strokeStyle=color;c.lineWidth=w;c.stroke()
  }
  c.fillStyle=wood?'#322523':'#343435';c.fillRect(0,0,size,size)
  const rows=wood?24:wall?10:14
  const step=size/rows
  // Different bond widths and alternating courses on the prison flagstones.
  // The first and last edges meet across a texture wrap.
  const prison=!wall&&floor===1
  const levels=Array.from({length:rows+1},(_,i)=>
    step*(i+(!prison||!i||i===rows?0:.235*Math.sin(i*2.43)+.08*Math.sin(i*.65))))
  for(let j=0;j<rows;j++){
    const y=levels[j]
    const offset=rand()*170
    const n=wood?3:wall?7:prison?[7,11,6,8,10,7,6,11,8,6,9,8,7,10][j]:8
    const cuts=Array.from({length:n+1},(_,i)=>offset+i*size/n+(i&&i<n?(rand()-.5)*size/n*.62:0))
    for(let i=0;i<n;i++){
      const w=cuts[i+1]-cuts[i],h=levels[j+1]-y
      const shade=rand(),a=rand()*7+2,b=rand()*5+2
      const seed=state
      for(const shift of cuts[i+1]>size?[0,-size]:[0]){
        state=seed
        c.save();c.translate(cuts[i]+shift,y)
        const tone=wood?'#875a42':wall?'#858079':floor===3?'#6d6970':'#858982'
        const edge=wood?1:prison?1.15+.42*rand():1.35
        const outline=[[edge,a],[a,edge],[w-b,edge],[w-edge,b],[w-edge,h-a],[w-a,h-edge],[b,h-edge],[edge,h-b]]
        paint(tone,...outline)
        c.clip()
        c.fillStyle=shade>.53?'rgba(247,221,174,'+(shade-.53)*.29+')':'rgba(24,36,46,'+(.53-shade)*.51+')'
        c.fillRect(0,0,w,h)
        const wash=c.createLinearGradient(0,0,w*.22,h)
        wash.addColorStop(0,'#fff3ce33');wash.addColorStop(.35,'#b4afa500');wash.addColorStop(.95,'#14192530')
        c.fillStyle=wash;c.fillRect(0,0,w,h)
        line('#f4deae63',2.8,outline[7],outline[0],outline[1],outline[2])
        line('#0e142485',3.3,outline[3],outline[4],outline[5],outline[6])
        if(wood){
          const k=rand()*w
          for(let z=0;z<40;z++){
            const t=rand()*h
            line(z%2?'#39181343':'#f3ba7936',.4+rand(),[0,t],[k-19,t+rand()*2],[k,t+(t-h*.5)*.39],[k+24,t],[w,t+rand()*2])
          }
          for(const x of [7,w-7])for(const t of [7,h-7]){
            c.fillStyle='#332825';c.fillRect(x,t,3,3);c.fillStyle='#cfa46b';c.fillRect(x,t,2,1)
          }
        }else{
          if(prison){
            // A few old repairs and lichen deposits collect at the joint.
            const left=rand()<.5,px=left?0:w,py=rand()<.5?0:h
            const stain=c.createRadialGradient(px,py,0,px,py,Math.min(w,h)*.8)
            stain.addColorStop(0,rand()<.4?'#48462164':'#302d284d')
            stain.addColorStop(1,'#443e3100')
            c.fillStyle=stain;c.fillRect(0,0,w,h)
            if(rand()<.34){
              const x=w*(.25+.5*rand()),y=h*(.3+.4*rand())
              for(let q=0;q<16;q++){
                const dx=x+(rand()-.5)*19,dy=y+(rand()-.5)*11
                c.fillStyle=q%3?'#2c282b57':'#ffeacb4f'
                c.fillRect(dx,dy,1+rand()*2,1+rand())
              }
            }
          }
          for(let q=0;q<7;q++){
            const x=rand()*w,v=rand()<.5?0:h,dy=v?-1:1
            paint('#201f224a',[x,v],[x+rand()*8,v+dy*(2+rand()*4)],[x+rand()*15,v])
          }
          if(rand()<.23){
            const x=w*(.24+rand()*.5),m=rand()*19-9
            line('#24242b94',1.1,[x,0],[x+m,h*.22],[x+m-3,h*.31],[x+m+8,h*.47],[x+m+5,h*.68])
            line('#3131307c',.7,[x+m-3,h*.31],[x-8,h*.29],[x-15,h*.42])
          }
        }
        c.restore()
      }
    }
  }
  // Wrapped coarse stains, grain and fine pitting share the mortar height field.
  const data=c.getImageData(0,0,size,size),buf=data.data
  for(const span of [96,32,8,2]){
    const n=size/span,grid=Float32Array.from({length:n*n},()=>rand()-.5)
    const amp=wood?11:span===96?39:span===32?30:21
    for(let y=0;y<size;y++){
      const t=y%span/span,j=Math.floor(y/span)*n,k=(j+n)%(n*n)
      for(let x=0;x<size;x++){
        const u=x%span/span,i=Math.floor(x/span),v=(i+1)%n
        const d=((grid[j+i]*(1-u)+grid[j+v]*u)*(1-t)+(grid[k+i]*(1-u)+grid[k+v]*u)*t)*amp
        const p=(y*size+x)*4
        buf[p]+=d;buf[p+1]+=d;buf[p+2]+=d
      }
    }
  }
  c.putImageData(data,0,0)
  const map=new T.CanvasTexture(canvas)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}
