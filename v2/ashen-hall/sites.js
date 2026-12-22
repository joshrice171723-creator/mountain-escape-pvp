// Flat, traversable inlays for inspection points. The three torn Archive
// folios use increasing notch counts that can be read without a nameplate.
export function ledgerSite(put,{site,name,x,z}){
  const brass=0xd2a65e,ink=0x302332,ivory=0xe5d8ad,teal=0x70d3de
  const at=(shape,c,u,y,v,w,h,d,a=0,roll=0,lit=false)=>put(shape,c,x+u,y,z+v,w,h,d,a,roll,lit)
  const block=(...args)=>at('block',...args)
  const page=/^A[123]$/.test(site),door=site==='Ab'||site==='return'
  const metal=/wheel|dial|snuffer|winch|drum|brake|receiver|lever/i.test(name)
  const clue=/rubbing|mark|record|plaque|folio|ledger|board|guide|clue/i.test(name)
  const color=page?brass:metal?teal:ivory
  if(door){
    const side=site==='Ab'?-1:1
    if(site==='Ab'){
      block(ink,0,1.62,-1,3,3.24,.36)
      for(let k=-3;k<=3;k++)block(k%2?0x754331:0x673826,k*.4,1.57,-.79,.385,3,.08)
      for(const h of [.36,2.68])block(brass,0,h,-.72,2.95,.14,.09)
      at('hoop',brass,0,1.4,-.7,.8,.8,.8)
    }
    for(const k of [-1,1]){
      block(ink,k*1.24,1.65,side*.38,.34,3.3,.38)
      block(brass,k*1.24,3.12,side*.38,.44,.21,.43)
      block(brass,k*.44,.05,0,.16,.06,1.05,k*side*.71)
    }
    block(brass,0,3.37,side*.38,2.88,.23,.44)
    for(let k=-1;k<=1;k++)at('gem',teal,k*.4,3.37,0,.16,.32,.16,0,0,true)
    return
  }
  at('pillar',ink,0,.036,0,1.39,.069,1.39)
  at('pillar',brass,0,.077,0,1.26,.025,1.26)
  at('pillar',ink,0,.096,0,1.17,.026,1.17)
  if(page||clue){
    for(const s of [-1,1]){
      block(ivory,s*.246,.16,0,.49,.068,.74,0,s*.13)
      for(let j=-1;j<=1;j++)block(ink,s*.24,.211,j*.136,.34,.012,.025,0,s*.13)
    }
    if(page)for(let j=0;j<Number(site[1]);j++)block(0xbd3c35,-.33+j*.2,.201,.38,.12,.043,.21)
  }else if(metal){
    at('pillar',brass,0,.36,0,.3,.57,.3)
    at('hoop',brass,0,.84,0,.94,.94,.94)
    for(let j=0;j<3;j++)block(brass,0,.84,0,.82,.064,.075,0,j*Math.PI/3)
    at('gem',teal,0,.84,0,.25,.25,.25,0,0,true)
  }else{
    for(const s of [-1,1])block(brass,s*.18,.155,0,.12,.045,.56,s*.72)
    at('gem',color,0,.37,0,.28,.46,.28,0,0,true)
  }
  if(site==='Ac'){
    // Nine scraped names and a vacant witness seat against the rear wall.
    for(let i=0;i<9;i++){
      const u=(i-4)*1.32
      block(ink,u,1.17,-4.68,1.17,2.34,.35)
      for(let j=-1;j<=1;j++)block(brass,u,1.43+j*.18,-4.47,.79,.036,.05,0,j*.17)
      block(0x857869,u,1.39,-4.41,.16,1.01,.08,0,-.52)
    }
    block(ink,0,.57,-3.36,1.69,1.14,1.42)
    block(brass,0,1.19,-3.36,1.74,.1,1.44)
  }
}

// All pieces follow the same per-run snapshot that the server used for
// movement and shots. Reuse one mesh for the cart, planks and fallen stone.
export function liveSites(root,T,height){
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.8}),64)
  mesh.frustumCulled=false
  const stamp=new T.Object3D(),color=new T.Color()
  root.add(mesh)
  let previous
  return view=>{
    const {cart=8118.5,broken=false,rubble=[],next}=view??{}
    const state=[cart,broken,next,...rubble].join('/')
    if(state===previous)return
    previous=state
    let i=0
    function box(c,x,y,z,w,h,d,roll=0){
      stamp.position.set(x,height(x,z)+y,z)
      stamp.scale.set(w,h,d);stamp.rotation.z=roll;stamp.updateMatrix()
      mesh.setMatrixAt(i,stamp.matrix);mesh.setColorAt(i++,color.setHex(c))
    }
    const timber=0x734225,brass=0xd59346,iron=0x3a3431
    if(!broken){
      for(let k=-2;k<=2;k++){
        box(timber,7895.5,1.1,-238.5+k,.64,2.2,.96)
        box(brass,7895.5,2.2,-238.5+k,.72,.14,.98)
      }
      for(const s of [-1,1])for(const y of [.36,1.74])box(iron,7895.5+s*.33,y,-238.5,.12,.2,5)
    }
    box(timber,cart,1.06,-333.5,.93,1.49,2.92)
    for(const s of [-1,1]){
      box(brass,cart,1.53,-333.5+s,1,.16,.27)
      for(const k of [-1,1])box(iron,cart+k*.37,.29,-333.5+s,.24,.6,.64)
    }
    box(brass,cart,1.86,-333.5,.93,.12,2.98)
    if(next)for(let j=-1;j<=1;j++)box(0xff681a,next,.09,-333.5+j,.95,.08,.62)
    for(const z of rubble){
      box(0x645f50,8139.5,.46,z,.98,.93,.97)
      box(0x948571,8139.5,1.08,z,.77,.53,.74,.19)
    }
    mesh.count=i
    mesh.instanceMatrix.needsUpdate=true
    mesh.instanceColor.needsUpdate=true
  }
}
