import * as T from 'three'
import data from './pilot-data.json' with {type:'json'}
import {pilotGround} from './pilot-ground.js'

// The base structures, the floor and the collision volumes belong to the
// pilot. Separate portals let the camera hide only an obstructing face.
export function addPilotTrim(scene){
  const [grotto,ruin]=data.districts[5].survey.construction.structures
  const material=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide})
  const {sin,cos,PI}=Math,tau=2*PI
  const V=(x,y,z)=>new T.Vector3(x,y,z)
  const offset=(p,x,y,z)=>V(p.x+x,p.y+y,p.z+z)
  const tint=new T.Color(),positions=[],colors=[]
  let seed=0x061715
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const pick=palette=>palette[Math.floor(rand()*palette.length)]
  const ivory=[0xd0b994,0xbdac98,0xbaa68c,0xcdbb9e,0xbda584]
  const rock=[0x786565,0x8e7366,0x9f8271,0x715e59,0x937a6d]
  const greens=[0x42632d,0x708032,0x829a33,0x9cb63c]
  function face(a,b,c,color){
    tint.setHex(color)
    for(const p of [a,b,c]){
      positions.push(p.x,p.y,p.z)
      colors.push(tint.r,tint.g,tint.b)
    }
  }
  function quad(a,b,c,d,color){face(a,b,c,color);face(a,c,d,color)}
  function finish(name){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.computeVertexNormals();geo.computeBoundingSphere()
    const mesh=new T.Mesh(geo,material)
    mesh.name=name
    mesh.receiveShadow=true
    mesh.matrixAutoUpdate=false
    scene.add(mesh)
    positions.length=colors.length=0
    return mesh
  }
  function strand(a,b,w,color){
    const d=b.clone().sub(a)
    const cross=V(-d.y,d.x,0).normalize().multiplyScalar(w*.5)
    quad(a.clone().sub(cross),a.clone().add(cross),b.clone().add(cross),b.clone().sub(cross),color)
  }
  // An irregular double pyramid makes a chipped stone, a clump of moss
  // or a silk cocoon. Keep the outline angular, with a sunlit shoulder.
  function shard(p,w,h,d,base,top=base){
    const head=offset(p,.08*w,h,-.04*d),foot=offset(p,-.12*w,-h,0)
    const phase=rand()*tau
    const ring=Array.from({length:6},(_,k)=>{
      const a=phase+k*tau/6
      return offset(p,w*cos(a),h*(.05+rand()*.25),d*sin(a))
    })
    for(let k=0;k<6;k++){
      const a=ring[k],b=ring[(k+1)%6]
      face(a,b,head,top);face(b,a,foot,base)
    }
  }
  function ivy(p,n,side,depth){
    let previous=p
    for(let i=0;i<n;i++){
      const s=(i%2?1:-1)*side,scale=.11+rand()*.10
      const next=offset(previous,.08*side*cos(i*.92),-.135-rand()*.074,.02*depth)
      strand(previous,next,.029,0x55562b)
      const a=offset(next,s*scale*1.43,-scale*1.16,depth*.044)
      const l=offset(next,s*scale*.03,-scale,depth*.07)
      const r=offset(next,s*scale*1.21,scale*.2,depth*.079)
      face(next,l,a,pick(greens));face(next,a,r,pick(greens.slice(1)))
      previous=next
    }
  }
  function flowers(x,z,scale){
    const y=pilotGround(x,z)
    const color=pick([0xffb22c,0xffedd1,0xf1592e,0xb77ce3])
    for(let i=0;i<7;i++){
      const a=i*2.4,dx=cos(a)*scale,dz=sin(a)*scale
      const root=V(x+.23*dx,y-.034,z+.23*dz)
      const end=offset(root,.58*dx,scale*(.6+rand()*.82),.58*dz)
      strand(root,end,.024,0x52632b)
      const tip=offset(root,dx,.63*scale,dz)
      face(root,offset(root,.31*dx-.17*dz,.52*scale,.31*dz+.17*dx),tip,pick(greens))
      face(root,tip,offset(root,.31*dx+.17*dz,.52*scale,.31*dz-.17*dx),pick(greens))
      if(i%2)continue
      for(let j=0;j<5;j++){
        const petal=t=>offset(end,.25*scale*cos(t),.038+.08*scale*sin(t),.24*scale*sin(t))
        face(end,petal(j*tau/5-.5),petal(j*tau/5+.5),color)
      }
      shard(end,.034,.042,.034,0xf38f1d,0xffd753)
    }
  }

  const [cx,front]=grotto.opening_XZ,[,back]=grotto.exit_XZ
  const pad=grotto.pad_Y,arches=new Map()
  for(const sign of [1,-1]){
    const z=sign>0?front:back
    const half=(sign>0?grotto.face_cut_width:grotto.clear_width)*.5
    // A stepped limestone arch follows the original vault. The intrados
    // stays outside the 6.92 u mouth up to the full 4 u headroom.
    for(let i=-7;i<=7;i++){
      const mid=i*PI/15,start=mid-PI/30+.004,end=mid+PI/30-.004
      const projection=(i===0?.93:.67)+rand()*.08
      const at=(angle,r,d)=>V(cx+(half+.025+r)*sin(angle),
        pad+grotto.clear_height+.08+(1.68+r)*cos(angle),z+sign*d)
      // The continuous soffit hides the sky between the keystones.
      const a=at(mid-PI/30,0,-.02),b=at(mid+PI/30,0,-.02)
      const c=offset(a,0,0,-sign*(grotto.thickness-.02)),d=offset(b,0,0,-sign*(grotto.thickness-.02))
      quad(a,b,d,c,0x92745e)
      const cap=p=>V(p.x,12.36,p.z)
      quad(a,b,cap(b),cap(a),0x725944)
      quad(c,d,cap(d),cap(c),0x806453)
      const radius=(i===0?1.21:.93)+rand()*.12
      const section=(r,d)=>[at(start,r,d),at(end,r,d)]
      const bands=[[-.01,-.62],[0,projection-.12],[.13,projection],[radius-.1,projection],
        [radius,projection-.13],[radius,-.62]]
      const tones=[0x6a5650,0xc8ac87,pick(rock),pick(ivory),0x745d4e]
      for(let j=1;j<bands.length;j++){
        const [a,b]=section(...bands[j-1]),[u,v]=section(...bands[j])
        quad(a,b,v,u,tones[j-1])
        for(const t of [start,end])face(at(t,.42,-.62),at(t,...bands[j-1]),at(t,...bands[j]),0x514548)
      }
      if(i%2===0){
        const p=at(mid+.014,radius-.08,projection-.035)
        shard(p,.34,.13,.21,0x53632e,pick(greens))
        if(Math.abs(i)>4)ivy(offset(p,0,.05,sign*.13),4,i>0?1:-1,sign)
      }
    }
    for(const side of [-1,1]){
      const point=(x,h,d)=>V(cx+x*side,pad+h,z+sign*d)
      // Staggered flat seams break up the large stones at the return.
      for(let i=0;i<4;i++){
        const x=5.6+i*1.32,h=5.36+rand()*.71
        shard(point(x,h,.21),1.48,.82+rand()*.36,1.02,pick(rock),pick(rock))
        shard(point(x,h+.72,.32),1.01,.22,.7,0x63722e,pick(greens))
        ivy(point(x,h+.57,.92),4+Math.floor(rand()*6),side,sign)
      }
      // Anchor every strand in a side pocket. No silk spans the aisle.
      const a=point(5.23,4.67,.97),b=point(8.69,5.52,1.09),c=point(6.83,1.91,.98)
      const center=point(6.92,3.99,1.25)
      const anchors=[]
      for(const [p,q] of [[a,b],[b,c],[c,a]]){
        for(let j=0;j<4;j++){
          const end=p.clone().lerp(q,j*.25)
          anchors.push(end)
          strand(center,end,.023,0xe3e2d7)
        }
      }
      for(let j=0;j<anchors.length;j++){
        const u=anchors[j],v=anchors[(j+1)%anchors.length]
        for(const t of [.32,.59,.82,1]){
          const l=center.clone().lerp(u,t),r=center.clone().lerp(v,t)
          const sag=l.clone().lerp(r,.5).lerp(center,.075)
          sag.y-=.047*t
          const w=t===1?.034:.018
          strand(l,sag,w,0xc6d3d7);strand(sag,r,w,0xeae3d6)
        }
      }
      const sack=point(5.51,3.06,1.11)
      strand(a,offset(sack,0,.39,0),.037,0xe5e0d1)
      shard(sack,.22,.45,.2,0xb8b3a9,0xe5dfc8)
      for(let k=0;k<3;k++){
        const p=offset(sack,0,k*.104-.073,sign*.18)
        strand(offset(p,-.14,-.04,0),offset(p,.14,.04,0),.034,0xffefd9)
      }
      for(const x of [5.25,7.93,9.04])flowers(cx+side*x,z+sign*1.31,.28+rand()*.13)
    }
    arches.set(sign,finish(sign>0?'Grotto south vault and silk':'Grotto north vault and silk'))
  }

  // Stack short turned courses around the existing four drums. The fallen
  // shaft sits between the stumps, inside the ruin's solid footprint.
  const base=ruin.pad_Y
  function moulding(p,bands,horizontal=false){
    const n=10
    function at(i,k){
      const [h,r]=bands[i],a=k*tau/n
      return horizontal?offset(p,h,r*cos(a),r*sin(a)):offset(p,r*cos(a),h,r*sin(a))
    }
    for(let i=1;i<bands.length;i++){
      for(let j=0;j<n;j++){
        const a=at(i-1,j),b=at(i-1,j+1),c=at(i,j+1),d=at(i,j)
        if(bands[i-1][1])face(a,b,c,bands[i][2])
        if(bands[i][1])face(a,c,d,bands[i][2])
      }
    }
  }
  for(const [x,z,h] of [[95,-254,7.55],[99,-254,6.1],[95,-252,2.8],[99,-252,1.5]]){
    const p=V(x,base,z)
    moulding(p,[[.31,.79],[.41,.81,0x9f8973],[.49,.72,0xdfccae],[.56,.71,0xc2a888],[.62,.65,0x977d63]])
    moulding(p,[[h-.45,.64],[h-.37,.73,0x917866],[h-.30,.72,0xd9c7a4],
      [h-.24,.81,0xa99076],[h-.05,.86,0xc6b99b],[h+.018,.79,0xf1ddba],[h+.019,0,0xcbbb99]])
    for(let i=0;i<5;i++){
      const a=tau*i/5+.4
      const m=offset(p,.63*cos(a),h+.033,.63*sin(a))
      shard(m,.23,.08+rand()*.09,.23,0x4a632a,pick(greens))
      if(i<2)ivy(offset(m,0,0,.145),h>3?9:4,x<97?1:-1,1)
    }
    for(let i=0;i<3;i++){
      const y=.6+(h-1.16)*rand(),k=rand()-.5
      const at=(dx,dy)=>offset(p,dx,y+dy,Math.sqrt(.67*.67-dx*dx))
      const a=at(k*.57,.23),b=at(k*.57+.064,.084)
      strand(a,b,.033,0x775e52);strand(b,at(k*.57-.061,-.052),.022,0x836f59)
    }
    for(let i=0;i<3;i++)flowers(x+.37*(i-1),z+.87,.21+rand()*.14)
  }
  for(const [x,width,y,z] of [[96.41,.89,.46,-252.09],[97.43,1.03,.51,-252.24]]){
    const p=V(x,base+y,z),l=width*.5
    moulding(p,[[-l,0],[-l,.4,0x977e69],[-l+.1,.49,pick(ivory)],
      [l-.13,.5,pick(ivory)],[l-.08,.53,0x997c68],[l,.45,0xe0cfb5],[l,0,0xab9780]],true)
    for(let i=0;i<3;i++)shard(offset(p,(i-1)*.21,.41,rand()*.24),.24,.11,.21,0x667130,pick(greens))
  }
  finish('Widow Glen · ruin capitals and fallen drums')
  return arches
}
