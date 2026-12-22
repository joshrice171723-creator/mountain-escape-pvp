// Large fixed plinths only. Keep the three longitudinal routes and the
// three crossing roads free of solids. The final threshold faces south.
export const iceNeedles=[[-369,-1164],[-300,-1266],[-134,-1172],[-58,-1278],[86,-1158],
  [162,-1262],[275,-1173],[389,-1280]]
export const burntSpires=[[-383,-1361],[-293,-1459],[-154,-1476],[-51,-1363],
  [73,-1463],[163,-1369],[285,-1475],[370,-1386]]
export const carcasses=[[-136,-1374,1],[105,-1363,-1],[322,-1461,1],[-341,-1480,-1]]
export const arches=[[0,-1180,16],[210,-1268,15],[-210,-1151,15]]
export const northFootprints=[
  ...iceNeedles.map(([x,z])=>[x,z,4.1]),
  ...burntSpires.map(([x,z])=>[x,z,4.2]),
  ...carcasses.map(([x,z])=>[x,z,3.4]),
  ...arches.flatMap(([x,z,d])=>[[x-d,z,3.2],[x+d,z,3.2]])
]
