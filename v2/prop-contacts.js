import * as T from 'three'

// Bake once in world space. The terrain shader follows the actual surface,
// including paths and slopes, without separate geometry or depth offsets.
export function propContacts(){
  const marks=[]
  function mark(x,z,r){marks.push({x,z,r})}
  function apply(surface){
    if(!marks.length)return
    let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
    for(const {x,z,r} of marks){
      left=Math.min(left,x-r-2);right=Math.max(right,x+r+2)
      top=Math.min(top,z-r-2);bottom=Math.max(bottom,z+r+2)
    }
    const size=2048,sx=size/(right-left),sz=size/(bottom-top)
    const pixels=new Uint8Array(size*size)
    for(const {x,z,r} of marks){
      const cx=(x-left)*sx,cz=(z-top)*sz,rx=r*sx,rz=r*sz
      for(let j=Math.floor(cz-rz);j<cz+rz;j++){
        for(let i=Math.floor(cx-rx);i<cx+rx;i++){
          const d=Math.hypot((i+.5-cx)/rx,(j+.5-cz)/rz)
          const t=Math.min(1,Math.max(0,(1-d)/.8))
          const k=j*size+i
          pixels[k]=Math.max(pixels[k],Math.round(255*t*t*(3-2*t)))
        }
      }
    }
    marks.length=0
    const mask=new T.DataTexture(pixels,size,size,T.RedFormat)
    mask.magFilter=T.LinearFilter
    mask.minFilter=T.LinearMipmapLinearFilter
    mask.generateMipmaps=true
    mask.needsUpdate=true
    surface.addEventListener('dispose',()=>mask.dispose())
    const compile=surface.onBeforeCompile
    surface.onBeforeCompile=function(shader,renderer){
      compile.call(this,shader,renderer)
      shader.uniforms.propMask={value:mask}
      shader.uniforms.propBounds={value:new T.Vector4(left,top,sx/size,sz/size)}
      shader.fragmentShader='uniform sampler2D propMask; uniform vec4 propBounds;\n'+
        shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          vec2 contactUV=(naturalPos.xz-propBounds.xy)*propBounds.zw;
          float contact=texture2D(propMask,contactUV).r;
          diffuseColor.rgb*=1.-.32*contact*(1.-smoothstep(.06,.35,abs(naturalPos.y)));
        `)
    }
  }
  return {mark,apply}
}
