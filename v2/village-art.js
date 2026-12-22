import * as T from 'three'

// Small, locally painted material atlas. All of the architecture, trellises and
// lights share one mesh, including the alpha-cut tails of the flowering vines.
function villageAtlas(rnd){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1024
  const c=canvas.getContext('2d')
  const choose=a=>a[Math.floor(rnd()*a.length)]
  function patch(i,color,paint){
    c.save()
    c.translate((i%4)*256,Math.floor(i/4)*256)
    c.beginPath();c.rect(0,0,256,256);c.clip()
    if(color){c.fillStyle=color;c.fillRect(0,0,256,256)}
    paint()
    c.restore()
  }
  function line(x,y,u,v,w,tint){
    c.strokeStyle=tint;c.lineWidth=w
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
  }
  function dab(x,y,w,h,a,color){
    c.beginPath();c.ellipse(x,y,w,h,a,0,Math.PI*2)
    c.fillStyle=color;c.fill()
  }
  function grain(n){
    for(let i=0;i<n;i++)dab(rnd()*256,rnd()*256,1+rnd()*10,1+rnd()*5,rnd()*1.9,
      rnd()<.46?'#ffefb813':'#48252e10')
  }
  patch(0,'#ccaa79',()=>grain(1100))
  patch(1,'#524137',()=>{
    for(let j=0;j<7;j++)for(let i=-1;i<5;i++){
      const x=i*57+(j%2)*27,y=j*37
      c.fillStyle=choose(['#8b7562','#ac967f','#8f796c','#a7927e','#a78c72','#998377'])
      c.beginPath();c.roundRect(x+1,y+1,55,34,3+rnd()*5);c.fill()
      line(x+6,y+3,x+50,y+3,2,'#f3d2a16e')
      line(x+5,y+32,x+51,y+32,4,'#3a26272e')
    }
    grain(1450)
  })
  patch(2,'#704227',()=>{
    for(let i=0;i<305;i++){
      const y=rnd()*256
      line(0,y,256,y+9*(rnd()-.5),.8+rnd()*4,rnd()<.61?'#310e0b30':'#e08b4335')
    }
    for(let i=0;i<8;i++)dab(rnd()*256,rnd()*256,8+rnd()*14,3,.01,'#3c210f73')
  })
  patch(3,'#754926',()=>{
    for(let j=3;j>=0;j--){
      for(let i=0;i<660;i++){
        const x=rnd()*256,y=j*64-10
        line(x,y,x+8*(rnd()-.5),y+57+rnd()*25,1+rnd()*4,
          choose(['#b47a35','#d69440','#e1ad4f','#c39549','#e7b358','#f0c277']))
      }
      line(0,j*64+3,256,j*64+3,11,'#602d0955')
      line(0,j*64+10,256,j*64+10,6,'#72461d2b')
    }
  })
  patch(4,'#472a23',()=>{
    const g=c.createRadialGradient(127,153,12,127,153,155)
    g.addColorStop(0,'#fff4b2');g.addColorStop(.62,'#edb14d');g.addColorStop(1,'#b66931')
    c.fillStyle=g;c.fillRect(13,12,230,231)
    for(let i=-5;i<8;i++)for(const sign of [-1,1])line(0,i*64,256,i*64+sign*256,5,'#442f28ba')
    for(const i of [15,127,241]){line(i,0,i,256,10,'#583526');line(0,i,256,i,9,'#583526')}
  })
  patch(5,null,()=>{
    for(let j=0;j<15;j++){
      const x=9+j*17,h=33+rnd()*205
      for(let k=0;k<h;k+=6){
        const u=x+9*Math.sin(k*.062+j)
        dab(u,k,11+rnd()*7,6+rnd()*3,k*.72,choose(['#27491e','#415e21','#607b2e','#75832a','#495f20']))
        dab(u-4,k-3,8,3,k*.72,'#bdd45f73')
      }
      if(j%2)for(let i=0;i<24;i++){
        const u=x+(rnd()-.5)*26*(1-i/28)
        dab(u,h-17+i*1.08,4+rnd()*3,5,rnd(),choose(['#b185cc','#9254a9','#d2b1e7','#d789d0']))
      }
    }
  })
  patch(6,'#332b30',()=>grain(650))
  patch(7,'#f2b84b',()=>grain(450))
  patch(8,'#375644',()=>grain(550))
  patch(9,'#694336',()=>{
    for(let j=0;j<10;j++)for(let i=-1;i<7;i++){
      const x=i*41+20*(j%2),y=j*26
      c.fillStyle=choose(['#8b4030','#a14128','#b15333','#92442d','#a35030'])
      c.fillRect(x,y,39,24)
      line(x,y+21,x+38,y+21,3,'#f2925366')
    }
    grain(740)
  })
  patch(10,'#ffda72',()=>{c.fillStyle='#fff1ab';c.fillRect(16,18,224,220)})
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
  return texture
}

export function buildVillage(group){
  let seed=93468
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const pos=[],uv=[],idx=[]
  function quad(mat,a,b,c,d){
    const n=pos.length/3
    const u=mat%4*.25+.0025,v=1-Math.floor(mat/4)*.25-.0025
    pos.push(...a,...b,...c,...d)
    uv.push(u,v-.245,u+.245,v-.245,u+.245,v,u,v)
    idx.push(n,n+1,n+2,n,n+2,n+3)
  }
  const V=T.Vector3
  function rail(a,b,r,mat=2,d=r){
    const axis=new V(...b).sub(new V(...a)).normalize()
    const u=new V(0,1,0)
    if(Math.abs(axis.y)>.97)u.set(0,0,1)
    u.cross(axis).normalize()
    const v=axis.clone().cross(u)
    const corner=(p,i)=>new V(...p).addScaledVector(u,(i&2)?r:-r).addScaledVector(v,(i===0||i===3)?-d:d).toArray()
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      quad(mat,corner(a,i),corner(b,i),corner(b,j),corner(a,j))
    }
    quad(mat,corner(a,0),corner(a,1),corner(a,2),corner(a,3))
    quad(mat,corner(b,3),corner(b,2),corner(b,1),corner(b,0))
  }
  const both=[-1,1]
  function cottage(x,z,half,h,side,tile,existing=false){
    const depth=existing?5.1:4.6,peak=h+(existing?3.59:2.91)
    const at=(u,y,b=0)=>[x+b*side,y,z+u]
    const facade=(mat,l,r,b,t,off=0)=>quad(mat,at(l,b,off),at(r,b,off),at(r,t,off),at(l,t,off))
    const cross=(u,y,v,t,r=.079,b=-.08,m=2)=>rail(at(u,y,b),at(v,t,b),r,m)
    if(!existing)for(const k of both){
      const u=k*half
      quad(1,at(u,0),at(u,0,depth),at(u,2.47,depth),at(u,2.47))
      quad(0,at(u,2.47),at(u,2.47,depth),at(u,h,depth),at(u,h))
      for(let i=0;i<=3;i++)rail(at(u,.16,i*depth/3),at(u,h,i*depth/3),.089)
      for(const y of [2.43,h-.1])rail(at(u,y),at(u,y,depth),.12)
      for(let i=0;i<3;i++){
        const b=(i+.5)*depth/3
        quad(4,at(u+k*.025,2.97,b-.43),at(u+k*.025,2.97,b+.43),
          at(u+k*.025,4.09,b+.43),at(u+k*.025,4.09,b-.43))
      }
    }
    if(!existing){
      facade(1,-half,half,.01,2.58)
      facade(0,-half,half,2.55,h)
      // Two sloping courses close both gables without a collapsed quad.
      for(const b of [0,depth]){
        const top=peak-.12
        quad(0,at(-half,h,b),at(half,h,b),at(.12,top,b),at(-.12,top,b))
        if(b===0)continue
        facade(1,-half,half,0,2.47,b)
        facade(0,-half,half,2.47,h,b)
        for(const level of [2.47,h])cross(-half,level,half,level,.105,b)
        cross(0,0,0,top,.108,b)
        for(const k of both){
          cross(k*half,h,0,peak,.11,b)
          cross(k*half,2.47,k*.08,h,.08,b)
          const center=k*half*.5
          facade(4,center-.42,center+.42,1.03,2.03,b+.025)
          cross(center-.51,.99,center+.51,.99,.068,b+.04)
        }
      }
      facade(2,-.68,.68,0,2.1,-.045)
      for(const k of both){
        facade(4,k*1.34-.42,k*1.34+.42,.92,2.04,-.042)
        facade(4,k*.57-.4,k*.57+.4,2.99,4.11,-.045)
        cross(k*half,0,k*half,h)
        cross(k*1.14,2.54,k*1.14,h)
        cross(k*half,2.6,k*1.14,h-.1)
        cross(k*half,h,0,peak,.13)
        cross(k*1.37,h,0,peak-.7)
      }
      cross(-half,2.48,half,2.48,.14)
      cross(-half,h,half,h,.14)
      cross(0,2.53,0,peak)
    }else{
      facade(1,-half,half,.034,.87,-.129)
      for(const k of both){
        const u=1.9*k
        facade(4,u-.424,u+.424,1.247,2.387,-.213)
        facade(4,.47*k-.25,.47*k+.25,3.58+(h-3.55)*.185,3.58+(h-3.55)*.805,-.224)
        cross(k*half,0,k*half,h,.113,-.124)
        cross(k*half,2.77,k*1.82,3.5,.08,-.167)
        cross(k*1.1,2.77,k*1.78,3.5,.08,-.167)
        for(let j=0;j<8;j++){
          const a=j*Math.PI/16,b=(j+1)*Math.PI/16
          cross(k*.96*Math.cos(a),2.18+.75*Math.sin(a),k*.96*Math.cos(b),2.18+.75*Math.sin(b),.1,-.277,1)
        }
      }
    }
    for(const k of both){
      const edge=half+.64
      const roof=(b,t)=>at(k*edge*t,peak+.21-(peak-h+.45)*t+.16*Math.sin(t*Math.PI),b)
      // Overlapping courses follow the curved rafters. Drop a dark lip at each edge.
      for(let j=0;j<4;j++){
        const t=(j+1)/4
        const lip=b=>{const p=roof(b,t);p[1]+=.064;return p}
        quad(tile,lip(-.86),lip(depth+.84),roof(depth+.84,j/4),roof(-.86,j/4))
        quad(6,roof(-.86,t),roof(depth+.84,t),lip(depth+.84),lip(-.86))
        quad(2,roof(-.86,j/4),lip(-.86),at(k*edge*t,h-.24+(peak-h+.45)*(1-t)-.12,-.86),
          at(k*edge*j/4,h-.24+(peak-h+.45)*(1-j/4)-.12,-.86))
      }
      const sill=existing?1.21:.89,mid=k*(existing?1.9:1.34),out=existing?-.31:-.14
      cross(mid-.53,sill,mid+.53,sill,.062,out)
      for(const end of both)cross(mid+end*.42,sill,mid+end*.42,sill+1.19,.044,out)
      // The cottages share the inn's leaded lights and bracketed window boxes.
      cross(mid-.48,sill+1.19,mid+.48,sill+1.19,.048,out)
      for(const end of both){
        cross(mid+end*.395,sill+.09,mid-end*.395,sill+1.12,.019,out,6)
        cross(mid+end*.36,sill-.33,mid+end*.36,sill-.07,.047,out-.06)
        rail(at(mid+end*.36,sill-.31,out),at(mid+end*.36,sill-.08,out-.29),.04)
      }
      cross(mid-.49,sill-.084,mid+.49,sill-.084,.087,out-.21)
      facade(5,mid-.48,mid+.48,sill-.32,sill+.14,out-.313)
      if(existing){
        cross(k*.93,.04,k*.93,2.21,.095,-.264,1)
        cross(k*half,h,0,peak,.103,-.218)
        cross(k*1.38,h,0,peak-.65,.078,-.215)
      }
      rail(roof(-.87,1),roof(depth+.85,1),.126,2)
      rail(roof(-.86,1),roof(-.86,0),.128,2)
      for(let i=0;i<=10;i++){
        const b=-.75+i*(depth+1.5)/10
        rail(roof(b,1),at(k*(edge-.38),h-.81,b),.074)
      }
      facade(5,k*(half-.49)-.87,k*(half-.49)+.87,h-2.1-rnd()*.65,h-.06,-.34)
    }
    rail(at(0,peak+.25,-.94),at(0,peak+.25,depth+.94),.17,2)
    if(!existing){
      rail(at(1.23,h,depth*.68),at(1.23,peak+.27,depth*.68),.42,1)
      rail(at(1.23,peak+.21,depth*.68),at(1.23,peak+.49,depth*.68),.52,6)
    }
  }
  // Fit the same leaded windows and timber braces on the western pair.
  // Keep the original shingle roofs and the surveyed doorway dimensions.
  for(const [z,h] of [[4.4,5.29],[11.4,5.93]])for(const k of both){
    const x=-78.4+2.55,u=z+k*1.9
    quad(4,[x+.211,1.247,u-.424],[x+.211,1.247,u+.424],
      [x+.211,2.387,u+.424],[x+.211,2.387,u-.424])
    for(const s of both){
      rail([x+.24,1.27,u-.4*s],[x+.24,2.36,u+.4*s],.019,6)
      if(s===1)rail([x+.17,2.78,z+k*1.12],[x+.17,h-.08,z+k*2.68],.072)
    }
    rail([x+.2,2.432,u-.52],[x+.2,2.432,u+.52],.052)
  }
  cottage(141.4-2.55,4.4,2.75,4.57,1,3,true)
  cottage(141.4-2.55,11.4,2.75,6.49,1,9,true)
  // A visible second row of roofs and chimney stacks behind the river cottages.
  for(const [z,h] of [[3.29,7.68],[10.31,8.25]])cottage(147.22,z,2.63,h,1,3)
  // Low diamond lattice, carried by the existing garden fence and bridge posts.
  function fence(x,z,u,v,n,h){
    const a=(i,y)=>[x+(u-x)*i/n,y,z+(v-z)*i/n]
    for(let i=0;i<n;i++){
      rail(a(i,.1),a(i+1,h),.032,8)
      rail(a(i,h),a(i+1,.1),.032,8)
    }
    rail(a(0,h),a(n,h),.065,8)
  }


  for(const z of [3.9,6.1])fence(5.75,z,9.45,z,7,.75)
  function lamp(x,z,dir){
    const top=3.36,u=x+dir*.84
    rail([x,.01,z],[x,top+.09,z],.097)
    rail([x-dir*.21,top,z],[u+dir*.19,top,z],.086)
    rail([x,top-.78,z],[u,top,z],.052)
    rail([u,top,z],[u,top-.44,z],.021,6)
    const y=top-.77
    rail([u,y-.2,z],[u,y+.2,z],.147,10)
    for(const k of both){
      for(const l of both)rail([u+k*.16,y-.21,z+l*.16],[u+k*.16,y+.21,z+l*.16],.02,6)
      rail([u,y+k*.21-.044,z],[u,y+k*.21+.044,z],.21,6)
      rail([u,y+k*.27-.023,z],[u,y+k*.27+.023,z],.125,7)
    }
    for(const y of [.15,.49,2.56,3.27])rail([x,y-.062,z],[x,y+.062,z],.127,6)
  }


  lamp(5.75,3.9,-1)
  lamp(9.45,6.1,1)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(idx);geo.computeVertexNormals()
  const mat=new T.MeshLambertMaterial({map:villageAtlas(rnd),side:T.DoubleSide,alphaTest:.41})
  const mesh=new T.Mesh(geo,mat)
  mesh.name='Alderwatch cottages, wisteria and garden lanterns'
  mesh.receiveShadow=mesh.castShadow=true
  group.add(mesh)
}
