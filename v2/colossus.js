import {Color} from 'three'
import {relief} from './beast-relief.js'
import {paintBeast} from './beast-material.js'

const clan={
  pine:[0x133630,0x3b7261,0xe3b870,0x91f6bb],clay:[0x421b19,0x90371c,0xffbc69,0xff6427],
  scrub:[0x14234a,0x214978,0xf6bd44,0xffdd84],moor:[0x281839,0x61337c,0xca98db,0xfa8cfd],
  fire:[0x201825,0x553141,0xb46738,0xff6414],frost:[0x172941,0x306a8f,0xc0dbeb,0x6bf6ff]
}
const titles={
  'Basalt Knuckle':[0x211928,0x504251,0xe89951,0xff5923],
  'Grave Lantern':[0x141e2a,0x1c5150,0xa9d0b6,0x78ffd0],
  'The Ice Mason':clan.frost,'The Thunder Shepherd':[0x221c36,0x403769,0xffcb5e,0x93ebff],
  'The Thunder Shepherd Guard':[0x122540,0x264267,0xceaa5c,0x7ecbff]
}
export function finishColossus(g,m,key,a){
  const titan=key==='titan',ice=a.name==='Skyhold Warden'||key==='frostgiant',hot=a.biome==='fire'
  const [black,steel,metal,fire]=titan?(ice?clan.frost:clan.fire):titles[a.name]||clan[a.biome]||clan.scrub
  const {bone,sweep,plate,oval,finish}=relief(g)
  const {position:p,color:c,normal:n}=g.attributes,v=new Color(),rim=new Color(fire)
  for(let i=0;i<c.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    v.fromBufferAttribute(c,i)
    if(titan){
      const vein=ice?v.b>v.r*4.5&&v.g>.26:v.r>v.b*1.28
      v.multiplyScalar(vein?1.15:.58).lerp(rim,vein?.45:0)
    }else if(!ice){
      const dye=y<.325||Math.abs(x)>.19&&y<.52
      if(dye)v.lerp(new Color(black),.45)
      if(hot&&y>.3&&Math.sin(x*65+y*39+Math.cos(z*40))>.946)v.lerp(rim,.41)
    }
    v.multiplyScalar(.9+.22*n.getY(i)+.085*n.getZ(i))
    c.setXYZ(i,v.r,v.g,v.b)
  }
  if(titan){
    for(const s of [-1,1]){
      bone(0)
      plate(steel,black,s*.051,.904,.109,.123,.149,.045,s*.25,s*.31)
      oval(fire,s*.046,.882,.15,.036,.009,.011,s*.31)
      sweep([black,steel,metal],[[s*.064,.901,.064,.057],[s*.112,.956,.03,.04],[s*.145,.985,-.016,.019],[s*.165,1.012,-.068,.001]])
      for(let i=0;i<4;i++){
        const x=.117+i*.035,y=.656+i*.042
        plate(steel,black,s*x,y,.148-i*.013,.122,.191,.04,-s*.64,s*.33)
        sweep(fire,[[s*(x-.059),y-.025,.183-i*.013,.006],[s*x,y+.014,.192-i*.013,.006],[s*(x+.042),y+.019,.162-i*.013,.001]])
      }
      bone(s<0?5:6)
      for(let i=0;i<4;i++){
        const x=s*(.278+i*.042),y=.812-.028*i
        sweep([black,steel,ice?0xbafaff:0xec6932],[[x,y,-.013,.075],[x+s*.011,y+.067,-.028,.066],[x+s*.044,y+.152,-.063,.032],[x+s*.055,y+.206,-.1,.001]],6)
        plate(black,steel,x,y-.065,.127,.116,.158,.042,-s*.32,s*.44)
      }
      for(let i=0;i<3;i++){
        const x=s*(.335+i*.046)
        plate(steel,black,x,.462,.191,.093,.157,.036,s*.15,s*.24)
        sweep(fire,[[x,.513,.21,.005],[x+s*.014,.484,.226,.008],[x,.448,.232,.002]])
      }
    }
    bone(0)
    plate(black,steel,0,.743,.165,.184,.251,.046)
    plate(fire,black,0,.738,.202,.116,.187,.032)
    plate(ice?0xffffff:0xffdf70,fire,0,.751,.231,.053,.113,.011)
  }else{
    const skin=ice?0x8aacae:hot?0x8a3d27:0xb06846,beard=ice?0x8597aa:hot?0x371d24:0x53291e
    const z=ice?.137:.105
    bone(1)
    oval(skin,0,.833,z-.048,.104,.105,.084)
    oval(beard,0,.786,z-.011,.109,.089,.065)
    oval(black,0,.851,z+.021,.1,.036,.025)
    for(const s of [-1,1]){
      oval(fire,s*.042,.849,z+.043,.021,.0075,.005,s*.17)
      sweep([black,metal],[[s*.007,.862,z+.048,.01],[s*.059,.879,z+.039,.021],[s*.1,.888,z+.012,.006]])
      sweep(beard,[[s*.004,.815,z+.051,.017],[s*.052,.802,z+.049,.021],[s*.077,.788,z+.038,.009],[s*.103,.799,z+.022,.001]])
      for(let i=0;i<5;i++){
        const x=s*(.009+.02*i),d=z+.027-.006*i
        sweep([beard,ice?0xc9d9df:0x763c29,beard],[[x,.803,d,.024],[x*1.08,.761,d+.022,.021],[x*.91,.708+.007*i,d+.038,.015],[x*.69,.651+i*.018,d+.047,.001]],6)
      }
      sweep([steel,metal,black,metal],[[s*.067,.899,z-.035,.048],[s*.123,.934,z-.057,.042],[s*.149,.981,z-.108,.024],[s*.154,1.019,z-.162,.012],[s*.142,1.034,z-.183,.001]])
    }
    oval(skin,0,.833,z+.043,.024,.033,.022)
    plate(steel,metal,0,.928,z+.012,.196,.128,.037)
    plate(fire,black,0,.926,z+.047,.048,.062,.012)
    bone(0)
    for(let i=0;i<3;i++)plate(steel,metal,0,.552-i*.058,.19,.265-i*.023,.126,.021)
    plate(black,metal,0,.548,.209,.099,.14,.023)
    plate(fire,metal,0,.55,.23,.057,.081,.009)
    for(const s of [-1,1]){
      bone(s<0?2:3)
      const front=ice?(s<0?.062:.194):s<0?.182:.052
      for(let i=0;i<3;i++){
        const y=.715-.048*i,x=s*(.294+.01*i)
        plate(i===1?black:steel,metal,x,y,front-i*.015,.251-i*.031,.138,.027,-s*.15,s*.1)
        for(const j of [-1,1])oval(metal,x+j*.064,y+.011,front+.017-i*.015,.009,.009,.008,0,0,6)
      }
      plate(black,metal,s*.292,.722,front+.024,.086,.131,.014)
      plate(fire,steel,s*.292,.724,front+.039,.041,.084,.008)
    }
    if(!ice){
      for(const s of [-1,1]){
        bone(s<0?2:3)
        const x=s*.309,z=s<0?.123:-.019
        for(let j=0;j<3;j++){
          const y=.507-j*.051
          sweep([black,steel,metal],[[x,y-.036,z,.102,.107],[x,y,z,.126,.123],[x,y+.016,z,.127,.125],[x,y+.027,z,.116,.118]],12)
        }
      }
      bone(3)
      plate(steel,metal,.304,.124,.321,.188,.17,.012)
      plate(fire,black,.304,.124,.334,.082,.11,.011)
    }
  }
  const original=p.count
  finish(titan?'titan':'giant')
  if(titan){
    // Keep the raised core and the hand grooves inside the original strike plane.
    const pos=g.attributes.position
    for(let i=original;i<pos.count;i++){
      if(pos.getZ(i)>.13)pos.setZ(i,.13+(pos.getZ(i)-.13)*.57)
    }
  }
  m.roughness=titan?.72:.53;m.metalness=titan?.09:.17
  paintBeast(m,titan?'stone':'steel',titan?2.55:4.1,titan?1.21:.88)
}
