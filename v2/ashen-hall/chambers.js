import {cover} from './layout.js'
import {monument} from './monuments.js'
export function chambers(root,T,rooms) {
  const stone=0x75796e, ash=0x454943, iron=0x313238, brass=0xc49551, gold=0xefbc60
  const oak=0x694332, bone=0xd8c59c, red=0x943d35, jade=0x367c78, black=0x191a20
  const forms={
    slab:new T.BoxGeometry(), drum:new T.CylinderGeometry(1,1,1,12),
    spike:new T.ConeGeometry(1,1,8), gem:new T.OctahedronGeometry(),
    link:new T.TorusGeometry(1,.21,4,9), orb:new T.IcosahedronGeometry(), hoop:new T.TorusGeometry(1,.052,6,32)
  }
  const matte=new T.MeshStandardMaterial({roughness:.86,flatShading:true})
  const metal=new T.MeshStandardMaterial({roughness:.43,metalness:.52})
  const light=new T.MeshBasicMaterial()
  const piece=new T.Object3D(), corner=new T.Object3D()
  const sides=[-1,1], pi=Math.PI
  for(const {x,z,w,d,key} of rooms) {
    const group=new T.Group(), batches=new Map()
    group.name='Burial goods '+key
    group.position.set(x,0,z)
    root.add(group)
    function put(shape,c,u,y,v,a,b,h,roll=0,pitch=0,yaw=0) {
      const mat=c===0x79ffff||c===0xffa044?light:[brass,iron,gold].includes(c)?metal:matte
      const id=shape+mat.id
      if(!batches.has(id)) batches.set(id,{shape,mat,items:[]})
      piece.position.set(u,y,v)
      piece.scale.set(a,b,h)
      piece.rotation.set(pitch,yaw,roll)
      piece.updateMatrix()
      batches.get(id).items.push([new T.Matrix4().multiplyMatrices(corner.matrix,piece.matrix),new T.Color(c)])
    }
    const box=(...p)=>put('slab',...p)
    const disc=(c,u,y,v,r,h,pitch=0)=>put('drum',c,u,y,v,r,h,r,0,pitch)
    let seed=x*397-z
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    function at(u,v,yaw=0){
      corner.position.set(u,0,v)
      corner.rotation.y=yaw
      corner.updateMatrix()
    }
    function beam(c,a,b,width,depth=width){
      const delta=new T.Vector3(...b).sub(new T.Vector3(...a))
      const mid=new T.Vector3(...a).addScaledVector(delta,.5)
      const len=delta.length()
      piece.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize())
      const {x,y,z}=piece.rotation
      box(c,mid.x,mid.y,mid.z,width,len,depth,z,x,y)
    }
    function skull(u,y,v,r=1){
      put('orb',bone,u,y,v,.31*r,.32*r,.33*r)
      box(bone,u,y-.15*r,v+.18*r,.36*r,.24*r,.28*r)
      for(const s of sides)put('orb',black,u+s*.124*r,y+.016*r,v+.262*r,.094*r,.114*r,.07*r)
      for(let i=-2;i<=2;i++)box(ash,u+i*.061*r,y-.23*r,v+.321*r,.018*r,.078*r,.021*r)
    }
    function coins(u,y,v,n){
      for(let i=0;i<n;i++){
        const a=rand()*6.28,r=rand()*.57
        const h=.04+rand()*(.58-r)*.8
        disc(i%3?gold:brass,u+Math.sin(a)*r,y+h/2,v+Math.cos(a)*r,.115,h)
      }
    }
    function remains(){
      skull(0,.31,-1.28)
      beam(bone,[0,.14,-1.1],[0,.14,.43],.14)
      for(const s of sides){
        for(let i=0;i<6;i++){
          const z=-.83+i*.15,r=.45-i*.031
          beam(bone,[0,.17,z],[r*s,.21,z-.07],.068)
          beam(bone,[r*s,.21,z-.07],[r*s*.71,.36,z+.04],.064)
        }
        put('orb',bone,s*.17,.14,.39,.23,.16,.23)
        const knee=[s*.31,.17,1.23],elbow=[s*.82,.14,-.14]
        for(const [a,b] of [[[s*.18,.14,.39],knee],[knee,[s*.52,.11,2.01]],[[s*.42,.18,-.86],elbow],[elbow,[s*1.44,.14,-.24+s*.4]]]){
          beam(bone,a,b,.098)
          put('orb',bone,...b,.11,.097,.11)
        }
      }
      box(iron,1.04,.105,.67,.17,.087,1.43,0,0,-.35)
      box(brass,1.22,.17,.16,.56,.108,.11,0,0,-.35)
    }
    function rubble(size){
      for(let i=0;i<32;i++){
        const a=rand()*6.28,r=rand()*2.63,t=(.1+rand()**2*.62)*size*(1-r*.23)
        put('orb',[stone,ash,0x948e77,0x666c55][i%4],Math.cos(a)*r,t*.24,Math.sin(a)*r,t,t*.61,t*.8,a*.27,.22,a)
      }
      for(let i=0;i<5;i++){
        const u=rand()*3-1.5,v=rand()*3-1.5
        put('orb',0x465239,u,.064,v,.73,.1,.68)
        for(let j=0;j<9;j++){
          const a=rand()*6.28,r=rand()*.54
          put('gem',[0x617840,0x89934c,0x495f39][j%3],u+r*Math.sin(a),.14+r*.28,v+r*Math.cos(a),.107,.26+r*.57,.083,.38+rand()*.86,0,a)
        }
      }
    }
    const base=cover.find(p=>Math.abs(p.x-x)<w/2&&Math.abs(p.z-z)<d/2)
    const cx=base.x-x,cz=base.z-z
    at(cx,cz)
    box(ash,0,-.12,0,base.w+.02,.28,base.d+.02)
    for(const s of sides){
      box(brass,0,.026,s*2.42,4.9,.035,.075)
      box(brass,s*2.42,.026,0,.075,.035,4.9)
    }
    at(cx,cz,-Math.sign(cx)*.2)
    monument(key,{put,box,disc,beam,rand,skull,coins})
    // Windblown scree settles in the wall returns. Leave the middle of each exit clear.
    for(const s of sides){
      at(s*(w/2-3.4),-4-rand()*2,rand())
      rubble(1.16)
      at(s*(w/2-11),d/2-3.5-rand()*2,rand())
      rubble(.82)
    }
    // A collapsed lintel and shards of the fluted shafts lie below the eastern recess.
    at(w/2-4,5,.12)
    for(let i=-2;i<=2;i++){
      const u=i*.84
      box(i%2?stone:ash,u,.21,0,.79,.41,1.26,rand()*.22,.1,rand()*.28)
      box(i%2?ash:stone,u,.47,.11,.78,.13,.74,.08,0,.06)
      box(brass,u,.55,.11,.13,.035,.56,0,0,-.32)
    }
    for(let i=0;i<3;i++){
      const u=rand()*3-1.5
      disc(i===1?stone:ash,u,.16,1.4+i*.72,.54,.32)
      disc(i===1?brass:stone,u,.35,1.4+i*.72,.48,.09)
    }
    if(w>=56){
      // The last watch left bedrolls, cups and a cold fire beside the north wall.
      const flank=key==='mages'||key==='cache'||key==='jackals'?1:-1
      at(flank*(w/2-13),-d/2+5,rand()*.9-.45)
      for(let i=0;i<13;i++){
        const a=i*pi*2/13
        put('orb',i%2?ash:stone,Math.cos(a)*1.24,.17,Math.sin(a)*1.24,.37,.26,.32,a)
      }
      disc(black,0,.055,0,1.15,.09)
      for(let i=0;i<6;i++)box(i%2?ash:black,0,.12+i*.036,0,.21,.19,1.78,.07,.14,i*1.18)
      for(const s of sides){
        const u=s*2.84
        box(oak,u,.094,0,1.65,.136,3.52)
        box(key==='guards'?red:key==='thieves'?0x734e76:jade,u,.177,.37,1.59,.114,2.63)
        put('drum',bone,u,.318,-1.23,.27,1.64,.27,pi/2)
        for(let i=0;i<3;i++)box(brass,u,.242,1.11+i*.13,1.54,.028,.05)
        disc(iron,u+s*1.32,.24,.74,.24,.45)
        disc(brass,u+s*1.32,.47,.74,.26,.06)
        disc(black,u+s*1.32,.505,.74,.21,.025)
      }
      at(-flank*(w/2-12),-d/2+5,1.6)
      rubble(1.43)
      for(let i=0;i<7;i++){
        const v=i*.89-2.6
        box(i%3?stone:ash,.22*Math.sin(i),.28,v,1.59,.52,.84,.08,.07,i*.036)
        box(i%3?ash:stone,.22*Math.sin(i),.58,v,.84,.13,.82,.08,.07,i*.036)
      }
      at(-w/2+4,8+rand()*3,.44)
      remains()
    }
    at(-cx,cz+1,rand()*3)
    if(['mimics','cache','thieves'].includes(key)){
      for(let i=0;i<6;i++)coins(rand()*4-2,.04,rand()*3-1.5,14)
      for(let i=0;i<3;i++){
        const u=i*.83-1
        put('orb',oak,u,.28,1,.4,.35,.43)
        disc(brass,u,.55,1,.19,.12)
        put('spike',oak,u,.69,1,.25,.24,.25,pi)
      }
    }else if(key==='archive'||key==='mages'){
      for(let i=0;i<22;i++){
        const u=rand()*4-2,v=rand()*4-2,a=rand()*3
        box(i%2?bone:0xbfaa81,u,.047+.006*i,v,.72,.028,1.03,0,0,a)
        for(let k=-2;k<=2;k++)box(oak,u+k*.117*Math.sin(a),.064+.006*i,v+k*.117*Math.cos(a),.52,.009,.03,0,0,a)
      }
    }else rubble(1.45)
    at(key==='thieves'?9:cx*.83,7+rand()*3,rand()*5)
    remains()
    if(key==='guards'||key==='jackals'){
      disc(brass,-1,.12,1,.82,.19)
      disc(red,-1,.25,1,.72,.11)
      put('orb',iron,-1,.31,1,.27,.22,.27)
    }
    if(key==='mages'||key==='seal'){
      for(let i=0;i<11;i++){
        const u=rand()*3-1.5,v=rand()*2+1.7,h=.13+rand()*.61
        disc(bone,u,h/2,v,.083,h)
        put('gem',0xffa044,u,h+.1,v,.067,.165,.067)
      }
    }
    for(const {shape,mat,items} of batches.values()){
      const mesh=new T.InstancedMesh(forms[shape],mat,items.length)
      items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
      mesh.castShadow=mesh.receiveShadow=mat!==light
      group.add(mesh)
    }
  }
}




