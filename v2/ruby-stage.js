import {rubyFire} from './ruby-fire.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'

// Keep reflection capture and the shadow pass exclusive to the Dragonsteel studio.
export function rubyStage(T,renderer,scene,hall,sky,key,rim){
  const light=new T.DirectionalLight(0xff5932,2.1)
  light.position.set(-3,2,-5)
  const original=[sky,key,rim].map(l=>[l.color.clone(),l.intensity])
  let reflection,active=false
  const glow=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{time:{value:0}},
    vertexShader:`varying vec2 v;
      void main(){
        v=uv;
        vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);
        c.xy+=position.xy*vec2(3.2,3.85);
        gl_Position=projectionMatrix*c;
      }`,
    fragmentShader:rubyFire
  }))
  // A soft contact shadow and reflected fire on the stone under the character.
  const pool=new T.Mesh(new T.PlaneGeometry(2.65,2.2),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{fire:{value:1}},
    vertexShader:`varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v; uniform float fire;void main(){
      vec2 p=(v-.5)*2.;
      float d=length(p);
      float shade=exp(-6.*d*d);
      float ring=exp(-18.*pow(abs(d-.52),2.))*fire;
      gl_FragColor=vec4(mix(vec3(.005,.002,.008),vec3(.99,.085,.022),ring*.59),
          .93*shade+.44*ring);
    }`
  }))
  pool.rotation.x=-Math.PI/2
  glow.frustumCulled=false
  const floor=new T.Mesh(new T.CylinderGeometry(3.06,3.1,.11,64),new T.MeshStandardMaterial({color:0x271827,roughness:.64}))
  floor.position.y=-.062;floor.receiveShadow=true
  function set(on,model){
    if(!on&&!active)return
    active=on
    hall.visible=!on
    renderer.shadowMap.enabled=on
    key.castShadow=on
    if(!on){
      pool.removeFromParent();floor.removeFromParent();light.removeFromParent();glow.removeFromParent()
      scene.environment=null
      ;[sky,key,rim].forEach((l,i)=>{l.color.copy(original[i][0]);l.intensity=original[i][1]})
      return
    }
    if(!reflection){
      const env=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer)
      reflection=pmrem.fromScene(env,.04,.1,50,{size:64})
      env.dispose();pmrem.dispose()
    }
    scene.environment=reflection.texture;scene.environmentIntensity=.26
    scene.background.setHex(0x271725)
    scene.add(light,glow,floor,pool)
    key.shadow.mapSize.set(1024,1024)
    Object.assign(key.shadow.camera,{left:-3.1,right:3.1,top:3.1,bottom:-3.1,near:3,far:18})
    key.shadow.camera.updateProjectionMatrix()
    key.shadow.normalBias=.009;key.shadow.bias=-.0003
    sky.intensity=.53;key.intensity=2.56
    rim.color.setHex(0xffc498);rim.intensity=2.35
    hall.traverse(o=>{if(o.isMesh)o.receiveShadow=true})
    model.root.traverse(o=>{
      if(o.isMesh&&!o.material?.transparent)o.castShadow=o.receiveShadow=true
    })
  }
  function frame(time,root){
    const aura=root.getObjectByName('Armor aura')
    glow.visible=this.flames&&!!aura?.visible
    if(aura)aura.visible=false
    glow.material.uniforms.time.value=time
    glow.position.set(root.position.x,1.30,-.78)
    pool.position.set(root.position.x,-.001,0)
    pool.material.uniforms.fire.value=glow.visible?1:0
  }
  return {set,frame,flames:true}
}
