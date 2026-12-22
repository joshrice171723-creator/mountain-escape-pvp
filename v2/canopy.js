import {groveBatch} from './forest.js'
import * as T from 'three'
import {addLeafy} from './leafy.js'

const palettes={
  frost:[0x366479,0x75a6bc,0xc1e6ef,0xf3ffff],
  moor:[0x503763,0x744d87,0x9e72af,0xd396c9],
  clay:[0x9c4027,0xc95d26,0xe98026,0xffbe4a],
  pine:[0x165547,0x237855,0x389958,0x81bc53]
}

// The stem starts at the lower edge. Keep a forked silhouette at small mip levels.
function branchMap(fir){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const c=canvas.getContext('2d')
  function twig(x,y,length,angle,width,shade){
    c.save()
    c.translate(x,y)
    c.rotate(angle)
    c.fillStyle='rgb('+[shade,shade,shade].join(',')+')'
    c.beginPath()
    c.moveTo(-width,0)
    c.lineTo(0,-length)
    c.lineTo(width,0)
    c.fill()
    c.restore()
  }
  twig(128,256,235,0,6,135)
  for(let i=0;i<9;i++)for(const side of [-1,1]){
    const y=233-i*24+side*5,a=side*(.94+.12*Math.sin(i*5+side))
    const len=fir?119-i*10:91-i*6
    twig(128,y,len,a,4,162)
    const n=fir?19:7
    for(let j=1;j<=n;j++){
      const x=128+Math.sin(a)*len*j/n,v=y-Math.cos(a)*len*j/n
      for(const k of [-1,1]){
        const light=176+j*48/n+22*Math.sin(i*13+j*7+k)
        const angle=a+k*(.86-.55*j/n)
        if(fir)twig(x,v,33-12*j/n,angle,4,light)
        else{
          c.save()
          c.translate(x,v)
          c.rotate(angle)
          for(const s of [-1,1]){
            const shade=light+s*13
            c.fillStyle='rgb('+[shade,shade,shade].join(',')+')'
            c.beginPath()
            c.moveTo(0,0)
            c.lineTo(s*11,-15)
            c.lineTo(s*6,-14)
            c.lineTo(s*8,-24)
            c.lineTo(0,-34)
            c.fill()
          }
          c.restore()
        }
      }
    }
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}

export function createCanopy(group,trees,wilderness=group){
  const orchard=([x,z])=>Math.abs(x)<=23&&z>=-9&&z<=20
  // The V2 houses occupy these former background thickets, beyond playable streets.
  const garden=([x,z])=>!(z>0&&z<15&&(x<-10||x>16))
  addLeafy(group,trees.filter(t=>orchard(t)&&garden(t)))
  trees=trees.filter(t=>!orchard(t))
  const plane=new T.PlaneGeometry(1,1).translate(0,.5,0)
  const pose=new T.Object3D(),tint=new T.Color()
  function batch(fir){
    const mesh=groveBatch(plane,branchMap(fir),fir?'Fir boughs':'Broadleaf boughs')
    wilderness.add(mesh)
    return mesh
  }
  const branches=batch(true),leaves=batch(false)
  let lastX=Infinity,lastZ=Infinity,lastQuality
  return (hero,quality='ultra')=>{
    const low=quality==='low'
    const reach=low?24:quality==='ultra'?42:34
    if(quality===lastQuality&&(hero.x-lastX)**2+(hero.z-lastZ)**2<25)return
    lastQuality=quality
    lastX=hero.x
    lastZ=hero.z
    branches.count=leaves.count=0
    const distance=([x,z])=>(x-lastX)**2+(z-lastZ)**2
    const local=trees.filter(t=>distance(t)<reach**2).sort((a,b)=>distance(a)-distance(b))
    for(const [x,z,h,autumn,zone] of local){
      // Stable variation at each existing trunk. Thin distant stands by whole whorls.
      const variant=Math.sin(x*7.91+z*3.87)
      const spread=.97+.12*variant
      const light=.95+.14*Math.sin(z*4.7-x)
      const distant=low||(x-lastX)**2+(z-lastZ)**2>26**2
      const far=z< -280||Math.abs(x)>170
      const acacia=z<0&&zone==='clay'&&!far
      const broad=autumn||acacia||(far&&zone==='clay')
      const mesh=broad?leaves:branches
      function add(dx,y,dz,a,pitch,w,l,color){
        if(mesh.count>=mesh.instanceMatrix.count)return
        pose.position.set(x+h*dx,h*y,z+h*dz)
        pose.rotation.set(pitch+.07*variant,a,0,'YXZ')
        pose.scale.set(w*h*spread,l*h*(1-.065*variant),1)
        pose.updateMatrix()
        mesh.setMatrixAt(mesh.count,pose.matrix)
        mesh.setColorAt(mesh.count++,tint.setHex(color).multiplyScalar(light))
      }
      if(broad){
        const near=Math.abs(x)<15&&z> -12
        for(let i=0;i<18;i+=distant?2:1){
          const k=i%3-1,top=i>=12,b=i%5*2.4
          const a=acacia||far||top?i*2.4:Math.PI/2-b+.43*Math.sin(i)
          const dx=acacia?k*.22:far||top?0:Math.cos(b)*(near?.27:.18)
          const dz=acacia?(k?.08:-.14):far||top?0:Math.sin(b)*.19
          const y=acacia?(k?.65:.84):far?.69:top?.86:.62
          const pitch=acacia?1.38+.22*Math.sin(i):top?.82:1.42+.51*Math.sin(i*4)
          add(dx,y,dz,a,pitch,.23,acacia?.32:far?.38:.295,
            pitch>1.55?0xe65217:top||acacia?0xffbc36:0xff8220)
        }
      }else{
        const palette=palettes[zone]||[0x205842,0x36764b,0x528c48,0x79a453]
        const spokes=distant?4:8
        for(let i=0;i<4;i++)for(let j=0;j<spokes;j++){
          const a=j*Math.PI*2/spokes+i*1.16+x*.61+variant*.43
          const r=.246-i*.038
          add(.28*r*Math.sin(a),.385+i*.134,.28*r*Math.cos(a),a,
            Math.PI-Math.atan2(r*.79,.198)+.11*Math.sin(a*3+i),r*.81,Math.hypot(r*.79,.198),palette[i])
        }
      }
    }
    for(const mesh of [branches,leaves]){
      mesh.instanceMatrix.needsUpdate=true
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    }
  }
}


