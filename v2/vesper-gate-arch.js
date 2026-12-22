// The spring line and pointed crown follow the Frostfields door profile.
export function arch({face,box}) {
  const stone=[0x365778,0x426688,0x3a6081,0x325575];
  // Cross section from the recessed reveal to the outer stone return.
  const profile=[
    [0,1.3,0x10223b],[0,3.25,0xe6ab4e],[.062,3.5,0xffdb85],
    [.095,3.5,0x1d405e],[.18,3.85,0x70bed5],[.235,3.95,0x19314f],
    [.36,3.95,0x102640],[.43,4.42,0xad753a],[.47,4.58,0xf6c675],
    [.51,4.58,0x264562],[.57,4.8,null],[.89,4.8,0x6899b4],
    [1,4.48,0x203952],[1,1.3]
  ];
  for(const side of [-1,1]){
    // Parameterize by height for a finely sampled vertical tangent at the jamb.
    function point(t,[r,z]){
      const u=Math.max(0,t);
      return [side*(6.46+3.02*r)*(1-Math.pow(u,1/.61)),
        8.5+(t<0?t*8.5:u*(10.06+2.44*r)),z];
    }
    const cuts=[-1,-.67,-.33,0];
    for(let i=1;i<=16;i++) cuts.push(i/16);
    for(let i=1;i<cuts.length;i++){
      const a=cuts[i-1],b=cuts[i];
      for(let j=0;j<profile.length-1;j++){
        const p=profile[j],q=profile[j+1];
        const color=p[2]??stone[(i<4?i:Math.floor(i/2))%4];
        face(color,point(a,p),point(a,q),point(b,q),point(b,p));
      }
      if(i<4 || i%2===1){
        const end=a+(i<4?.023:.009);
        const inner=[.52,4.81],outer=[.91,4.81];
        face(i%4===3?0xe8b65e:0x203952,point(a,inner),point(a,outer),
          point(end,outer),point(end,inner));
      }
    }
    // Raised sapphire lozenges set into alternating arch stones.
    for(const t of [-.84,-.5,-.16,.18,.43,.68,.86]){
      const dt=t<0?.096:.048
      const kite=(w,h,z)=>[point(t-h,[.72,z]),point(t,[.72+w,z]),
        point(t+h,[.72,z]),point(t,[.72-w,z])]
      const rim=kite(.15,dt,4.86),stone=kite(.096,dt*.68,4.94)
      for(let i=0;i<4;i++){
        const j=(i+1)%4
        face(i<2?0xbf813b:0xffda83,rim[i],rim[j],stone[j],stone[i])
        face([0x164576,0x338fe2,0xc4faff,0x65dfff][i],stone[i],stone[j],point(t,[.72,5.12]))
      }
    }
    for(const [y,h,c] of [[.48,.96,0x1f3956],[1.05,.18,0xd99d4c],[1.27,.26,0x547c99],
      [8.27,.34,0x213b56],[8.53,.18,0xedb966],[8.78,.32,0x547c99]]){
      box(c,side*8.1,y,3.21,2.98,h,3.34);
    }
  }
}
