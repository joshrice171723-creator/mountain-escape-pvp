import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--mute-audio']})
try{
  const page=await browser.newPage({viewport:{width:1100,height:660}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(/Shader Error|VALIDATE_STATUS|GL_INVALID|WebGLProgram|failed to compile/i.test(m.text()))errors.push(m.text().slice(-500))})
  await page.goto(new URL('../../outputs/Riftmarch.html#test',import.meta.url).href,{timeout:90000})
  await page.waitForFunction(()=>window.testGame!=null)
  const result=await page.evaluate(()=>{
    const {view,game:g}=testGame,a=g.hero,b=g.rivals[0]
    g.rivals=[b];g.update=()=>{}
    Object.assign(a,{x:0,z:-48,style:'magic',armed:true,equipped:{weapon:'staff1'},autocast:true,bag:['rune'],cd:0,yaw:Math.PI/2})
    Object.assign(b,{x:10,z:-48,hp:100,maxHp:100,level:a.level})
    g.combatStats=()=>({speed:2,accuracy:1,minHit:15,maxHit:15,set:0})
    view.zoom=.65;view.pitch=.43
    g.events.length=0;g.fight(a,b,.05)
    const events=g.events.splice(0)
    const cast=events.find(e=>e.flight)
    view.update(.016,events)
    const fx=view.effects.find(f=>f.castId===cast.castId)
    const render=view.update.bind(view)
    testGame.renderStep=render
    view.update=()=>render(0,[])
    for(let i=0;i<5;i++)render(cast.flight/10,[])
    const trail=fx.obj.getObjectByName('Spell wake')
    testGame.advanceCast=()=>{
      b.x=8;b.z=-50
      g.tickStrikes(cast.flight)
      render(.075,g.events.splice(0))
      const hit=[b.hp,fx.impact.x,fx.impact.z,fx.obj.children[2].visible]
      render(.35,[])
      return [...hit,!view.effects.includes(fx),!fx.obj.parent]
    }
    return [b.hp,trail.visible,trail.material.uniforms.progress.value,fx.obj.children[2].visible]
  })
  assert.equal(result[0],100);assert(result[1]&&result[2]>.3&&result[2]<.6&&!result[3])
  await page.screenshot({path:'../magic-flight.png'})
  assert.deepEqual(await page.evaluate(()=>testGame.advanceCast()),[85,8,-50,true,true,true])
  for(const weapon of ['bow1','crossbow1','sword1','bow11','crossbow8','warhammer10']){
    const result=await page.evaluate(weapon=>{
      const {view,game:g,renderStep:render}=testGame,a=g.hero,b=g.rivals[0]
      const bow=weapon.includes('bow'),bolt=weapon.startsWith('crossbow')
      const special=!weapon.endsWith('1')||weapon==='bow11'
      g.testUnlock=true
      Object.assign(a,{armed:true,inactive:[],style:bow?'ranged':'melee',equipped:{weapon},cd:0,bag:bow?[bolt?'bolt':'arrow']:[],
        specialEnergy:100,specialQueued:special,specialWeapon:weapon})
      Object.assign(b,{x:bow?8:1,z:-48,hp:100,maxHp:100,level:a.level})
      g.fight(a,b,.05)
      const events=g.events.splice(0),cast=events.find(e=>e.flight)
      render(.01,events)
      const effect=view.effects.find(f=>f.castId===cast.castId)
      render(cast.flight*.65,[])
      const projectile=effect.obj.getObjectByName(bolt?'Crossbow bolt':'Fletched arrow')
      const inFlight=!bow||projectile?.parent.visible&&projectile.position.z>0&&projectile.position.z<b.x
      testGame.hitPhysical=()=>{
        g.tickStrikes(cast.flight)
        render(.065,g.events.splice(0))
        const impact=!!effect.impact&&b.hp<100
        render(.4,[])
        return impact&&!view.effects.includes(effect)&&!effect.obj.parent
      }
      return [!!inFlight,b.hp,!!cast.special,special]
    },weapon)
    assert.deepEqual(result,[true,100,result[3],result[3]],weapon)
    await page.screenshot({path:'../strike-'+weapon+'.png'})
    assert(await page.evaluate(()=>testGame.hitPhysical()),weapon)
  }
  assert.deepEqual(errors,[])
  console.log('Live renderer flight, impact and effect disposal passed',result)
}finally{await browser.close()}
