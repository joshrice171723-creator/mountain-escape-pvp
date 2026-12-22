import {buildBalanceLog} from './pond-log.js'
// River surfaces belong to the shared channel renderer. All survey points use X,Z,Y.
export function buildWater(d, kit) {
  const {ponds, crossings} = d.survey.construction.water;
  const {triangle, box, beam, rock} = kit;
  const oak = [0x976438,0xa4774c,0x835734,0xae8050];
  const shale = [0x797976,0x8d8980,0x737777,0x969183];
  function quad(a,b,c,e,color) {
    triangle(a,b,c,color);
    triangle(a,c,e,color);
  }

  const frost=['Pale Watch','Cold Barrow','Icefall','Rime Peaks'].includes(d.district);
  const fen=d.district==='Dusk Fen';
  const water=frost ? [0x255578,0x4889a6,0x5196af,0x9ddce5,0xb9e5e9]
    : fen ? [0x314d50,0x456666,0x426363,0x799778,0x698b75]
    : [0x195d7d,0x267e94,0x297f96,0x65b6b1,0x56adae];
  function pond(p) {
    const {x,z,water_Y:y,width_X:w,depth_Z:h,clip_min_Z:cut=-Infinity,clip_max_Z:south=Infinity} = p;
    const count = Math.max(28,Math.ceil(Math.max(w,h)*1.8));
    const phase = (x+z)*.13;
    function point(i,r) {
      const angle = phase-i*2*Math.PI/count;
      return [x+w*.5*r*Math.cos(angle), y, Math.min(south,Math.max(cut,z+h*.5*r*Math.sin(angle)))];
    }
    let inner=point(0,.54), shelf=point(0,.84), rim=point(0,1);
    for (let i=1;i<=count;i++) {
      const a=point(i,.54+.03*Math.sin(i*6*Math.PI/count));
      const b=point(i,.84+.024*Math.sin(i*10*Math.PI/count));
      const c=point(i,1);
      triangle([x,y,z],inner,a,water[0]);
      quad(inner,shelf,b,a,water[i%4===1?1:2]);
      quad(shelf,rim,c,b,water[i%5===1?3:4]);
      inner=a; shelf=b; rim=c;
      if (i%6!==1 || c[2]<cut+.42 || c[2]>south-.42) continue;
      // Leave the landing sills and the surveyed bank route free.
      if (p.points_XZY && (Math.abs(c[0]-x)<2 || Math.abs(c[2]-z)<2)) continue;
      const size=.13+.09*(1+Math.sin(i+x));
      rock(c[0],y+.04,c[2],size*1.3,size,size*.93,shale[i%4]);
      if (frost) {
        rock(c[0],y+size*.73,c[2],size*1.17,size*.54,size*.88,0xcfe3e8);
      } else if (i%12===1 || fen) {
        for (let j=-1;j<=1;j++) {
          const u=c[0]+j*.071;
          beam([u,y-.13,c[2]],[u+j*.1,y+.46+j*.09,c[2]+.08],.023,0x948849);
        }
      }
    }
    if (p.shortcut_id) buildBalanceLog(p.points_XZY,beam);
  }

  function crossing({name,points_XZY:[left,[x,z,y],[u],right],width,channel_X:channel,bed_Y:bed,crossing_type:type}) {
    const length=u-x, mid=(x+u)/2;
    // The town forecourt is flat. Carry both timber approaches down to its surface.
    if(name==='Town exit'){
      for(const [edge,[bank,,base]] of [[x,left],[u,right]]){
        const point=(t,side)=>[edge+(bank-edge)*t,y+(base-y)*t,z+side*width/2]
        for(let i=0;i<9;i++){
          const a=point(i/9,-1),b=point(i/9,1),c=point((i+1)/9,1),d=point((i+1)/9,-1)
          const color=oak[i%4]
          if(bank<edge){triangle(a,c,b,color);triangle(a,d,c,color)}
          else{triangle(a,b,c,color);triangle(a,c,d,color)}
        }
        for(const side of [-1,1])beam([edge,y-.12,z+side*1.3],[bank,base-.12,z+side*1.3],.1,0x583722)
      }
    }
    const stone=type==='Stone', ford=type==='Ford', logs=type==='Log';
    if(type==='Rocks'){
      // Northern retreat has touching dressed crowns, unlike the M04 artwork.
      const cols=Math.ceil(length/1.18), span=length/cols;
      for(let i=0;i<cols;i++) for(let j=0;j<3;j++){
        const X=x+span*(i+.5), Z=z+width*((j+.5)/3-.5);
        const h=y-bed+.16;
        rock(X,y-h/2-.14,Z,span*.68,h*.54,width*.22,shale[(i+j)%4]);
        box(X,y-.135,Z,span,.27,width/3,(i+j)%3===0?0xabbcc3:0x8f9fa5);
      }
      return;
    }
    if(type==='Fortified'){
      const count=Math.ceil(length/.8);
      for(let i=0;i<count;i++){
        box(x+(i+.5)*length/count,y-.2,z,length/count,.4,width,shale[i%4]);
      }
      for(const sign of [-1,1]){
        const end=mid+sign*(channel/2+.52);
        box(end,(bed+y-.54)/2,z,1.04,y-bed-.26,width+.18,0x655e54);
        // Stagger the two towers on opposite banks, clear of all landing pads.
        const v=z+sign*(width/2+2.03), X=mid+sign*(channel/2+1.5);
        const base=Math.min(kit.ground(X,v)??bed,bed)-.3, h=y+4.32;
        box(X,(base+h)/2,v,2.15,h-base,2.15,0x675e56);
        for(let j=0;j<8;j++)for(const side of [-1,1]){
          box(X+side*.97,y+.245+j*.49,v,.28,.47,2.23,shale[(j+1)%4]);
          box(X,y+.245+j*.49,v+side*.97,1.68,.47,.29,shale[j%4]);
        }
        box(X,h,v,2.38,.34,2.38,0x96856c);
        for(const a of [-1,1])for(const b of [-1,1])
          box(X+a*.81,h+.43,v+b*.81,.71,.65,.71,0x817467);
        box(X,y+2.38,v-sign*1.13,.64,1.67,.068,0x27282d);
        for(const a of [-1,1]) box(X+a*.19,y+2.38,v-sign*1.18,.054,1.72,.058,0xb59458);
        const side=z+sign*(width/2+.12);
        for(let j=0;j<=6;j++) box(x+j*length/6,y+.39,side,.19,1.24,.19,0x684329);
        for(const h of [.42,.94]) box(mid,y+h,side,length,.109,.146,0x8d5f38);
      }
      return;
    }
    if (ford || stone) {
      const rows=ford?5:3, cols=Math.ceil(length/(ford ? .62 : 1.42));
      const depth=ford ? .17 : .35;
      for (let i=0;i<cols;i++) for (let j=0;j<rows;j++) {
        box(x+(i+.5)*length/cols,y-depth/2,z+width*((j+.5)/rows-.5),
          length/cols,depth,width/rows,shale[(i+3*j)%4]);
      }
      if (ford) {
        // Low marker stones outside the flooded apron reveal the two banks.
        for (const end of [x,u]) for (const sign of [-1,1]) {
          rock(end,y+.095,z+sign*(width/2+.38),.25,.27,.23,0xa59a7e);
        }
        return;
      }
    } else if (logs) {
      const count=Math.ceil(width/.45);
      for (let i=0;i<count;i++) {
        const v=z+width*((i+.5)/count-.5);
        box(mid,y-.12,v,length,.24,width/count,oak[i%4]);
        beam([x,y-.17,v],[u,y-.17,v],.13,0x684126);
      }
    } else {
      const count=Math.ceil(length/.36);
      for (let i=0;i<count;i++) box(x+(i+.5)*length/count,y-.065,z,length/count,.13,width,oak[i%4]);
      for (const s of [-1,0,1]) box(mid,y-.255,z+s*(width/2-.18),length,.25,.25,0x583722);
    }
    const underside=y-(stone ? .35 : logs ? .3 : .38);
    for (const sign of [-1,1]) {
      const end=mid+sign*(channel/2+.45);
      const height=underside-bed+.28;
      if (stone) {
        for (let i=0;i<4;i++) box(end,underside-height*(i+.5)/4,z,.9,height/4,width+.18,shale[i]);
      } else {
        box(end,underside-.125,z,.48,.25,width+.15,0x68442d);
        for (const side of [-1,1]) {
          const v=z+side*(width/2-.22);
          box(end,underside-(height+.25)/2,v,.34,height-.25,.34,0x52392a);
          box(end,underside-.35,v,.365,.11,.365,0xb49864);
        }
      }
    }
  }

  ponds.forEach(pond);
  // Old Cairns uses separate stepping stones, with open water between them.
  for (const span of crossings) if (span.crossing_type!=='Rocks' || d.district!=='Old Cairns') crossing(span);
}

