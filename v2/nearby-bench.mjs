import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const source=readFileSync(new URL('./view.js',import.meta.url),'utf8')
const eliteRange=32
const current=new Function('eliteRange',source.slice(source.indexOf('function frameActors('),source.indexOf('export class View {'))+';return frameActors')(eliteRange)
function original(g,h,observation,nearby){
    const warnings=g.rivals.filter(a=>a.warning)
    const eliteWarnings=g.rivals.filter(a=>a.eliteWarning)
    const vendors=g.area==='wild'?(g.innkeeper?[...g.townMerchants,g.innkeeper]:g.townMerchants):[g.merchant]
    const actors=[h,...vendors,...g.travelers,...(g.adventurers||[]),...g.rivals].filter(a=>{
      if(a.species&&a.hp<=0)return false
      if(a.boss)return observation?nearby(a):Math.hypot(a.x-h.x,a.z-h.z)<=44
      if(a.name==null||(!nearby(a)&&!(a.eliteTier&&Math.hypot(a.x-h.x,a.z-h.z)<=eliteRange)))return false
      if(a===h||a===g.merchant||a.id===g.targetId)return true
      const p=this.project(a,1)
      return p.visible&&p.x>=-100&&p.x<=this.w+100&&p.y>=-140&&p.y<=this.h+140
    });
    const target=g.rivals.find(a=>a.hp>0&&a.id===g.targetId)
    return {actors,warnings,eliteWarnings,target}
}
const view={w:900,h:600,project:a=>({visible:a.z>=0,x:a.x*10,y:a.z*10})}
const h={id:0,x:0,z:0,name:'hero',hp:10}
const make=id=>({id,x:id*17%211-105,z:id*19%197-98,hp:id%13,name:'actor',species:true,boss:id%97===0,eliteTier:id%7===0,warning:id%83===0,eliteWarning:id%41===0})
for(const count of [100,1000,5000]){
  const g={area:'wild',townMerchants:[make(-1)],innkeeper:make(-2),travelers:[make(-3)],adventurers:[make(-4)],rivals:Array.from({length:count},(_,i)=>make(i+1)),targetId:count}
  for(const observation of [null,{x:30,z:50}]){
    const nearby=a=>observation?Math.hypot(a.x-30,a.z-50)<=70:a.x*a.x+a.z*a.z<=529
    const before=()=>original.call(view,g,h,observation,nearby)
    const after=()=>current(view,g,h,observation,nearby)
    const {visibleRivals,...result}=after()
    assert.deepEqual(result,before())
    assert.deepEqual(visibleRivals,result.actors.filter(a=>g.rivals.includes(a)))
    const runs=Math.ceil(500000/count)
    function time(fn){
      let total=0
      const start=performance.now()
      for(let i=0;i<runs;i++)total+=fn().actors.length
      assert.equal(total,runs*result.actors.length)
      return (performance.now()-start)*1000/runs
    }
    time(before);time(after)
    const median=fn=>Array.from({length:5},()=>time(fn)).sort((a,b)=>a-b)[2]
    console.log({count,observation,beforeUs:median(before),afterUs:median(after)})
  }
}
