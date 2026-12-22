// Pack cover sits off the approach axis. A five-cell rail stops feet but
// admits shots. A three-cell screen costs the attacker a change of angle.
// The anchor and both Rimehorn charge lanes stay open at 7088/-721.
const placements=[
  // dungeon, floor, room center, local displacement, barrier
  [4,1,6640,-260, 8.5, 2.5,'vertical'],
  [4,1,6686,-323, 2.5, 8.5,'horizontal'],
  [4,2,6764,-669,-8.5,-2.5,'vertical'],
  [4,3,6643,-1045, 2.5, 8.5,'screen'],
  [5,1,7087,-211, 2.5, 8.5,'horizontal'],
  [5,1,7225,-213, 8.5,-2.5,'screen'],
  [5,2,7067,-627, 8.5, 2.5,'vertical'],
  [5,2,7219,-636, 2.5,-8.5,'screen'],
  [5,3,7090,-959, 8.5, 2.5,'screen'],
  [6,1,7443,-235, 2.5,-8.5,'horizontal'],
  [6,1,7650,-229, 2.5, 8.5,'screen'],
  [6,2,7463,-629, 8.5,-2.5,'screen'],
  [6,2,7634,-629, 8.5, 2.5,'vertical'],
  [8,1,8268,-214,-8.5,-2.5,'vertical'],
  [8,1,8410,-209, 8.5, 2.5,'vertical'],
  [8,2,8262,-596, 2.5, 8.5,'horizontal'],
  [8,2,8418,-595, 2.5, 8.5,'screen'],
  [8,3,8302,-1100, 1.5, 8.5,'screen']
]
export function packCover(index){
  return placements.filter(row=>row[0]===index).map(([,floor,cx,cz,dx,dz,type])=>{
    const solid=type==='screen'
    return {floor,x:cx+dx,z:cz+dz,w:solid?3:type==='horizontal'?5:1,d:solid?3:type==='vertical'?5:1,
      kind:solid?'Screen':'Rail',roomCover:true,cx,cz}
  })
}
