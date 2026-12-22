// Visual loadouts only. Combat equipment and rewards come from the realm.
function kit(tier){
  return Object.freeze(Object.fromEntries(['weapon','armor','shield','helm','boots','gloves','legs','cape'].map(slot=>
    [slot,({weapon:'sword',armor:'plate'}[slot]??slot)+tier])))
}
const sun=kit(4),dusk=kit(3)
export const sunspireKit=actor=>actor.biome==='moor'?dusk:sun
