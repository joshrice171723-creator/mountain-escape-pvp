// Keep the defender and the firing tile aligned across a terrace wall.
export const wallSites=[
  [350.5,-469.5],[373.5,-587.5],[-257.5,-1002.5],
  [217.5,-819.5],[163.5,-845.5],[190.5,-964.5]
].map(([x,z],index)=>({x,z,kind:'training',wallSite:true,camp:'terrace-'+index,form:'spider'}))
