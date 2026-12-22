// Shared by live equipment and the arena.
export const rubyFire=`varying vec2 v;uniform float time;
      float hash(vec2 p){
        vec3 r=fract(p.xyx*vec3(.1031,.1030,.0973));
        r+=dot(r,r.yzx+33.33);
        return fract((r.x+r.y)*r.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
      }
      void main(){
        float x=2.*v.x-1.,y=v.y,t=time;
        vec2 p=vec2(x*4.6,y*5.4-t*.93);
        float n=noise(p)+.47*noise(p*2.5+vec2(t*.18,0.))-.73;
        float a=abs(x),side=sign(x);
        float fade=smoothstep(.074,.19,y)*(1.-smoothstep(.77,.975,y))*(1.-smoothstep(.80,1.,a));
        float heat=0.,hot=0.;
        for(int i=0;i<4;i++){
          float k=float(i),phase=k*2.41+side*1.38;
          float w=y*(8.5+k)-t*(1.6+.19*k)+phase;
          float flow=sin(w)+.42*sin(1.89*w+phase+t*.43);
          float strip=.095+.20*smoothstep(.10,.48,y)+.112*k+.112*flow+.082*n;
          float d=a-strip;
          float tongue=clamp(.53+.32*sin(11.*y-t*2.28+phase)+.44*n,0.,1.);
          float width=.014+.11*tongue*(1.-.63*y);
          float fire=exp(-abs(d)/(width*(d<0.?1.7:.58)));
          heat+=fire*tongue;
          hot+=exp(-abs(d-.009)/.016)*tongue*tongue;
        }
        float fog=exp(-5.*(a-.36)*(a-.36)-5.*(y-.41)*(y-.41));
        vec3 color=vec3(1.,.018,.046)*(heat*.73+.165*fog)+vec3(1.,.19,.075)*hot*.82;
        vec2 grid=vec2(x*11.+.53*sin(y*11.-t+x*5.),y*6.-t*1.18);
        float seed=hash(floor(grid));vec2 q=fract(grid)-.5;
        q.x+=q.y*(seed-.5)*.84;
        float ember=(1.-smoothstep(.018,.1,length(q*vec2(1.35,.84))))*step(.77,seed);
        color+=vec3(1.,.42,.12)*ember*1.75;
        // Leave the cape, hands and boots readable inside the flame rim.
        float rim=smoothstep(.24,.58,a);
        float crown=smoothstep(.70,.89,y);
        float exposure=mix(.12,1.,max(rim,.55*crown));
        gl_FragColor=vec4(color,fade*exposure);
      }`
