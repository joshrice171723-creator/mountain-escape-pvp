// Work from the open edge of the hearth. Logical anchors are shared by
// rendering, movement and recipes. They are not player destinations.
export const miningForges=[
  {x:-12,z:37,name:'Torren’s forge'},{x:-15,z:55,name:'Anya’s forge'}
]
export function workSpot(site){
  const east=site.x===miningForges[0].x
  return {x:site.x+(east?2.5:.5),z:site.z+(east?.5:2.5)}
}
