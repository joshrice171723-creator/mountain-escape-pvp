import * as T from 'three'

// Three prefilters this small panorama once. Weather changes only the gain.
function daylightMap(){
  const canvas=document.createElement('canvas')
  canvas.width=256;canvas.height=128
  const ctx=canvas.getContext('2d')
  const sky=ctx.createLinearGradient(0,0,0,128)
  for(const [offset,color] of [
    [0,'#365d9b'],[.34,'#95c3e9'],[.48,'#ffe5bb'],
    [.52,'#79838c'],[.68,'#414942'],[1,'#302b31']
  ])sky.addColorStop(offset,color)
  ctx.fillStyle=sky;ctx.fillRect(0,0,256,128)
  // Match the slant of the afternoon key at (-21,21,-12).
  const glow=ctx.createRadialGradient(21,35,3,21,35,21)
  glow.addColorStop(0,'#fff8dc');glow.addColorStop(1,'#ffdfac00')
  ctx.fillStyle=glow;ctx.fillRect(0,0,256,128)
  const map=new T.CanvasTexture(canvas)
  map.mapping=T.EquirectangularReflectionMapping
  map.colorSpace=T.SRGBColorSpace
  return map
}

export function daylight(scene,sun){
  const fog=new T.FogExp2(0xbcd1e3,.0062)
  scene.environment=daylightMap()
  return (outdoors,weather,trial,ambient,mine)=>{
    // Keep the same lights across portals to avoid recompiling materials.
    // Warm direct light and a cooler, quieter sky. Keep the same direction
    // across presets so the fallback contact shadows agree with the sun.
    const storm=weather==='Thunderstorm',rain=weather==='Rain'
    ambient.color.setHex(outdoors?(storm?0xbbc9eb:rain?0xc3d8f3:0xd2e1ff):mine?0x91caff:0xb5d1ff)
    ambient.groundColor.setHex(outdoors?0xaa917d:mine?0x51537b:0x785567)
    ambient.intensity=outdoors?(storm?1.34:rain?1.46:1.19):mine?1.19:1.04
    if(!outdoors){
      scene.environmentIntensity=mine?.095:.13
      sun.color.setHex(mine?0xffc381:0xffd4ab)
      sun.intensity=mine?2.6:2.77
      return
    }
    scene.fog=fog
    fog.color.setHex(storm?0x75869e:rain?0xa2b5cb:0xbfd9f1)
    fog.density=storm?.012:rain?.009:.0064
    scene.environmentIntensity=storm?.135:rain?.20:.265
    sun.color.setHex(weather==='Clear'?0xffe6bc:0xe9f0ff)
    sun.intensity=storm?1.20:rain?1.79:3.36
  }
}
