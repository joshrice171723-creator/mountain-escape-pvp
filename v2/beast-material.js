import {DataTexture,RepeatWrapping,LinearFilter,LinearMipmapLinearFilter,DoubleSide,Vector4} from 'three'

// One seamless RGBA relief atlas for all beasts. Each channel stores a
// different painted surface. Mipmaps fade the small marks at play distance.
let tile
function surfaces(){
  if(tile)return tile
  const N=256,data=new Uint8Array(N*N*4),tau=Math.PI*2
  const clamp=x=>Math.min(1,Math.max(0,x)),sq=x=>x*x
  const rand=(x,y)=>((Math.imul(x+41,4129973)^Math.imul(y+21,7182031))>>>0)%1973/1973
  for(let i=0;i<N*N;i++){
    const x=i%N/N,y=Math.floor(i/N)/N,u=x*tau,v=y*tau
    const grain=rand(i%N,i>>8)-.5
    const wash=.045*Math.sin(3*u+Math.cos(4*v))+.034*Math.sin(7*v+3*u)+.08*grain
    // Each row of scales overlaps the row below, with a pale lower lip.
    let scale=0
    for(let k=0;k<2;k++){
      const t=y*8+.07*Math.sin(u*2),row=Math.floor(t)+k
      const dx=((x*6+row*.5+.04*Math.cos(v*3)+10)%1)-.5
      const dy=t-row+.46-1.74*dx*dx
      if(dy>=0)scale=.36+.25*dy+.18*(1-2*Math.abs(dx))+.24*Math.exp(-sq((dy-.12)*13))-.27*Math.exp(-dy*29)
    }
    const strand=24*u+4*Math.sin(3*v+Math.sin(4*u))+2*Math.cos(v*5+u*8)
    const fur=.53+.12*Math.cos(strand)+.09*Math.cos(2*strand+5*v)+.14*Math.sin(9*u+2*Math.cos(v*3+u*2))+.08*Math.sin(37*u+7*v)
    let d1=5,d2=5
    const a=x*5+.15*Math.sin(v*3)+.036*Math.sin(u*7+v*9),b=y*5+.11*Math.sin(u*4)+.033*Math.sin(v*12)
    for(let j=Math.floor(b)-1;j<=Math.floor(b)+1;j++)for(let k=Math.floor(a)-1;k<=Math.floor(a)+1;k++){
      const p=(k+10)%5,q=(j+10)%5
      const d=sq(a-k-.12-.76*rand(p,q))+sq(b-j-.12-.76*rand(q+8,p))
      if(d<d1){d2=d1;d1=d}else if(d<d2)d2=d
    }
    const gap=Math.sqrt(d2)-Math.sqrt(d1)
    const rock=.59-.12*d1-.41*Math.exp(-gap*36)+.2*Math.exp(-sq((gap-.074)*22))
    const scuff=.54+.065*Math.sin(6*u+9*v)+.044*Math.cos(13*v-2*u)+.07*grain-.26*Math.pow(Math.max(0,Math.cos(6*u-11*v+Math.cos(2*v))),44)*Math.max(0,Math.sin(u*3+v))
    data[i*4]=255*clamp(scale+wash);data[i*4+1]=255*clamp(fur+wash)
    data[i*4+2]=255*clamp(rock+wash);data[i*4+3]=255*clamp(scuff+wash)
  }
  tile=new DataTexture(data,N,N)
  tile.wrapS=tile.wrapT=RepeatWrapping;tile.generateMipmaps=true
  tile.minFilter=LinearMipmapLinearFilter;tile.magFilter=LinearFilter;tile.needsUpdate=true
  return tile
}
const paints={
  scale:[1,0,0,0],fur:[0,.89,0,.11],stone:[0,0,.86,.14],steel:[0,0,.18,.82],
  shell:[.39,0,.16,.45],weave:[0,.38,0,.62],leather:[0,0,0,1]
}
export function paintBeast(material,kind,frequency,strength=1){
  material.side=DoubleSide
  material.flatShading=false
  material.customProgramCacheKey=()=> 'beast-relief-3'
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{beastTile:{value:surfaces()},inkMix:{value:new Vector4(...paints[kind])},
      inkRate:{value:frequency},inkDepth:{value:strength}})
    const vars='varying vec3 restPoint; varying vec3 restFace;\n'
    shader.vertexShader=vars+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n restPoint=position; restFace=normal;')
    shader.fragmentShader=vars+`
      uniform sampler2D beastTile;
      uniform vec4 inkMix;
      uniform float inkRate, inkDepth;
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 bp=restPoint*inkRate;
      vec3 axes=abs(restFace);
      axes*=axes; axes*=axes;
      axes/=max(0.0001,axes.x+axes.y+axes.z);
      vec4 reliefValue=texture2D(beastTile,bp.zy)*axes.x+
        texture2D(beastTile,bp.xz)*axes.y+texture2D(beastTile,bp.xy)*axes.z;
      float grain=(dot(inkMix,reliefValue)-.55)*inkDepth;
      diffuseColor.rgb*=clamp(1.+grain*1.86,.21,1.8);
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
      vec3 rx=cross(sy,normal),ry=cross(normal,sx);
      float det=dot(sx,rx);
      vec3 slope=dFdx(grain)*rx+dFdy(grain)*ry;
      normal=normalize(normal-.010*sign(det)*slope/max(abs(det)*inkRate,.0000001));
    `)
  }
  return material
}

// Preserve the player shader on shared equipment. Only the rival receives
// a second finish, including the portrait fill and the original metal bands.
const knightMetals=new WeakMap()
export function dressKnight(root){
  root.traverse(o=>{
    if(!o.isMesh||!o.material.isMeshStandardMaterial||o.material.userData.knightFinish)return
    const source=o.material
    if(!knightMetals.has(source)){
      const m=paintBeast(source.clone(),'steel',2.4,.67),apply=m.onBeforeCompile
      m.customProgramCacheKey=()=> 'knight-relief-'+source.customProgramCacheKey()
      m.onBeforeCompile=(shader,renderer)=>{source.onBeforeCompile(shader,renderer);apply(shader,renderer)}
      m.userData.knightFinish=true
      knightMetals.set(source,m)
    }
    o.material=knightMetals.get(source)
  })
}
