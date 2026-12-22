// Wet slate, exposed gravel and iron fines. The pattern wraps without repeating the rail layout.
import * as T from 'three'
let bed
export function slateGrain(){
  if(bed)return bed
  let seed=90184
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const tile=document.createElement('canvas'),size=768
  tile.width=tile.height=size
  const c=tile.getContext('2d',{alpha:false})
  c.fillStyle='#cac5bf';c.fillRect(0,0,size,size)
  // Give each stone a chipped lip and an inset shadow along its lower edge.
  function pebble(x,z,r,stretch,turn,fill,shade,edge){
    const n=6+(random()*4|0),points=[]
    for(let k=0;k<n;k++){
      const a=(k+random()*.44)*Math.PI*2/n,s=r*(.71+.32*random())
      points.push([s*Math.cos(a),stretch*s*Math.sin(a)])
    }
    for(let dx=-size;dx<=size;dx+=size)for(let dz=-size;dz<=size;dz+=size){
      if(x+dx< -r-4||z+dz< -r-4||x+dx>size+r+4||z+dz>size+r+4)continue
      c.save();c.translate(x+dx,z+dz);c.rotate(turn)
      function path(y,end=n){
        c.beginPath()
        for(let i=0;i<end;i++){
          const [a,b]=points[i]
          if(i===0)c.moveTo(a,b+y);else c.lineTo(a,b+y)
        }
      }
      path(Math.min(3,r*.24));c.closePath();c.fillStyle=shade;c.fill()
      path(0);c.closePath();c.fillStyle=fill;c.fill()
      path(0,Math.ceil(n*.48));c.lineWidth=Math.min(1.7,r*.21)
      c.strokeStyle=edge;c.stroke();c.restore()
    }
  }
  for(let k=0;k<175;k++){
    const x=random()*size,z=random()*size,r=7+random()**2*40
    pebble(x,z,r,.32+random()*.41,-.51+random()*.75,
        ['#b0aead80','#b8b6b390','#d3d4cfaf','#dfdad09b'][k%4],'#48475155','#f5e9cf9a')
  }
  for(let k=0;k<107;k++){
    const x=random()*size,z=random()*size
    for(let j=0;j<14;j++){
      const a=random()*6.28,d=random()**.53*42,r=1+random()**3*8.7
      pebble(x+Math.cos(a)*d,z+Math.sin(a)*d*.6,r,.37+random()*.49,random()*2.6,
        ['#94918b','#c5c3bf','#dfd7cc','#b0acaa','#e4e0d7'][j%5],'#46434ab8','#fffcf2d6')
    }
  }
  // Fine grit keeps the flatter walking line readable between larger outcrops.
  for(let k=0;k<36000;k++){
    const x=random()*size,z=random()*size,r=.64+random()**4*2.8
    c.fillStyle=k%2?'#fff3d765':'#352e3657';c.fillRect(x,z,r,r*.66)
  }
  bed=new T.CanvasTexture(tile)
  bed.wrapS=bed.wrapT=T.RepeatWrapping;bed.anisotropy=4
  return bed
}

// Everything here is clipped by the existing Wheelshaft survey mesh.
export function washFloor({ctx,x,z,w,h,roll,pool,stroke,groups}){
  ctx.save()
  ctx.lineCap='round';ctx.lineJoin='round'
  ctx.fillStyle='#666568';ctx.fillRect(x,z,w,h)
  for(let i=0;i<3300;i++){
    const u=x+w*roll(),v=z+h*roll()
    pool(u,v,1.5+roll()**1.6*10.5,['#3d454e','#6a7273','#5c564c','#494d56','#85654e','#978a78'][i%6],.25+.52*roll())
  }
  // Bedrock fractures run across the dip, with smaller branching hairlines.
  for(let i=0;i<1650;i++){
    let u=x+w*roll(),v=z+h*roll(),a=roll()*1.08-.93+(i%4===0?1.56:0)
    const p=[[u,v]],n=3+Math.floor(roll()**1.7*12)
    for(let j=0;j<n;j++){
      const t=a+(roll()-.5)*1.31,d=.15+roll()*.63
      u+=Math.cos(t)*d;v+=Math.sin(t)*d;p.push([u,v])
    }
    stroke(p,'#302c2a',.24,.13)
    stroke(p,'#252627',.12,.62)
    stroke(p.slice(1,-1).map(([u,v])=>[u,v-.17]),'#b3aa96',.11,.44)
    if(i%3===0)stroke([p[2],[p[2][0]+.37,p[2][1]+.4],[p[2][0]+.57,p[2][1]+1.18]],'#2a292c',.1,.65)
  }
  const wear=path=>{
    for(const [w,tint,a] of [[6.66,'#805d42',.21],[4.2,'#ab8058',.35],[2.75,'#be9568',.36],[1.6,'#d5ab78',.24]])stroke(path,tint,w,a)
    for(let i=1;i<path.length;i++){
      const [u,v]=path[i-1],[a,b]=path[i],len=Math.hypot(a-u,b-v)
      for(let j=0;j<len*5;j++){
        const t=roll(),across=roll()*5.4-2.7
        const px=u+(a-u)*t+across*(b-v)/len,pz=v+(b-v)*t-across*(a-u)/len
        pool(px,pz,.26+roll()*.77,j%3?'#514031':'#d7b780',.24+roll()*.23)
      }
    }
  }
  wear([[1229,-157],[1238,-151],[1246,-151],[1253,-155],[1258,-158],[1269,-160],[1280,-156],[1293,-154],[1307,-158],[1320,-159]])
  wear([[1233,-171],[1242,-168],[1251,-169],[1257,-164],[1258,-157],[1257,-147],[1252,-139],[1250,-131]])
  wear([[1339,-240],[1351,-251],[1360,-257],[1368,-257],[1381,-261],[1397,-251],[1403,-245],[1414,-239]])
  for(const [j,group] of groups.entries()){
    if(group.rail||group.wanderer||group.kind==='Vein guard')continue
    const [u,v]=group.pts[0],a=j*1.879,cs=Math.cos(a),sn=Math.sin(a)
    const at=(d,e)=>[u+cs*d-sn*e,v+sn*d+cs*e]
    const r=group.kind==='Silver'?3.7:2.85
    pool(u,v,r+4.8,'#8c623d',.77);pool(u,v,r+2,'#342c2b',.98)
    for(const side of [-1,1]){
      const track=[at(side*r,0),at(side*(r+4.7),0),at(side*(r+8.24),.32*side)]
      stroke(track,'#725643',4.64,.64);stroke(track,'#393639',2.75,.89)
      stroke(track,'#625348',2.19,.87)
      for(const e of [-.65,.65])stroke([at(side*r,e),at(side*(r+8.17),e+.3*side)],'#1d1d24',.32,.9)
      for(let k=0;k<135;k++){
        const t=roll()*8.3,e=(roll()<.5?-1:1)*(.84+roll()**2*.98)
        const [p,q]=at(side*(r+t),e+side*t*.038)
        ctx.globalAlpha=.73;ctx.fillStyle=k%2?'#96806b':'#262629'
        ctx.fillRect(p,q,.095+roll()*.25,.11+roll()*.13)
      }
    }
  }
  // Two arcs of compacted cart wear sweep into the siding. Keep their ends uneven.
  const cx=1257.5,cz=-157.5,a=21*1.879,cs=Math.cos(a),sn=Math.sin(a)
  const here=(u,v)=>[cx+cs*u-sn*v,cz+sn*u+cs*v]
  for(const dir of [-1,1]){
    for(const side of [-.48,.48]){
      const marks=[]
      for(let j=0;j<38;j++){
        const t=j/37,r=5.9+side+.036*Math.sin(j)
        marks.push(here(dir*(9.6-r*Math.sin(1.24*t)),11.4-r*(1-Math.cos(1.24*t))))
      }
      stroke(marks,'#291e1a',.36,.49);stroke(marks,'#684631',.17,.81)
      stroke(marks.map(([x,z])=>[x+.115,z-.14]),'#d5a876',.14,.54)
    }
  }
  for(const [u,v,r,color] of [[5.9,6.81,2.77,'#362c23'],[-1.9,7.6,3.3,'#293d44'],[13,9.3,3.1,'#3a2c25'],[8.2,2.5,1.8,'#63452e']]){
    pool(...here(u,v),r,color,.89)
  }
  stroke([here(-1.9,10.1),here(-3,11.3),here(-4,13.1),here(-5.1,14.4)],'#334440',1.47,.49)
  ctx.restore()
}

