// Pleated pennants with an open eight-ray sun stitched above the pointed hem.
export function flags({face,box}) {
  for (const cx of [-16,16]) {
    const gold = 0xe4a542, light = 0xffcf67
    box(0x885325,cx,27.72,5.57,6.8,.38,.44)
    box(light,cx,27.88,5.77,6.8,.12,.14)
    for (const side of [-1,1]) {
      box(gold,cx+side*3.23,27.72,5.6,.39,.68,.67)
      box(0x264573,cx+side*1.88,27.55,5.73,.58,.87,.53)
    }
    const folds = [-2.8,-2.53,-2.23,-2.14,-1.36,0,1.36,2.14,2.23,2.53,2.8]
    const colors = [gold,0x102854,light,0x1c3972,0x244781,0x183566,0x23457c,light,0x102854,gold]
    const point = (x,h) => [cx+x,10+Math.abs(x)*1.14+h,5.81-.09*Math.abs(x)]
    for (let i=0;i<colors.length;i++) {
      const a=folds[i], b=folds[i+1]
      const top=x=>[cx+x,27.64,5.71-.09*Math.abs(x)]
      face(colors[i],point(a,1),point(b,1),top(b),top(a))
      for (const [lo,hi,c] of [[0,.52,gold],[.52,.86,0x102854],[.86,1,light]])
        face(i===0||i===9?gold:c,point(a,lo),point(b,lo),point(b,hi),point(a,hi))
    }
    const ray=(n,r,z)=>[cx+Math.cos(n*Math.PI/8)*r,20.25+Math.sin(n*Math.PI/8)*r*1.33,z]
    for (let i=0;i<16;i+=2) {
      const tip=ray(i,i%4?1.76:2.07,5.9), ridge=ray(i,.92,6.05)
      const a=ray(i-1,1.09,5.86), b=ray(i+1,1.09,5.86)
      face(light,a,tip,ridge)
      face(gold,ridge,tip,b)
      face(0xb5762e,a,ridge,ray(i,.7,5.84))
      face(gold,ray(i,.7,5.84),ridge,b)
    }
  }
}
