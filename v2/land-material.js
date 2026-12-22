import {DataTexture,RepeatWrapping,LinearFilter,LinearMipmapLinearFilter} from 'three'
import {OLD_NORTH,ICE_END,FIRE_MID,ICE_MID} from './north-land.js'

// Bake one repeatable field. Mipmaps remove fine grain as the camera pulls back.
// R and G hold broad and fine pigment. B and A hold chipped stone and its relief.
function landTile(){
  const size=256,data=new Uint8Array(size*size*4)
  let seed=8251
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const field=Float32Array.from({length:size*size},random)
  function noise(x,y,period){
    const u=x*period/size,v=y*period/size,i=Math.floor(u),j=Math.floor(v)
    const a=u-i,b=v-j,p=a*a*(3-2*a),q=b*b*(3-2*b)
    const l=i,r=(i+1)%period,t=j*size,s=(j+1)%period*size
    return (field[l+t]*(1-p)+field[r+t]*p)*(1-q)+(field[l+s]*(1-p)+field[r+s]*p)*q
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const k=4*(x+y*size),u=x/16,v=y/16
    let first=9,second=9,tone=0
    for(let j=Math.floor(v)-1;j<=Math.floor(v)+1;j++){
      for(let i=Math.floor(u)-1;i<=Math.floor(u)+1;i++){
        const id=(i&15)+16*(j&15)
        const dx=i+.15+.7*field[id]-u,dz=j+.15+.7*field[id+256]-v
        const d=dx*dx+dz*dz
        if(d<first){second=first;first=d;tone=field[id+512]}
        else if(d<second)second=d
      }
    }
    const edge=Math.min(1,5*(second-first))
    data[k]=255*(.6*noise(x,y,7)+.27*noise(x,y,17)+.13*noise(x,y,41))
    data[k+1]=255*(.46*noise(x,y,37)+.27*noise(x,y,83)+.27*random())
    data[k+2]=255*(.76*tone+.24*edge)
    data[k+3]=255*edge*(.27+.73*tone)
  }
  const tile=new DataTexture(data,size,size)
  tile.wrapS=tile.wrapT=RepeatWrapping
  tile.magFilter=LinearFilter
  tile.minFilter=LinearMipmapLinearFilter
  tile.generateMipmaps=true
  tile.needsUpdate=true
  return tile
}

const pigment=`
  #include <color_fragment>
  // Use the actual face slope, independent of camera orientation and mesh seams.
  vec3 landFace=normalize(cross(dFdx(naturalPos),dFdy(naturalPos)));
  float incline=1.-abs(landFace.y);
  float cliff=smoothstep(.16,.53,incline);
  vec2 landUV=naturalPos.xz+naturalPos.y*vec2(.48,.67);
  vec4 wash=texture2D(landField,landUV*.041);
  vec2 worn=landUV+.41*(wash.rg-.5);
  vec4 soil=texture2D(landField,worn*.283);
  vec4 grit=texture2D(landField,mat2(.8,.6,-.6,.8)*worn*.89);
  // Unfold steep faces across height to keep sediment layers continuous.
  vec2 section=vec2(dot(naturalPos.xz,vec2(.68,-.74)),naturalPos.y+.09*naturalPos.x+.04*naturalPos.z);
  vec4 strata=texture2D(landField,section*vec2(.054,.237)+.067*(wash.rg-.5));
  // Replace subpixel grain with larger world-space marks at grazing angles and wide zoom.
  float footprint=max(length(dFdx(naturalPos)),length(dFdy(naturalPos)));
  float broad=smoothstep(.012,.12,footprint);
  vec4 patches=texture2D(landField,mat2(.6,-.8,.8,.6)*landUV*.0097);
  float cover=patches.r-.5+.54*(wash.g-.5);
  float mottling=.52*broad*cover+wash.r-.5+.55*(soil.r-.5)+.19*(grit.g-.5);
  float grain=.46*broad*(wash.b-.5)+soil.g-.5+.55*(grit.g-.5);
  vec3 landBase=diffuseColor.rgb;
  // The terrain paint supplies biome boundaries, bank colors and trail margins.
  float turf=smoothstep(-.02,.11,landBase.g-landBase.r+.12*mottling)
            *smoothstep(.03,.14,landBase.g-landBase.b)*(1.-cliff);
  float warm=smoothstep(.03,.21,landBase.r-landBase.b);
  float arid=smoothstep(145.,265.,naturalPos.x+29.*mottling);
  float fen=(1.-smoothstep(2.,10.,naturalPos.y))*warm*(1.-arid);
  float crag=smoothstep(.09,.37,incline+.17*mottling);
  float talus=smoothstep(.035,.17,incline+.14*mottling)*(1.-cliff);
  float ice=smoothstep(.03,.14,landBase.b-landBase.r)*smoothstep(.23,.52,landBase.b);
  float north=smoothstep(858.,957.,-naturalPos.z+.84*naturalPos.y);
  float crest=smoothstep(59.,92.,naturalPos.y+11.*mottling)*(1.-arid*.74);
  // Broken snow line. Exposed shoulders shed snow before sheltered hollows.
  float drift=cover+.46*(wash.b-.5)+.33*(soil.r-.5);
  float frost=max(ice,max(smoothstep(.02,.96,north+.43*drift),crest*(.84+.15*cover)));
  float snowCover=frost*(1.-smoothstep(.12,.59,incline-.26*mottling-.16*drift));
  vec3 sod=mix(vec3(.058,.118,.033),vec3(.29,.36,.062),smoothstep(-.32,.31,mottling));
  vec3 dust=mix(vec3(.28,.113,.056),vec3(.64,.34,.136),smoothstep(-.31,.35,mottling));
  vec3 earth=mix(landBase,sod,.49*turf*(1.-arid));
  earth=mix(earth,dust,.34*max(arid*turf,warm)*(1.-fen));
  earth=mix(earth,vec3(.138,.078,.045),.49*fen);
  float ledge=strata.r-.5+.38*(strata.b-.5);
  vec3 mineral=mix(vec3(.14,.138,.155),vec3(.386,.153,.077),max(warm*.63,arid));
  mineral=mix(mineral,vec3(.13,.18,.25),frost);
  // Follow the folded section in world space, so the beds wrap around ridges.
  // Fade fine bedding at grazing angles. No new texture fetches.
  float bedPhase=section.y*.61+.52*wash.r+.21*strata.r+.08*soil.g;
  float bedEdge=abs(fract(bedPhase)-.5);
  float split=(1.-smoothstep(.014,.082,bedEdge))*(1.-smoothstep(.045,.36,footprint));
  float shelf=smoothstep(.22,.38,bedEdge)*(1.-broad*.64);
  float rubble=smoothstep(.32,.66,soil.a+.22*cover);
  mineral=mix(mineral,vec3(.39,.327,.246),.36*shelf*(1.-frost));
  mineral*=1.+.28*shelf-.44*split+.32*(strata.b-.5);
  earth=mix(earth,mineral,.82*crag);
  // Preserve the painted trail network. Pick out warm compacted soil against sod.
  float packed=smoothstep(.045,.185,landBase.r-landBase.g)
              *smoothstep(.026,.11,landBase.g-landBase.b)*(1.-crag)*(1.-.74*arid);
  earth=mix(earth,landBase*vec3(1.17,1.14,1.08),.76*packed);
  earth=mix(earth,mineral,.33*talus*rubble*(1.-packed));
  earth*=1.+turf*vec3(.46,.31,.13)*drift;
  earth*=1.+.33*mottling+.55*grain+.39*(grit.a-.38)*talus;
  earth*=1.+cliff*(.60*ledge+.18*(strata.a-.38));
  vec3 powder=mix(vec3(.43,.589,.75),vec3(.92,.957,.99),smoothstep(-.33,.33,mottling));
  diffuseColor.rgb=mix(earth,powder,.83*snowCover);
  // Wind-swept snow and pale, compacted ash trace the flat crossing roads.
  float trackDistance=min(min(abs(naturalPos.x),abs(abs(naturalPos.x)-210.)),
    min(abs(naturalPos.z - ${ICE_MID.toFixed(1)}),min(abs(naturalPos.z - ${ICE_END.toFixed(1)}),abs(naturalPos.z - ${FIRE_MID.toFixed(1)}))));
  float roadEdge=trackDistance+.78*mottling+.52*cover;
  float wheelWear=1.-smoothstep(.14,.58,abs(trackDistance+.17*mottling-1.36));
  float track=(1.-smoothstep(2.55,4.7,roadEdge))
              *smoothstep(0.,12.,${OLD_NORTH.toFixed(1)}-naturalPos.z);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.42,.53)*(1.04+.39*mottling+.25*grain-.32*wheelWear),.76*track);
  // In the north the same rock field supplies brittle plates, chipped rims
  // and ash. Explicit gradients keep the extra lookup inside the fire region.
  float fireDepth=${ICE_END.toFixed(1)}-naturalPos.z;
  vec2 faultUV=mat2(.88,.475,-.475,.88)*(naturalPos.xz+naturalPos.y*vec2(.31,.56)
               +1.47*(wash.rg-.5)+.17*(soil.rg-.5))*.0092;
  vec2 faultDx=dFdx(faultUV),faultDy=dFdy(faultUV);
  float fireBlend=smoothstep(0.,5.5,fireDepth+2.8*cover);
  if(fireDepth> -2.){
    vec4 plate=textureGrad(landField,faultUV,faultDx,faultDy);
    // The alpha channel encodes distance to the nearest fracture, scaled
    // by stone color. Recover the rim independently of the plate's albedo.
    float edge=plate.a/(.27+.94*plate.b);
    float crack=1.-smoothstep(.05,.39,edge);
    float core=1.-smoothstep(.0,.19,edge);
    float ash=smoothstep(.025,.44,cover+.12*(plate.r-.5))*(1.-cliff);
    float vents=smoothstep(-.12,.17,.63*(patches.g-.5)+.6*(plate.r-.5)+.38*(wash.r-.5));
    float crust=smoothstep(.18,.82,plate.b+.33*mottling);
    vec3 basalt=mix(vec3(.018,.013,.019),vec3(.088,.068,.074),crust);
    basalt=mix(basalt,landBase,.43);
    basalt=mix(basalt,vec3(.176,.137,.125),.67*ash);
    basalt=mix(basalt,vec3(.085,.033,.023),.38*vents);
    basalt*=1.+.46*mottling+.58*grain+.31*(soil.a-.38)+cliff*(.84*ledge+.26*(strata.a-.38));
    basalt=mix(basalt,vec3(.155,.104,.083)*(1.04+.41*mottling+.29*grain-.28*wheelWear),track*.78);
    float hot=vents*(1.-.73*ash)*(1.-.94*track);
    float ember=smoothstep(.76,.94,grit.g+.25*(soil.b-.5))*smoothstep(.46,.77,wash.g);
    vec3 glow=vec3(.31,.023,.003)*pow(max(0.,1.-edge),3.)
             +vec3(1.07,.094,.004)*crack+vec3(1.44,.56,.055)*core;
    totalEmissiveRadiance+=fireBlend*(hot*glow+vec3(1.84,.31,.018)*ember*(1.-track));
    diffuseColor.rgb=mix(diffuseColor.rgb,basalt*(1.-.82*crack*(1.-.82*track)),fireBlend);
  }
  // Keep slope masks outside derivatives. They already depend on the face derivatives.
  vec3 landHeight=vec3(.048*cover+.014*(soil.g-.5+.55*(grit.g-.5))+.009*(soil.r-.5),.009*grit.a,.088*ledge+.036*bedEdge);
  vec3 landWeight=mix(vec3(1.,talus,cliff)*(1.-.58*snowCover),
                      vec3(1.26,1.7,1.18*cliff),fireBlend);
`

const relief=`
  #include <normal_fragment_maps>
  vec3 landDx=dFdx(-vViewPosition),landDy=dFdy(-vViewPosition);
  vec3 landU=cross(landDy,normal),landV=cross(normal,landDx);
  float landDet=dot(landDx,landU);
  vec3 landGradient=landU*dot(landWeight,dFdx(landHeight))+landV*dot(landWeight,dFdy(landHeight));
  normal=normalize(normal-sign(landDet)*landGradient/max(abs(landDet),1.e-8));
`

// Pass a dedicated clone before applying propContacts. Keep the shared clipping
// planes on the caller's clone so orbit and camera cutaways continue to work.
export function finishLand(material){
  const tile=landTile()
  material.addEventListener('dispose',()=>tile.dispose())
  material.onBeforeCompile=shader=>{
    shader.uniforms.landField={value:tile}
    shader.vertexShader='varying vec3 naturalPos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      naturalPos=(modelMatrix*vec4(transformed,1.)).xyz;
      #include <project_vertex>
    `)
    shader.fragmentShader='varying vec3 naturalPos; uniform sampler2D landField;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',pigment)
      .replace('#include <normal_fragment_maps>',relief)
  }
  material.customProgramCacheKey=function(){return 'wilderness-ground-v4:'+this.onBeforeCompile.toString()}
  material.needsUpdate=true
  return material
}

