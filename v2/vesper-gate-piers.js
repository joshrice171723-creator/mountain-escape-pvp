// Local gate coordinates. Keep the banner bays recessed behind the crystal frames.
export function piers({face,box}){
  for(const s of [-1,1]){
    const block=(c,x,y,z,w,h,d)=>box(c,s*x,y,z,w,h,d)
    block(0x182f49,15,14,0,10,28,7)
    block(0x253f5b,11.95,13.7,3.9,3.9,27.4,.9)
    for(const x of [14.35,16,17.65,19.3]){
      block(0x274765,x,13.6,3.74,.78,27.2,.52)
    }
    // Stepped stone feet, bronze collars and projecting cornice.
    block(0x345472,15,1,.25,10,2,8.5)
    block(0x987045,15,2.14,.25,10,.28,8.55)
    block(0x101f34,15,27.45,.22,10,.7,8.55)
    block(0xd89b48,15,27.97,.28,10,.34,8.8)
    block(0x416989,15,28.8,.2,10,1.32,9)
    block(0x6895ae,15,29.56,.2,10,.2,9.1)
    for(const x of [11.8,18.2]){
      block(0x294c6b,x,30.33,.12,3.4,1.34,8.1)
      block(0xe5af58,x,25.8,4.55,2.38,.57,.7)
    }
    const point=(dx,y,z)=>[s*(11.85+dx),y,z]
    const kite=(w,h,z)=>[point(0,12+h,z),point(w,12,z),point(0,12-h,z),point(-w,12,z)]
    const rim=kite(1.83,11.85,4.59), socket=kite(1.54,10.28,4.67)
    const glass=kite(1.18,8.6,4.74), peak=point(-.22,12.8,5)
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      face([0xf9cd78,0xb67c38,0xd69840,0xf7bc5a][i],rim[i],rim[j],socket[j],socket[i])
      face(0x0c213a,socket[i],socket[j],glass[j],glass[i])
      face([0x74cbe0,0x377da3,0x57a5c2,0xa4eafa][i],glass[i],glass[j],peak)
    }
  }
}
