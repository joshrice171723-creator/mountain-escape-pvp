// Frostfields crest. The ridges meet the bezel at every second vertex.
export function sun({face}) {
  const point = (i,r,z) => [r*Math.cos(i*Math.PI/8),25+r*Math.sin(i*Math.PI/8),z]
  for(let i=0;i<16;i++){
    const a=point(i,1.8,i%2?5:5.26), b=point(i+1,1.8,i%2?5.26:5)
    const c=point(i,1.58,5.34), d=point(i+1,1.58,5.34)
    const tip=point(i+i%2,3.6,5)
    face(i%2?0xc58030:0xffcc66,tip,b,a)
    face(i<8?0xffda83:0xe4a445,a,b,d,c)
    face(0x112c47,c,d,[0,25,5.34])
    const edge=i%2?a:b, back=[edge[0],edge[1],4.74]
    face(0x845025,edge,tip,back)
    face(0x845025,back,tip,[tip[0],tip[1],4.74])
  }
  const gem=[[.91,25,5.37],[0,26.43,5.37],[-.91,25,5.37],[0,23.57,5.37]]
  const colors=[0x66bdeb,0xa4e7ff,0x3977a1,0x20517c]
  for(let i=0;i<4;i++)face(colors[i],gem[i],gem[(i+1)%4],[0,25,6.01])
}
