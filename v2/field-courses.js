// Each edge is one click. A higher tier replaces a short crossing with an
// excursion that rejoins the original route. All tiers share the same set.
const yards=[
 ['bell','Alderwatch Bell Run',0xc89642,2,null,[
  [27,32,0],[34,32,1.55],[42,32,1.55],[47,35,1.55],[47,42,1.55],[39,45,1.55],[32,45,1.55],
  [42,26,3.7],[48,30,3.7],[56,32,3.1],
  [62,32,6.2],[62,40,6.2],[53,42,4.5],
  [62,49,7.6],[53,52,7.6],[46,52,5.2],[39,52,3.8],
  [30,40,0]
 ],[
  [0,1,'crates',5,'Climb the supply crates'],[1,2,'beam',6,'Balance on the brass rail'],
  [2,3,'vault',4,'Vault the saddle'],[3,4,'posts',6,'Hop the stone caps'],[4,5,'swing',6,'Swing on the bell rope'],
  [5,6,'hurdle',4,'Clear the hay hurdle'],[6,17,'dismount',2,'Jump down to the yard'],
  [2,7,'net',6,'Scale the guard net'],[7,8,'duck',5,'Duck under the lintels'],[8,9,'beam',8,'Run the watch beam'],[9,3,'slide',6,'Slide down the awning'],
  [9,10,'ladder',7,'Climb the watchtower'],[10,11,'roof',7,'Run the tiled ridge'],[11,12,'swing',6,'Swing to the bell loft'],[12,4,'slide',6,'Slide off the bell loft'],
  [11,13,'mantle',7,'Pull onto the dispatch roof'],[13,14,'roof',8,'Balance on the long ridge'],[14,15,'jump',5,'Leap the alley'],[15,16,'zip',6,'Ride the parcel line'],[16,5,'slide',5,'Slide to the hay store']
 ],[
  [1,'Recruit yard',40,[1,4],13],
  [5,'Watch patrol',63,[7,9],18,2,1,[7,8,9,10]],
  [8,'Bell tower',87,[11,13],22,10,2,[11,12,13,14]],
  [25,'Dispatch roofs',128,[16,17,18],38,13,3,[15,16,17,18,19]]
 ]],
 ['wheel','Wheelshaft Relay',0xc19138,5,'Cross the chain bridge',[
  [1277,-159,0],[1283,-159,1.6],[1284,-165,1.6],[1279,-169,3.6],[1271,-169,3.6],[1270,-161,1.6],
  [1290,-165,3.7],[1294,-172,3.7],[1286,-173,3.7],
  [1285,-179,6.3],[1277,-179,6.3],[1274,-174,5],
  [1266,-174,3.6],[1264,-167,1.25],[1265,-159,3.5],
  [1294,-180,6.3],[1289,-184,6.3],[1282,-184,7.8]
 ],[
  [0,1,'cart',5,'Vault the ore cart'],[1,2,'beam',7,'Cross the pit timber'],[2,3,'ladder',8,'Climb to the brass pin'],
  [3,4,'beam',7,'Balance above the shaft'],[4,5,'lift',8,'Ride the counterweight'],[5,0,'wheel',7,'Fit the pin and crank'],
  [2,6,'net',6,'Scale the ore net'],[6,7,'swing',7,'Swing from the hook'],[7,8,'posts',7,'Leap between ore buckets'],[8,3,'duck',6,'Duck the drive shaft'],
  [8,9,'ladder',6,'Climb to the brake'],[9,10,'wheel',8,'Release the hoist brake'],[10,11,'lift',7,'Transfer on the cage'],[11,3,'jump',5,'Leap onto the beam stand'],
  [4,12,'traverse',7,'Edge around the shaft'],[12,13,'zip',7,'Ride the haul cable'],[13,14,'lift',8,'Rise on the ore lift'],[14,5,'jump',4,'Jump to the winch'],
  [7,15,'mantle',7,'Mount the headframe'],[15,16,'beam',7,'Balance over the flywheel'],[16,17,'swing',7,'Catch the pulley hook'],[17,9,'slide',5,'Slide to the brake']
 ],[
  [30,'Ore yard',75,[1,3,4],45],
  [35,'Excavation pit',121,[7,8],50,2,1,[6,7,8,9]],
  [40,'Hoist works',166,[10,12],55,9,1,[10,11,12,13]],
  [50,'Deep shaft',225,[14,15,16],66,4,1,[14,15,16,17]],
  [65,'Headframe',304,[18,19,20],80,8,2,[18,19,20,21]]
 ]],
 ['signal','Cloudstep Signal Run',0x68b4d3,8,'Follow the sheltered ledge',[
  [189,-873,0],[185,-877,1.7],[188,-882,4.3],[195,-882,4.3],[201,-879,4.3],[203,-874,4],[199,-870,3],[194,-870,2.5],
  [181,-881,3.7],[181,-887,4.9],[188,-888,5.8],
  [195,-888,7.3],[201,-886,7.3],[206,-882,5.5],
  [208,-888,9],[214,-886,9],[214,-880,7.1],
  [175,-881,6.7],[170,-886,8.3],[175,-889,6.8],
  [207,-894,10.2],[212,-894,12.5],[218,-887,12]
 ],[
  [0,1,'wheel',6,'Raise the signal mast'],[1,2,'net',9,'Scale the timber frame'],[2,3,'beam',8,'Cross the wind spar'],
  [3,4,'jump',5,'Leap the fissure'],[4,5,'traverse',9,'Balance on the ridge'],[5,6,'swing',8,'Swing to the beacon'],
  [6,7,'fire',6,'Light the signal basket'],[7,0,'slide',7,'Slide down the snow chute'],
  [1,8,'mantle',6,'Pull up the rock step'],[8,9,'traverse',8,'Edge along the west face'],[9,10,'swing',7,'Catch the pass rope'],[10,2,'jump',5,'Leap the cornice'],
  [10,11,'posts',7,'Bound over ice spires'],[11,12,'duck',6,'Duck the ice arch'],[12,13,'skate',6,'Skid across blue ice'],[13,4,'jump',5,'Jump onto the ridge'],
  [12,14,'ladder',7,'Scale the frozen falls'],[14,15,'beam',8,'Balance on the storm spar'],[15,16,'zip',6,'Ride the storm line'],[16,13,'slide',6,'Slide to the arch foot'],
  [8,17,'mantle',7,'Climb the west pinnacle'],[17,18,'traverse',8,'Shimmy across the needle'],[18,19,'jump',5,'Leap to the snow shelf'],[19,9,'slide',5,'Slide back to the pass'],
  [15,20,'swing',7,'Catch the summit ring'],[20,21,'posts',7,'Hop between the pinnacles'],[21,22,'zip',7,'Ride the peak cable'],[22,16,'jump',6,'Leap to the storm line']
 ],[
  [55,'Signal trail',160,[2,3,4,5],75],
  [60,'West pass',215,[9,10],80,1,1,[8,9,10,11]],
  [70,'Ice ridge',289,[12,14,15],88,11,3,[12,13,14,15]],
  [80,'Storm ladder',375,[16,17,18],95,14,1,[16,17,18,19]],
  [90,'West pinnacle',480,[20,21,22],99,9,1,[20,21,22,23]],
  [95,'Skyline',585,[24,25,26],99,18,1,[24,25,26,27]]
 ]]
]

// Resolve physical edges once. Skills, server and picking use the same ordering.
export const fieldTiers=[],fieldLayouts=[]
for(const [id,title,color,xp,safe,anchors,edges,tiers] of yards){
 const nodes=anchors.map(([x,z,height])=>({x:x+.5,z:z+.5,height}))
 const layout={id,level:tiers[0][0],color,safe,field:true,name:title,anchors:nodes,edges:edges.map(([a,b,type,ticks,name],slot)=>
  ({a:nodes[a],b:nodes[b],type,ticks,name,slot,id,branch:id==='wheel'&&slot===3||id==='signal'&&slot===4}))}
 // Keep the landing as the waiting spot. Each outgoing route has its own takeoff.
 for(const e of layout.edges){
   const {a,b}=e,dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)
   e.runLength=Math.max(2,Math.min(3.6,d*.37))
   e.takeoff={x:a.x+dx*e.runLength/d,z:a.z+dz*e.runLength/d}
   e.runTicks=2
   e.ticks+=e.runTicks-(e.ticks>=6?1:0)
 }
 fieldLayouts.push(layout)
 const order=Array.from({length:id==='bell'?7:id==='wheel'?6:8},(_,i)=>i)
 for(const [level,subtitle,total,checks,mastered,start,remove,added] of tiers){
   if(added)order.splice(order.indexOf(start),remove,...added)
   const items=order.map(i=>layout.edges[i])
   for(const e of items)e.level??=level
   // A shared station only gets easier. Allocate the remaining risk to new moves.
   const survival=items.reduce((v,e)=>v*(1-edgeChance(e,level)/100),1)
   const rate=Math.round(100*(1-Math.pow(Math.min(1,.34/survival),1/checks.length)))
   for(const idx of checks)layout.edges[idx].profile=[level,mastered,rate]
   const branch=items.findIndex(e=>e.branch)
   fieldTiers.push({id,level,color,xp,safe,field:true,items,subtitle,
     name:level===layout.level?title:title+' · '+subtitle,bonus:total-xp*items.length,
     risk:items.flatMap((e,i)=>e.profile?[i]:[]),branch:branch<0?undefined:branch,
     steps:items.map(e=>e.name),types:items.map(e=>e.type),ticks:items.map(e=>e.ticks),
     points:items.map(e=>({x:e.a.x,z:e.a.z})),landings:items.map(e=>({x:e.b.x,z:e.b.z})),
     legs:items.map(({a,b})=>[a.x,a.z,b.x,b.z]),nodes:items.map(({a})=>[Math.floor(a.x),Math.floor(a.z)])})
 }
}
function edgeChance(e,l){
 if(!e.profile)return 0
 const [min,max,p]=e.profile
 return Math.round(p*Math.max(0,max-l)/(max-min))
}
export const fields=fieldLayouts.map(f=>fieldTiers.find(c=>c.id===f.id))
export const fieldTier=(key,l)=>fieldTiers.findLast(c=>c.id===key&&l>=c.level)??fields.find(c=>c.id===key)

