import * as T from 'three'

// These marks reuse the radius, slope, transparency and draw order of the
// existing rings. Keep the middle open so a warning underfoot remains visible.
function paint(size,draw){
  const image=document.createElement('canvas')
  image.width=image.height=size
  const c=image.getContext('2d')
  c.translate(size/2,size/2)
  draw(c)
  const map=new T.CanvasTexture(image)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}

export function fieldMark(radius,kind,opacity){
  const enemy=kind==='enemy',walk=kind==='walk'
  const map=paint(256,c=>{
    const ink=enemy?'#3b0914':'#39210f'
    const rim=enemy?'#ff593e':walk?'#fff7ba':'#ffc958'
    const glint=enemy?'#ffc099':'#fff5bf'
    function arc(r,width,color,start=0,end=Math.PI*2){
      c.beginPath();c.arc(0,0,r,start,end)
      c.strokeStyle=color;c.lineWidth=width;c.stroke()
    }
    arc(111,21,enemy?'#fa301f47':'#ffc84236')
    arc(115,12,ink);arc(115,8,rim)
    arc(116,2.5,glint)
    const n=walk?4:8,step=2*Math.PI/n
    for(let i=0;i<n;i++){
      c.rotate(step)
      if(!walk)arc(99,3,glint,.12,step-.12)
      const tip=enemy?64:walk?55:i%2?94:79
      c.beginPath();c.moveTo(125,0);c.lineTo(109,enemy?14:10)
      c.lineTo(tip,0);c.lineTo(109,enemy?-14:-10);c.closePath()
      c.lineWidth=5;c.lineJoin='round';c.strokeStyle=ink;c.stroke()
      c.fillStyle=enemy||walk?rim:glint;c.fill()
      c.beginPath();c.moveTo(122,0);c.lineTo(109,7);c.lineTo(tip+3,0)
      c.fillStyle=enemy?'#ffb09a':'#e69426';c.fill()
    }
  })
  const mesh=new T.Mesh(new T.RingGeometry(radius*(walk?.38:.45),radius,64),
    new T.MeshBasicMaterial({map,opacity,transparent:true,depthWrite:false,toneMapped:false}))
  mesh.rotation.x=-Math.PI/2
  mesh.visible=false
  return mesh
}

// One instanced pass for all actors. Put a soft contact directly under the feet
// on shadowed settings. Keep the longer cast silhouette on low quality.
export function contactShadows(){
  const map=paint(64,c=>{
    const g=c.createRadialGradient(0,0,1,0,0,32)
    for(const [p,a] of [[0,1],[.26,.88],[.58,.43],[.83,.1],[1,0]])g.addColorStop(p,'rgba(255,255,255,'+a+')')
    c.fillStyle=g;c.fillRect(-32,-32,64,64)
  })
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(1.28,1.28).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0x170f21,map,opacity:.52,transparent:true,depthWrite:false}),128)
  mesh.count=0;mesh.frustumCulled=false;mesh.renderOrder=-2
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return mesh
}
