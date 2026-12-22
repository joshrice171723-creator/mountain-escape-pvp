import {INN} from './shop-sites.js'
import {WAYPOINTS} from './waypoints.js'

// Build one static, independently culled mesh per destination. The painted
// letters and crossed swords use the same vertex colors as the timberwork.
import * as THREE from 'three'
export function addInn(scene){
  let shell
  const timber=0x60351f,oak=0xa26132,iron=0x332634,brass=0xf1a837,cream=0xffedab
  const material=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide})
  const cube=new THREE.BoxGeometry().toNonIndexed()
  const point=new THREE.Vector3(),rgb=new THREE.Color()
  for(const [id,spot] of Object.entries(WAYPOINTS)){
    const p=[],c=[]
    function vertex(x,y,z){
      p.push(x,y,z)
      c.push(rgb.r,rgb.g,rgb.b)
    }
    function box(color,x,y,z,w,h,d,angle=0,pitch=0){
      rgb.set(color)
      const cos=Math.cos(angle),sin=Math.sin(angle),a=cube.attributes.position
      const cp=Math.cos(pitch),sp=Math.sin(pitch)
      for(let i=0;i<a.count;i++){
        point.fromBufferAttribute(a,i)
        const u=point.x*w,v=point.y*h,t=point.z*d
        vertex(x+u*cos-v*sin,y+(v*cos+u*sin)*cp-t*sp,z+t*cp+(v*cos+u*sin)*sp)
      }
    }
    function sign(x,y,z,field,arena=false){
      box(timber,x,y,z,1.62,.97,.165)
      box(brass,x,y,z,1.54,.891,.18)
      box(field,x,y,z,1.457,.791,.194)
      box(oak,x,y+.735,z,1.83,.128,.159)
      for(const k of [-1,1]){
        box(iron,x+k*.531,y+.551,z,.053,.31,.066)
        box(brass,x+k*.873,y+.735,z,.078,.179,.203)
        box(brass,x+k*.64,y,z,.097,.097,.204,Math.PI/4)
      }
      // Flat inlay on either face. Reverse the lettering on the back.
      for(const side of [-1,1]){
        function stroke(color,u,v,w,h,a=0,depth=.101){
          rgb.set(color)
          const cos=Math.cos(a),sin=Math.sin(a)
          for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
            vertex(x+side*(u+(i*w*cos-j*h*sin)/2),y+v+(i*w*sin+j*h*cos)/2,z+side*depth)
          }
        }
        if(arena){
          for(const k of [-1,1]){
            stroke(k<0?0xb6c8e4:0xfff6db,0,0,.091,.832,k*.807,k<0?.106:.115)
            stroke(brass,k*.201,-.194,.287,.064,k*.807,.125)
            stroke(brass,k*.324,-.31,.112,.103,k*.807,.128)
          }
        }else{
          stroke(cream,-.433,0,.086,.494)
          for(const k of [-1,1])stroke(cream,-.433,k*.22,.206,.065)
          for(const center of [-.095,.319]){
            for(const k of [-1,1])stroke(cream,center+k*.122,0,.078,.499)
            stroke(cream,center,0,.071,.507,.501)
          }
        }
      }
    }
    if(id==='town'){
      // The waypoint is on the doorstep, south of the timber lodge.
      for(let i=-6;i<=6;i++)box(i%2?oak:0x98552c,i*.46,.021,-3.45,.451,.08,4.4)
      box(brass,0,.067,-3.19,1.63,.02,3.95)
      box(0x173c78,0,.082,-3.19,1.5,.014,3.81)
      for(const k of [-1,1]){
        box(timber,k*2.12,.28,-4,1.22,.51,2.24)
        box(cream,k*2.12,.61,-4,1.18,.2,2.19)
        box(0x234881,k*2.12,.73,-3.7,1.2,.14,1.62)
        box(cream,k*2.12,.82,-4.79,.91,.24,.41)
        box(timber,k*2.94,.18,-3.45,.21,.36,4.4)
        box(timber,k*1.96,.18,-1.21,1.97,.36,.22)
      }
      box(timber,0,.18,-5.62,6,.36,.21)
      // Keep the low furnishings visible when the shell cuts away.
      const stone=0x887566,slate=0x564c49,navy=0x173c78
      for(const k of [-1,1]){
        for(const x of [1.63,2.61]){
          box(timber,k*x,.6,-5.09,.1,1.12,.12)
          box(brass,k*x,1.17,-5.09,.12,.09,.14)
        }
        box(oak,k*2.12,.86,-5.09,1.03,.36,.11)
        for(const z of [-3.15,-3.03])box(brass,k*2.12,.808,z,1.2,.016,.042)
        box(timber,k*2.12,.25,-2.22,1.04,.37,.54)
        box(oak,k*2.12,.47,-2.22,1.1,.1,.59)
        for(const x of [1.75,2.49])box(iron,k*x,.49,-2.22,.065,.085,.606)
        box(brass,k*2.12,.375,-1.94,.118,.145,.032)
        for(let j=0;j<6;j++)box(cream,k*.63,.094,-1.66-j*.6,.083,.009,.083)
      }
      // Recessed hearth at the end of the runner, with iron grate and coals.
      box(slate,0,.51,-5.43,1.47,1.02,.17)
      box(stone,0,.123,-5.28,1.63,.18,.58)
      for(const k of [-1,1])for(let j=0;j<3;j++)
        box(j%2?stone:0xa48d73,k*.625,.34+j*.271,-5.32,.268,.257,.36)
      box(oak,0,1.1,-5.32,1.64,.15,.49)
      for(let i=-3;i<=3;i++){
        const h=.29+.18*Math.cos(2*i)
        box(i%2?0xff802c:0xffca49,i*.118,.256+h/2,-5.256,.114,h,.121,i*.105)
        box(iron,i*.123,.317,-5.134,.024,.229,.031)
      }
      box(iron,0,.32,-5.118,.89,.046,.044)
      const start=p.length/3
      const plaster=0xf4d5ac
      for(const k of [-1,1]){
        box(plaster,k*2.91,1.91,-3.45,.2,3.82,4.4)
        box(plaster,k*1.97,1.91,-1.25,1.94,3.82,.2)
      }
      box(plaster,0,1.91,-5.59,6,3.82,.2)
      box(plaster,0,3.27,-1.25,2,1.1,.2)
      for(const x of [-2.94,-1,1,2.94])box(timber,x,2.22,-1.21,.2,3.35,.21)
      for(const y of [3.56,3.86])box(timber,0,y,-3.45,6.16,.19,4.62)
      for(const k of [-1,1]){
        box(iron,k*1.96,2.03,-1.18,1.39,1.56,.18)
        for(const i of [-1,1])for(const j of [-1,1])box(0xffbd55,k*1.96+i*.305,2.03+j*.347,-1.07,.52,.59,.06)
        box(timber,1.96*k,1.17,-1.13,1.66,.14,.45)
        // Painted shutters and short eave braces frame the lit windows.
        for(const side of [-1,1]){
          const x=k*1.96+side*.827
          box(0x173c78,x,2.03,-1.09,.235,1.49,.1)
          for(const y of [1.53,2.53])box(brass,x,y,-1.027,.232,.064,.036)
        }
        box(oak,k*1.34,3.22,-1.044,.93,.126,.146,k*.74)
        box(brass,k*1.04,2.96,-.952,.116,.116,.052,Math.PI/4)
        for(let j=0;j<7;j++)box([0x943e28,0xab4a2c,0xb85a37][j%3],0,5.53-j*.27,-3.45+k*(.2+j*.39),6.72,.17,.55,0,k*.606)
        box(timber,0,3.84,-3.45+k*2.74,6.86,.2,.2)
        for(let j=0;j<9;j++)box(oak,k*2.96,3.84+.19*j,-3.45,.16,.2,5.22-.58*j)
      }
      // Stone plinths, leaded lights and navy shutters wrap the side elevations.
      for(const k of [-1,1]){
        for(let row=0;row<3;row++){
          for(let j=0;j<4;j++)box((j+row)%2?stone:0xa38e76,k*(1.252+j*.49),.133+row*.263,-1.116,.478,.25,.18)
          for(let j=0;j<8;j++)box((j+row)%2?stone:0xa38e76,k*2.998,.133+row*.263,-1.52-j*.55,.156,.25,.536)
        }
        for(const z of [-1.36,-3.45,-5.49])box(timber,k*3.01,2.21,z,.17,2.92,.168)
        for(const z of [-2.42,-4.48]){
          box(timber,k*3.019,2.03,z,.14,1.6,1.29)
          for(const a of [-1,1]){
            box(navy,k*3.063,2.03,z+a*.785,.123,1.46,.243)
            for(const y of [1.54,2.52])box(brass,k*3.13,y,z+a*.785,.025,.05,.237)
            for(const b of [-1,1])box(0xffc052,k*3.094,2.03+b*.346,z+a*.282,.035,.595,.481)
          }
          box(oak,k*3.044,1.18,z,.31,.128,1.68)
        }
        for(const a of [-1,1])for(const b of [-1,1])
          for(const d of [-1,1])box(iron,k*1.96+a*.305,2.03+b*.347,-1.029,.028,.761,.026,d*.71)
        box(oak,k*1.96,1.03,-.958,1.47,.23,.34)
        for(let j=0;j<13;j++){
          const x=k*1.96+(j-6)*.103,y=1.235+.074*Math.sin(j*5)
          box(j%2?0x527328:0x759331,x,y-.075,-.826,.148,.186,.162,j*.8)
          box([0xfff2ce,0xc183e4,0xffc643][j%3],x,y,-.733,.092,.091,.068,j*.7)
        }
        // Brass-capped lanterns flank the open doorway.
        const x=k*1.015
        box(iron,x,2.54,-.926,.079,.075,.424)
        box(0xffcd5c,x,2.205,-.754,.182,.38,.19)
        for(const y of [1.983,2.427])box(iron,x,y,-.754,.264,.08,.261)
        for(const a of [-1,1])box(iron,x+a*.1,2.205,-.648,.022,.4,.022)
        box(brass,x,1.903,-.754,.079,.09,.079,Math.PI/4)
        // Staggered fired-clay seams lie just above the pitched tile courses.
        for(let j=0;j<7;j++)for(let i=-6;i<=6;i++)
          box(0x783421,i*.49+(j%2?.125:-.125),5.607-j*.27,-3.45+k*(.254+j*.39),.014,.012,.437,0,k*.606)
      }
      box(timber,0,5.66,-3.45,6.94,.21,.27)
      box(0x87705c,2.1,5.31,-4.32,.67,2.12,.78)
      box(0x58493f,2.1,6.38,-4.32,.87,.23,.97)
      box(timber,0,3.88,-.83,.16,.16,1.3)
      sign(0,3.15,-.36,0x173c78)
      shell={start}
    }else if(id==='mine'){
      // A bunk and lean-to continue the west stall under the same roof line.
      box(timber,-.738,.091,-2.251,2.362,.18,2.629)
      for(const k of [-1,1]){
        for(const dz of [-1.475,-3.031]){
          box(timber,-.738+k*1.053,1.22,dz,.146,2.441,.146)
          box(brass,-.738+k*1.053,.282,dz,.203,.13,.203)
        }
        for(let j=-2;j<=2;j++)box(j%2?0x2a6f69:0xffd999,-.738+j*.481,2.57,-2.25+k*.57,.483,.105,1.303,0,k*.44)
      }
      box(oak,-.738,2.89,-2.25,2.518,.124,.181)
      // Hem the striped shelter above the gathering waypoint.
      for(let j=-2;j<=2;j++){
        const x=-.738+j*.481
        box(j%2?0x205452:0xeeb757,x,2.21,-1.098,.479,.216,.054)
        box(cream,x,2.113,-1.062,.105,.105,.032,Math.PI/4)
      }
      box(oak,-.738,.355,-2.372,1.878,.34,1.07)
      box(0x368c7a,-.738,.61,-2.372,1.864,.201,1.056)
      box(cream,-1.354,.768,-2.372,.452,.143,.833)
      sign(-.738,1.557,-1.282,0x164c53)
    }else{
      // Keep the post off the direct approach to the ring.
      box(timber,-1.047,1.047,.55,.182,2.094,.181)
      box(iron,-1.047,.162,.55,.288,.323,.288)
      box(brass,-1.047,.344,.55,.249,.078,.244)
      sign(-1.047,1.37,.686,0x9d2025,true)
    }
    const geometry=new THREE.BufferGeometry()
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(p,3))
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(c,3))
    geometry.computeVertexNormals()
    const mesh=new THREE.Mesh(geometry,material)
    if(id==="town")shell.geometry=geometry
    mesh.name=spot.name
    mesh.position.set(spot.x,0,spot.z)
    if(id==="town"){
      mesh.scale.set(2,1.5,2)
      mesh.position.set(INN.cx,0,INN.cz+6.9)
    }
    mesh.castShadow=mesh.receiveShadow=true
    scene.add(mesh)
  }
  cube.dispose()
  return shell
}
