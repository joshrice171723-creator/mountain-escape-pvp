export const castle={x:190,z:-640,name:'Sunspire Castle'}
// The bridge is eight units wide. Keep the entrance open through both rings.
export const moat=[[0,-40,96,16],[-40,0,16,64],[40,0,16,64],[-26,40,44,16],[26,40,44,16]]
export const ramparts=[[0,-25,52,3],[-25,0,3,50],[25,0,3,50],[-14.5,25,21,3],[14.5,25,21,3]]
export const towers=[[-25,-25],[25,-25],[-25,25],[25,25],[-8,25],[8,25]]
export const castleSolids=[...moat,...ramparts,...towers.map(([x,z])=>[x,z,8,8]),[0,-9,23,16]]
