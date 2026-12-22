import * as T from 'three'
import {worksFootprints} from './wheelshaft-layout.js'

// All rail centres are shared by the ballast paint and the actual ties.
export const lines=[
  [[0,-1],[0,24],[0,33],[-2,43],[-10,50],[-15,57]],
  [[0,5],[-1,7],[-5,11],[-5,21],[-1,25],[0,28]],
  [[0,24],[-4,29],[-10,33],[-17,35],[-20,35]],
  [[0,24],[4,27],[10,32],[19,34],[26,33]],
  [[-5,10],[-8,8],[-13,7],[-17,9],[-18,12]]
]
export function worksGround(parent,random){
  const sheet=document.createElement('canvas')
  sheet.width=sheet.height=1536
  const ctx=sheet.getContext('2d')
  ctx.scale(20,20);ctx.translate(38.4,6)
  const fill=(c,x,z,r,h,angle=0)=>{
    ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,z,r,h,angle,0,Math.PI*2);ctx.fill()
  }
  function pool(x,z,r,h,c){
    ctx.save();ctx.translate(x,z);ctx.scale(r,h)
    const g=ctx.createRadialGradient(0,0,.12,0,0,1)
    g.addColorStop(0,c);g.addColorStop(1,'transparent')
    fill(g,0,0,1,1);ctx.restore()
  }
  function trace(points,color,w,offset=0){
    ctx.beginPath();ctx.lineCap='round';ctx.lineJoin='round'
    points.forEach(([x,z],i)=>ctx[i?'lineTo':'moveTo'](x+offset,z))
    ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke()
  }
  for(const [x,z,r,h] of [[0,18,22,27],[-12,32,25,18],[14,33,19,20],[0,42,14,20]]){
    pool(x,z,r,h,'#75503788')
  }
  for(const path of lines){
    trace(path,'#48362955',5);trace(path,'#916e4b77',3.7)
    trace(path,'#342b29bb',2);trace(path,'#55493a',1.74)
    for(const i of [-1,1])trace(path,'#171e21',.2,i*.57)
  }
  for(const path of [[[2,3],[2.5,21],[1,27],[0,34],[0,47]],[[-2,6],[-2,17],[-3,24],[-12,30],[-19,39]],[[1,30],[10,34],[15,43],[23,46]]]){
    trace(path,'#bc996d27',3.1);trace(path,'#d3aa6a2c',2.25)
    for(let j=1;j<path.length;j++){
      const [x,z]=path[j-1],[a,b]=path[j],n=Math.ceil(Math.hypot(a-x,b-z)*1.8)
      for(let i=0;i<n;i++)fill('#39271e48',x+(a-x)*i/n+(i%2?.18:-.18),z+(b-z)*i/n,.082,.16,-Math.atan2(a-x,b-z))
    }
  }
  for(let i=0;i<11500;i++){
    const x=(random()-.5)*60,z=random()*54,r=random()**3*.125+.018
    fill(i%3?'#1728354a':'#efd29438',x,z,r,.59*r,random()*3.14)
  }
  for(const [l,n,r,s] of worksFootprints){
    const x=(l+r)/2,z=(n+s)/2,w=(r-l+1)/2,h=(s-n+1)/2
    pool(x,z,w+2.5,h+2.2,'#101419ee')
    ctx.fillStyle='#101824ae';ctx.fillRect(l-.48,n-.48,r-l+.96,s-n+.96)
    for(let k=0;k<55;k++){
      const a=random()*Math.PI*2
      fill('#0f172474',x+(w+random()*.8)*Math.cos(a),z+(h+random()*.8)*Math.sin(a),random()*.16,random()*.08,a)
    }
  }
  for(const [x,z] of [[3.2,9],[-2.8,16],[5.1,24],[7.4,30],[-10.7,33],[-17.6,15],[13,36]]){
    pool(x,z,2.8,2,'#3a302bdd')
    for(let i=0;i<18;i++){
      const a=x+random()*1.9-.95,b=z+random()-.5
      fill('#223942be',a,b,.43,.27,random()*2)
      if(i%4===0)fill('#7da19fa2',a,b,.31,.029)
    }
  }
  for(const [x,z] of [[-2,1],[2,1],[-5,12],[-5,20],[4,13],[4,19],[3,30],[-3,30],[-11,28],[-14,38],[8,4],[11,28]]){
    pool(x,z,4.5,4,'#ffc06a8a');pool(x,z,1.6,1.8,'#ffca7a90')
  }
  pool(0,1,5.4,8,'#b7e5ff90')
  // The pale grit trail skirts the training camp and ends at the bream-side mithril.
  const quiet=[[0,33],[4,37],[9,41],[12,45],[14,48]]
  const guarded=[[0,26],[-6,29],[-12,30],[-18,31],[-22,33],[-26,37]]
  for(const [trail,c] of [[quiet,'#647f8056'],[guarded,'#a36d4690']]){
    trace(trail,'#22364149',3.45);trace(trail,c,2.26)
    trace(trail,'#ba97705b',1.03,-.6);trace(trail,'#c6af7d46',.7,.62)
  }
  for(const [x,z] of [[-22,31],[-27,39],[16,49],[21,48]]){
    pool(x,z,6.4,4.35,'#274060d9')
    pool(x,z,4.1,2.7,'#6dc6ee6b')
    for(let j=0;j<150;j++){
      const a=random()*6.28,r=random()*4.3
      fill(j%4?'#2b343a99':'#8cafd594',x+Math.cos(a)*r,z+Math.sin(a)*r,.035+random()*.117,random()*.084,a)
    }
  }
  for(const [x,z] of [[-27,25],[-22,25],[-19,25],[16,46],[21,46],[-28,30],[-19,32],[-24,40]]){
    pool(x,z,5,4.6,'#f19e49bb');pool(x,z,2.54,2.6,'#ffc777aa')
  }
  for(const s of [-1,1])pool(2.17*s,1.43,2.6,4.2,'#9ac5e266')

  // Crushed slate and boot-worn grit at the two approaches. Keep the running lanes clear.
  let gritSeed=73
  const grit=()=>((gritSeed=Math.imul(gritSeed,1664525)+1013904223>>>0)/4294967296)
  for(const [x,z,wet] of [[-21,40,false],[16,51,true]]){
    pool(x,z,13,9,wet?'#2a4d57dd':'#70452ee0')
    for(let i=0;i<185;i++){
      const a=grit()*6.28,d=grit()**.58
      const u=x+Math.cos(a)*d*11,v=z+Math.sin(a)*d*7
      pool(u,v,grit()*2+.5,grit()+.42,wet?(i%3?'#53737045':'#161d2983'):(i%3?'#aa74484e':'#24191580'))
      for(let j=0;j<9;j++)fill(j%3?'#161e2966':'#e9c69d69',u+grit()-.5,v+grit()-.5,.03+grit()*.084,grit()*.08,a)
    }
  }
  for(const [x,z] of [[-29.3,43.9],[-30.5,37.7],[-24.1,40.4],[15,47.8],[22.2,48.3],[19.5,52.3],[31.5,33.5]]){
    pool(x,z,3.4,2.6,x>28?'#64584e98':'#4299c8aa')
    pool(x,z,1.81,1.42,'#080f17fa')
    for(let i=0;i<65;i++){
      const a=grit()*6.28,r=.87+grit()**2*1.36
      fill(i%2?'#101d2cb9':'#759aa27a',x+Math.cos(a)*r,z+Math.sin(a)*r,.14*grit(),.085*grit(),a)
    }
  }
  // The shallow outwash flows under the planked crossing and into a grated sump.
  const rill=[[19.43,47.5],[19.15,48.5],[17.5,49.25],[16,49.66],[15.35,50.53],[13.35,51.18],[11.6,51.14],[9.72,50.61],[8.78,49.19]]
  for(const [width,color] of [[3.07,'#293b397c'],[2.31,'#65766a9e'],[1.77,'#192f39'],[1.44,'#276477'],[1,'#367e89']])trace(rill,color,width)
  for(const [x,z] of rill){
    pool(x,z,1.72,1.37,'#518a9d7a')
    for(let j=0;j<7;j++)fill(j%2?'#91cecfa4':'#2357688f',x+grit()-.5,z+grit()-.5,grit()*.34,.041,-.32)
  }
  for(const [x,z] of [[-15.16,39.83],[-23.45,34.91],[16,46.7],[21,46.7]]){
    pool(x,z,5.12,4.16,'#ef9b49bf');pool(x,z,2.46,1.87,'#ffe59791')
  }
  for(const [x,z] of [[-18,40],[-20.5,42],[-24.2,36.7],[11,53.15],[17,53.63],[21.6,50.5]]){
    pool(x,z,2.9,1.62,'#172120c7')
    for(let j=0;j<12;j++)fill(j%4?'#253f4ae4':'#3b5e67ed',x+grit()*1.56-.78,z+grit()-.5,grit()*1.04+.23,.23+grit()*.36,grit())
    for(let j=0;j<9;j++)fill(j%3?'#79a1b49b':'#d8b981a3',x+grit()*1.56-.78,z+grit()-.5,grit()*.39,.041,-.28)
  }

  // Foot shadows at the turntable, pump and wash. Faint streaks pick out the roof cuts.
  for(const [x,z,w,h] of [[18.5,43.7,6,5.4],[19,46,5,2.5],[-23.45,35,2.9,2.46],[-15.2,39,2.3,1.32],[14.6,21.3,2.4,1.43],[9.6,28,2.92,1.64]]){
    pool(x,z,w,h,'#0c1721c9')
  }
  for(const s of [-1,1]){
    pool(s*2.32,2.41,1.75,4.36,'#a1d8ff68')
    pool(s*2.52,1.1,.84,.76,'#101321ce')
  }
  for(const [x,z] of [[-8,16],[-5,15],[6,3],[6,35],[9.5,14],[-9,26.6],[-3.5,29.5],[3.5,29.5]]){
    pool(x,z,1.89,1.39,'#080f1698')
  }
  const texture=new T.CanvasTexture(sheet)
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
  const mat=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false})
  const road=new T.Mesh(new T.PlaneGeometry(76.8,76.8),mat)
  road.rotation.x=-Math.PI/2;road.position.set(0,.013,32.4);road.renderOrder=-3;parent.add(road)
}

