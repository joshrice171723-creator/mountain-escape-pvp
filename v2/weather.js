// All clients share the realm clock. Time spent in town never applies weather penalties.
const cycle=['Clear','Clear','Clear','Rain','Clear','Thunderstorm']
export function forecast(now=Date.now()){
  return cycle[Math.floor(now/90000)%cycle.length]
}
export function conditions(weather,a,bonus=0){
  if(!(a.z<0))return {}
  const ranged=a.style==='ranged',magic=a.style==='magic'
  return {
    accuracy:weather==='Rain'&&ranged?.9:1,
    damage:(1+bonus/100)*(weather==='Thunderstorm'&&magic?1.12:1),
    speed:weather==='Thunderstorm'&&ranged?1.1:1
  }
}
export const forecastNotes={
  Clear:'Normal visibility and combat.',
  Rain:'Ranged accuracy −10%.',
  Thunderstorm:'Magic damage +12%. Bow attacks take 10% longer.'
}
