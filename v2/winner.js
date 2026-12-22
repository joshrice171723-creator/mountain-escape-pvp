const grace=new WeakMap()
export function protectWinner(a,now=Date.now()){
  if(a&&!a.species&&a.hp>0)grace.set(a,now+3000)
}
export const protectedWinner=(a,now=Date.now())=>now<(grace.get(a)??0)
export function startAttack(a){grace.delete(a)}
