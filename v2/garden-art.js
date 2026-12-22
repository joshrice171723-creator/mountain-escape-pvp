import * as T from 'three'
import {riverX} from './geography.js'

// One painted sheet covers the main lane, bank approach and merchant cut-through.
// Its irregular edges end below the banks of the stream.
export function addGardens(group){
  let seed=8726
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const pick=a=>a[Math.floor(rnd()*a.length)]
  const tau=Math.PI*2
  const canvas=(w,h=w)=>{
    const a=document.createElement('canvas')
    a.width=w;a.height=h
    return a.getContext('2d')
  }
  function material(ctx,lit){
    const map=new T.CanvasTexture(ctx.canvas)
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=4
    const M=lit?T.MeshLambertMaterial:T.MeshBasicMaterial
    return new M({map,side:T.DoubleSide,alphaTest:.4})
  }
  // Keep each paint stroke inside the western edge of the road sheet.
  // A broken verge avoids cutting a straight green line into the plaza.
  const west=z=>-7.6+.19*Math.sin(4*z)+.1*Math.cos(5*z)
  function path(ctx,points,color){
    if(ctx===c&&points.some(([x,z])=>x< -7.3&&x<west(z)))return
    ctx.beginPath()
    for(const [x,y] of points)ctx.lineTo(x,y)
    ctx.closePath()
    ctx.fillStyle=color
    ctx.fill()
  }
  const c=canvas(1024)
  c.scale(64,64)
  c.translate(8,0)
  function patch(x,z,r,d,color){
    if(x-r< -7.3&&x-r<west(z))return
    c.beginPath()
    c.ellipse(x,z,r,d,0,0,tau)
    c.fillStyle=color
    c.fill()
  }
  const trail=(x,z)=>Math.min(Math.abs(x-.18*Math.sin(1.3*z))/1.8,
    x<0?Math.abs(z-8)/2:99,x<0&&x>-5?Math.abs(z-4)/.98:99,
    x>0?Math.abs(z-5)/1.03:99)
  const grass=['#628134','#667a2d','#848c3a','#5b7430','#73843c','#698035']
  for(let pass=0;pass<2;pass++)for(let j=0;j<81;j++)for(let i=0;i<80;i++){
    const x=i/5-8,z=j/5,t=trail(x,z)
    if(x>riverX(z)-1.39||t>1.58&&x<-3.5||pass&&t>1.2+rnd()*.12)continue
    patch(x,z,.22+rnd()*.19,.22+rnd()*.18,pass?pick(['#887e54','#85724e','#81734d','#7f7743']):pick(grass))
  }
  for(let i=0;i<13800;i++){
    const x=rnd()*16-8,z=rnd()*16
    if(x>riverX(z)-1.17||trail(x,z)>1.49&&x<-3.3)continue
    const a=rnd()*tau,s=.02+rnd()*.142,u=Math.sin(a)*s,v=Math.cos(a)*s
    path(c,[[x-u,z-v],[x+v*.43,z-u*.43],[x+u,z+v],[x-v*.43,z+u*.43]],rnd()>.5?'#e6e88729':'#2736182b')
  }
  // The chipped outlines, shadow lips and mineral flecks follow the same stone.
  for(let j=0;j<36;j++){
    const z=.21+j*.445
    for(let x=-8+rnd()*.47;x<7;){
      const w=.41+rnd()*.44
      x+=w
      const m=x-w/2,l=z+rnd()*.07-.035,t=trail(m,l)
      if(t>1.39||t>.77&&rnd()<(t-.77)*1.68||m>riverX(l)-1.42)continue
      const k=t>.99?.67:.96
      const corners=[[-.49,-.19],[-.28,-.46],[.31,-.47],[.5,-.26],[.48,.25],[.23,.48],[-.33,.46],[-.49,.22]]
      const stones=corners.map(([u,v])=>[m+(u+.084*(rnd()-.5))*w*k,l+(v+.109*(rnd()-.5))*.446*k])
      const shift=(a,b,s)=>stones.map(([u,v])=>[m+(u-m)*s+a,l+(v-l)*s+b])
      path(c,shift(-.009,.036,1.05),'#534831')
      path(c,shift(0,.011,1.02),'#857562')
      path(c,stones,'#d5bfa1')
      path(c,shift(.002,.012,.914),pick(['#b6a791','#b2a493','#c8b89c','#a69885','#b1a299','#cabda7','#b6ad97']))
      for(let i=0;i<10;i++){
        const q=m+(rnd()-.5)*w*.68*k,b=l+(rnd()-.5)*.25*k
        path(c,[[q-.04,b],[q+.05,b-.03],[q+.074,b],[q+.016,b+.03]],rnd()>.58?'#fff4d82c':'#674a4015')
      }
    }
  }
  // The fountain apron and the flagstones have their own masonry.
  c.save()
  c.globalCompositeOperation='destination-out'
  c.fillStyle='#000'
  c.beginPath();c.arc(0,20,6.32,0,tau);c.fill()
  c.restore()
  const road=new T.Mesh(new T.PlaneGeometry(16,16).rotateX(-Math.PI/2),material(c,true))
  road.name='Alderwatch • moss and worn flagstones'
  road.position.set(0,.023,8)
  road.receiveShadow=true
  group.add(road)

  // Double-sided painted meadow clumps in three colorways on a shared atlas.
  const f=canvas(768,256)
  for(let panel=0;panel<3;panel++){
    const mid=128+panel*256
    for(let i=0;i<105;i++){
      const x=mid+(rnd()-.5)*153,y=254-rnd()*9,h=40+rnd()*94
      const u=x+(x-mid)*.37+(rnd()-.5)*40,w=5+rnd()*11
      const a=f.createLinearGradient(x,y,u,y-h)
      a.addColorStop(0,'#30401c')
      a.addColorStop(1,pick(['#b8c343','#759837','#8f9f2e','#608331','#96b747']))
      path(f,[[x-w,y],[x+(u-x)*.4-w,y-h*.65],[u,y-h],[x+w,y]],a)
    }
    const palette=[['#fff8c6','#f4bc37','#ffe075'],['#ff5c62','#f5829d','#e33650'],['#9988ed','#7767cc','#e2c7fc']][panel]
    for(let i=0;i<19;i++){
      const x=mid+(rnd()-.5)*177,y=39+rnd()*157,r=8+rnd()*10
      f.beginPath()
      f.moveTo(x,y)
      f.quadraticCurveTo(x+10,y+26,x+(mid-x)*.38,254)
      f.lineWidth=3
      f.strokeStyle='#537329'
      f.stroke()
      for(let j=0;j<6;j++){
        const a=j*tau/6
        f.beginPath()
        f.ellipse(x+r*.59*Math.sin(a),y+r*.59*Math.cos(a),r*.48,r*.68,-a,0,tau)
        f.fillStyle=palette[(i+(j%3===0?1:0))%3]
        f.fill()
      }
      f.fillStyle=panel?'#ffe88e':'#b86614'
      f.beginPath();f.arc(x,y,r*.38,0,tau);f.fill()
    }
  }
  const pos=[],uv=[]
  function flowers(x,y,z,s,panel){
    const outside=Math.hypot(x,20-z)<6.72||z>10.6&&Math.abs(x)>2.1||
      z>10.6&&z<13.6||z>5&&trail(x,z)<1.08
    for(let k=0;k<2;k++){
      const a=rnd()*.32+k*1.57+z*2.61
      if(outside)continue
      for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
        const d=(u-.5)*s*1.2
        pos.push(x+Math.cos(a)*d,y+v*s,z+Math.sin(a)*d)
        uv.push((panel+.009+u*.982)/3,.01+v*.98)
      }
    }
  }
  const beds=[[3.2,1.32,1.2],[5.86,2.27,1.02],[6.6,8.46,1.33],[6.1,11.9,1.52],
    [2.43,6.21,.51],[2.31,9.1,.6],[2.43,12.5,.68],[-4.81,1.51,1.43],[-3.95,5.74,.82],
    [-4.94,12.43,1.73],[-7.63,12.7,1.49],[-3.11,14.62,.88],[-2.45,2.7,.53],[-2.72,10.96,.72]]
  for(const [x,z,r] of beds)for(let i=0;i<15;i++){
    const a=i*2.4,u=x+Math.cos(a)*r*rnd(),v=z+Math.sin(a)*r*rnd()
    if(Math.abs(u-riverX(v))>1.13)flowers(u,.018,v,.31+rnd()*.53,(Math.floor(x*x)+Math.floor(i/6))%3)
  }
  for(const sign of [-1,1])for(let j=0;j<5;j++)for(let i=0;i<8;i++){
    flowers(sign*(4.98+.78*Math.cos(i*.15)),.01,j*.15+i*.065,.33+rnd()*.57,(i+j)%3)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  const meadow=new T.Mesh(g,material(f,false))
  meadow.name='Alderwatch • iris, anemone and oxeye daisy'
  group.add(meadow)
}
