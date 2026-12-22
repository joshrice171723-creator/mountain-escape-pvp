import {chromium} from 'playwright-core'
import {build} from 'esbuild'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--disable-gpu']})
try{
  const page=await browser.newPage()
  for(const [globalName,path] of [['before','map-before.js'],['after','map.js']]){
    const bundle=await build({entryPoints:[path],bundle:true,format:'iife',globalName,write:false})
    await page.addScriptTag({content:bundle.outputFiles[0].text})
  }
  console.log(await page.evaluate(()=>{
    const hero={x:0,z:10,yaw:0},game={hero,rivals:[],visibleLoot:[],travelers:[],sameParty:()=>false,party:{territories:[]}}
    const draws=[before,after].map(api=>{
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=328
      return (read=false)=>{
        api.drawMap(canvas,game,{})
        if(read)return canvas.getContext('2d').getImageData(0,0,328,328).data
      }
    })
    let frames=0
    for(const [x,z] of [[0,10],[3,-50],[0,-990],[1250,-450],[0,10]]){
      Object.assign(hero,{x,z})
      for(let i=0;i<6;i++){
        hero.yaw=i*.3
        game.rivals=i%2?[{x:x+4,z,id:1,hp:5,player:true}]:[]
        game.visibleLoot=i===3?[{x,z:z+6}]:[]
        game.party.territories=i===4?[{x,z,radius:7,contested:true}]:[]
        game.fireKey=i%2
        const [a,b]=draws.map(draw=>draw(true))
        let count=0,max=0
        for(let k=0;k<a.length;k++)if(a[k]!==b[k]){count++;max=Math.max(max,Math.abs(a[k]-b[k]))}
        if(count)throw Error(JSON.stringify({x,z,i,count,max}))
        frames++
      }
    }
    function measure(draw,moving){
      const samples=[]
      for(let j=0;j<9;j++){
        hero.x=0
        draw();draw()
        const start=performance.now()
        for(let i=0;i<80;i++){
          if(moving)hero.x=i*.03
          hero.yaw+=.02
          draw(i===79)
        }
        samples.push((performance.now()-start)/80)
      }
      return samples.sort((a,b)=>a-b)[4]
    }
    return {frames,stationaryMs:draws.map(d=>measure(d,false)),movingMs:draws.map(d=>measure(d,true))}
  }))
}finally{await browser.close()}
