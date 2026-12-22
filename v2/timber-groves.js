// Surveyed stands: level, center X/Z, original planting IDs. Keep standing trees in place.
export const groves=[
  [75,-363.5,-989.5,["N4056","N4057","N4024"]],
  [75,-170.5,-1036.5,["N4334","N4335","N4336"]],
  [75,54.5,-916.5,["N4254","N4255","N4227"]],
  [75,272.5,-1020.5,["N4423","N4422","N4415"]],
  [50,-306.5,-708.5,["N3225","N3183","N3356","N3294","N3323"]],
  [50,-116.5,-708.5,["N3182","N3181","N3222","N3332","N3200"]],
  [50,104.5,-706.5,["N3485","N3417","N3482","N3484","N3414"]],
  [50,354.5,-694.5,["N3585","N3583","N3584","N3587","N3569"]],
  [50,-312.5,-796.49,["P36W3","N3684","N3683","P36W1","N3685"]],
  [50,-101.5,-799.5,["N3763","N3730","N3717","N3718","N3721"]],
  [50,115.5,-792.5,["N3943","N3942","N3944","N3835","N3926"]],
  [50,343.5,-816.5,["N4002","N3997","N4001","N3972","N4000"]],
  [50,-326.5,-869.5,["N3694","N3693","N3710","N3695","N3592"]],
  [50,-118.5,-875.5,["N3633","N3634","N3668","N3632","N3631"]],
  [50,119.5,-878.5,["N3929","N3862","N3861","N3863","N3927"]],
  [50,310.5,-861.5,["N3995","N3996","N3987","N3986","N3985"]],
  [50,-268.5,-933.5,["N4017","N4016","N4040","N4020","N4018"]],
  [50,-101.5,-961.5,["N4038","N4036","N4037","N4063","N4032"]],
  [50,89.5,-970.5,["N4221","N4179","N4176","N4177","N4175"]],
  [50,316.5,-947.5,["N4166","N4167","N4168","P39W1","P39W2"]]
]
const rare=new Map(groves.flatMap(([level,,,ids])=>ids.map(id=>[id,level])))
export function timberLevel(id,z){
  // Decorative trees outside the resource survey have no harvesting ID.
  if(typeof id!=='string'||!id)return 1
  if(rare.has(id))return rare.get(id)
  // Stable mixed stands. Further north opens higher grades without replacing common wood.
  let h=2166136261
  for(const c of id)h=Math.imul(h^c.charCodeAt(0),16777619)
  h=Math.imul(h^(h>>>16),0x45d9f3b)
  const roll=(h>>>0)%100
  if(z< -400&&roll<12)return 30
  if(z< -200&&roll<32)return 15
  if(z< -100&&roll<60)return 5
  return 1
}
