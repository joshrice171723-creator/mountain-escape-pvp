export const planters=[[-9,28],[21,25],[-24,49],[21,49],[53,8],[53,28],[74,49],[96,25],[96,49],[86,8],[84,36],[83,58]]
export const alders=[...planters.map(([x,z])=>[x,z,6.8]),[-33,2,7.2],[-71,21,7.3],[-55,28,8.5],[-38,28,7.2],[-32,14,6.5]]
// Shared positions keep the two gate groves identical in rendering and navigation.
export const gateGroves=[-1,1].flatMap(side=>Array.from({length:22},(_,i)=>{
  const row=Math.floor(i/6),col=i%6
  const x=side<0?-102+col*2.8:76+col*3.75
  return [x+.45*Math.sin(i*7),2.6+row*3.65+.6*Math.cos(i*5),6.4+5*Math.sin(i*2.1)**2,i%4===0,'scrub']
}))
export const booths=[[-50.5,15],[-39,8],[-39,22],[-62,8],[-62,22]].map(([x,z])=>({x,z}))
export const exchangeStops=booths.map(({x,z})=>({x,z:z-1.5}))
export const arenaStop={x:0,z:80}


export const gardenRows=[-24,-18,-12,11,18]


