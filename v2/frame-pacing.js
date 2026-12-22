// Keep input and network handlers independent of the drawing cadence.
// Deadlines preserve fractional refresh intervals without catch-up bursts.
export function framePacer(){
  let due=0,last,from,count=0,work=0,stable=0,limited=false,slow=0,callbacks=0
  function reset(){due=0;last=from=undefined;count=work=stable=slow=callbacks=0;limited=false}
  function draw(now){
    if(last!=null&&now-last>500)reset()
    callbacks++
    if(last!=null&&now-last>20)slow++
    if(!limited){last=now;return true}
    if(now+1<due&&now-last<31)return false
    due=Math.max(due+1000/30,now+10)
    last=now
    return true
  }
  function finish(now,cost){
    if(from==null){from=now;return}
    count++;work+=cost
    if(now-from<1500)return
    const mean=(now-from)/count
    if(!limited&&mean>21&&slow>=count*.4){
      limited=true;due=now+1000/30
    }else if(limited){
      stable=mean<35&&work/count<12&&callbacks>=count*1.85?stable+1:0
      if(stable>=4){limited=false;stable=0}
    }
    from=now;count=work=slow=callbacks=0
  }
  return {draw,finish,reset,get limited(){return limited}}
}
