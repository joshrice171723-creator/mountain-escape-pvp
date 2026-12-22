import {paintedItem} from './painted-items.js'
import {iconColors} from './gear-colors.js'

const pixelCache = new Map()
export function icon(name) {
  if(name==='gold'&&paintedItem('Gold'))return paintedItem('Gold')
  name = ({defence:'shield', hitpoints:'heart', ranged:'bow', magic:'staff'})[name] || name
  if(pixelCache.has(name)) return pixelCache.get(name)
  const N=32, pix=Array(N*N).fill(''), put=(x,y,c)=>{if(x>=0&&y>=0&&x<N&&y<N)pix[y*N+x]=c}
  function poly(c,...pts){
    for(let y=0;y<N;y++){
      let xs=[]
      for(let i=0,j=pts.length-2;i<pts.length;j=i,i+=2){
        let a=pts[i+1],b=pts[j+1]
        if((a>y+.5)!=(b>y+.5)) xs.push(pts[i]+(pts[j]-pts[i])*(y+.5-a)/(b-a))
      }
      xs.sort((a,b)=>a-b)
      for(let i=0;i<xs.length;i+=2)for(let x=Math.round(xs[i]);x<Math.round(xs[i+1]);x++)put(x,y,c)
    }
  }
  function box(c,x,y,w,h){poly(c,x,y,x+w,y,x+w,y+h,x,y+h)}
  function oval(c,x,y,w,h){for(let j=-h;j<=h;j++)for(let i=-w;i<=w;i++)if(i*i/w/w+j*j/h/h<=1)put(x+i,y+j,c)}
  function line(c,d,...p){for(let i=2;i<p.length;i+=2){
    let x=p[i-2],y=p[i-1],u=p[i]-x,v=p[i+1]-y,n=Math.max(Math.abs(u),Math.abs(v),1)
    for(let j=0;j<=n;j++)box(c,Math.round(x+j*u/n)-Math.floor(d/2),Math.round(y+j*v/n)-Math.floor(d/2),d,d)
  }}
  function metal(m,x,y,w,h){oval(m+0,x,y,w,h);oval(m+2,x,y-1,w-1,h-1);oval(m+3,x-1,y-1,w-2,Math.max(1,h-2));box(m+4,x-1,y-2,2,1)}
  function spark(x,y){box('g4',x-2,y,5,1);box('g4',x,y-2,1,5);box('s4',x,y,1,1)}
  function gem(m,x,y,w,h){
    poly(m+0,x-w,y-2,x-w/2,y-h,x+w/2,y-h,x+w,y-2,x,y+h)
    poly(m+2,x-w,y-2,x-w/2,y-h,x+w/2,y-h,x+w,y-2,x,y+h-2)
    poly(m+1,x+w,y-2,x,y+h-1,x+w/3,y-2,x+w/2,y-h)
    poly(m+3,x-w,y-2,x-w/2,y-h,x,y-h,x-w/3,y-2,x,y+h-2)
    poly(m+4,x-w/3,y-2,x,y-h,x+w/3,y-2)
  }
  function sword(){
    line('b0',4,4,27,12,19);line('b2',2,4,27,12,19)
    for(let i=0;i<3;i++)line('b4',1,5+2*i,24-2*i,7+2*i,26-2*i)
    poly('s1',8,19,23,4,30,2,28,9,13,24)
    poly('s3',8,19,23,4,30,2,12,21)
    poly('s4',8,19,23,4,30,2,24,5,10,20)
    line('s2',1,13,21,27,7)
    line('g0',4,4,17,7,16,16,25,15,28);line('g2',3,4,16,7,16,16,25,15,27)
    line('g4',1,3,16,6,15,16,25)
    metal('g',11,21,3,3);box('b1',10,20,3,3);box('b4',10,20,2,1);metal('g',4,27,2,2)
  }
  const [shape,tint]=name.split(':')
  switch(shape){
    case 'party':
      for(const [x,y,c] of [[8,10,'r'],[24,10,'p'],[16,13,'b']]){
        oval(c+0,x,y+12,8,7);oval(c+2,x,y+12,7,6)
        line(c+4,1,x-6,y+11,x-3,y+8,x+3,y+8)
        oval('w0',x,y,6,7);oval('a2',x,y,5,6);oval('a4',x-1,y-1,4,4)
        line('w2',2,x-4,y-1,x-2,y-4,x+4,y-3)
      }break
    case 'crown':
      poly('g0',2,7,10,14,16,4,22,14,30,7,27,26,5,26)
      poly('g2',3,9,10,16,16,6,22,16,29,9,26,25,6,25)
      poly('g4',3,9,10,16,16,6,13,19,6,19)
      box('g1',5,21,22,5);box('g3',5,21,22,2)
      gem('r',16,17,5,6);metal('g',3,7,2,2);metal('g',29,7,2,2);spark(16,5);break
    case 'shortSword':
      line('w0',4,5,27,12,20);line('w3',2,5,27,12,20)
      poly('s1',9,17,21,5,28,4,27,11,15,23)
      poly('s3',9,17,21,5,28,4,12,20);line('s4',1,10,17,21,6,26,5)
      line('s2',1,14,20,25,9);line('g0',4,6,14,18,26);line('g3',2,6,14,18,26)
      metal('g',5,27,3,3);metal('b',12,20,3,3);break
    case 'dagger':
      line('w0',5,6,26,14,18);line('w3',2,6,26,14,18)
      poly('s1',10,17,27,5,22,16,16,23);poly('s3',10,17,27,5,13,20)
      line('s4',1,12,16,25,7);line('g0',4,8,15,17,24);line('g3',2,8,14,18,24)
      metal('g',5,27,3,3);gem('r',13,19,3,3);break
    case 'greataxe':
      line('w0',5,4,28,26,6);line('w3',2,4,28,26,6)
      poly('s1',4,13,8,5,18,1,22,9,31,14,27,24,19,28,20,17,15,12)
      poly('s3',4,13,8,5,18,1,15,9);poly('s3',19,28,27,24,31,14,23,18)
      line('s4',2,4,13,8,5,18,1);line('s4',2,19,28,27,24,31,14)
      metal('g',20,12,4,4);gem('r',20,12,3,3);metal('g',4,28,2,2);break
    case 'greatSword':
      line('w0',5,4,28,15,17);line('r2',2,4,28,15,17)
      for(let i=0;i<4;i++)line('g3',1,4+i*2,26-i*2,6+i*2,28-i*2)
      poly('s1',9,14,21,2,30,2,30,10,18,22);poly('s3',9,14,21,2,30,2,14,18)
      line('s4',2,11,14,22,3,27,3);line('s0',2,15,17,25,7)
      line('g0',4,5,12,6,9,22,25,19,26);line('g3',2,5,12,6,9,22,25,19,26)
      metal('g',14,17,4,4);gem('r',14,17,3,3);metal('g',4,28,2,2);break
    case 'medHelm':case 'fullHelm':
      oval('s0',16,15,13,12);oval('s2',15,14,11,10);oval('s3',12,11,6,5)
      box('s4',9,8,5,2);box('k',5,15,22,11)
      for(const x of [4,23]){box('s1',x,15,5,12);box('s3',x,16,2,9)}
      box('g1',3,13,26,3);box('g3',4,13,23,1);box('s2',14,14,4,9)
      if(shape==='fullHelm'){
        poly('s1',5,18,16,20,27,18,26,26,16,30,6,26)
        poly('s3',5,18,16,20,16,29,6,25)
        for(let x=9;x<=23;x+=3)box('s0',x,21,1,4)
        line('g2',2,16,4,16,14);gem('r',16,12,3,3)
      }break
    case 'plate':case 'chain':
      poly('s0',2,8,10,3,16,7,22,3,30,8,30,17,25,17,26,28,6,28,7,17,2,17)
      poly('s2',3,9,10,4,16,8,22,4,29,9,29,15,23,15,24,26,8,26,9,15,3,15)
      if(shape==='chain'){
        for(let y=9;y<26;y+=3)for(let x=(y<15?4:9)+y%2;x<(y<15?28:23);x+=3){
          box('s0',x,y,2,2);put(x,y,'s4')
        }
      }else{
        for(const x of [7,25])metal('s',x,10,6,5)
        poly('s1',7,10,16,12,25,10,23,19,16,23,9,19)
        poly('s3',7,10,16,12,16,22,9,18);line('s4',1,9,12,14,13)
        gem('r',16,14,3,4)
      }
      line('g2',2,10,4,16,8,22,4);box('w0',7,23,18,3);box('g3',14,23,5,3);break
    case 'legs':
      for(const x of [5,17]){
        poly('s0',x,5,x+10,5,x+10,28,x+1,28)
        box('s2',x+1,7,7,19);box('s4',x+2,9,2,16);metal('s',x+5,18,5,4)
        box('g2',x+1,25,9,2)
      }
      box('w0',5,3,22,5);box('w2',6,4,20,2);metal('g',16,6,4,3);break
    case 'cape':
      poly('s0',8,6,13,3,19,3,24,6,29,27,20,29,13,26,3,28)
      poly('s2',9,7,23,7,27,26,20,27,13,24,5,26)
      poly('s1',14,9,12,24,7,25);poly('s3',18,9,23,26,19,26)
      line('s4',1,10,8,6,24);line('g2',2,5,25,13,23,20,26,27,25)
      line('g3',2,9,6,16,9,23,6);gem('g',16,9,3,4);break
    case 'gloves':
      for(const x of [3,18]){
        box('s0',x,10,11,16);box('s2',x+1,11,9,12)
        for(let i=0;i<4;i++){
          const y=[7,4,5,8][i]
          box('s0',x+i*3,y,3,10);box('s3',x+i*3,y+1,2,7)
        }
        line('s1',4,x+9,20,x+12,14);box('s4',x+2,15,6,2)
        box('g1',x,22,12,6);box('g3',x,22,12,2);gem('r',x+6,25,2,2)
      }break
    case 'knife':
      line('w0',5,5,27,13,19);line('g3',2,4,26,12,18)
      poly('s1',10,16,17,9,28,5,24,15,16,22)
      poly('s4',10,16,17,9,28,5,15,18)
      line('b2',4,7,14,18,25);gem('b',13,19,4,4);break
    case 'hammer':
      line('w0',5,5,27,23,9);line('w3',2,4,26,22,8)
      poly('b0',8,9,16,1,31,16,23,24)
      poly('b2',8,8,16,1,30,15,22,22)
      line('s3',4,9,9,16,2);line('s2',4,22,22,29,15)
      gem('g',19,12,5,5);metal('g',5,27,3,3);break
    case 'bolt':
      line('s0',5,7,25,22,10)
      line('s3',2,7,24,22,9)
      poly('t1',2,28,3,21,11,14,10,21,18,20,10,28)
      line('t4',2,4,26,12,18)
      poly('s1',14,11,29,2,21,17,20,12)
      poly('s4',14,11,29,2,20,12)
      line('g3',2,14,13,18,17)
      break
    case 'crossbow':
      line('w0',7,6,26,22,10)
      line('w2',5,6,26,22,10)
      line('w4',2,5,25,20,10)
      line('a4',1,5,4,13,19,28,27)
      line('s0',5,5,4,14,5,22,10,27,18,28,27)
      line('s2',3,5,4,14,5,22,10,27,18,28,27)
      line('s4',1,5,3,14,4,23,9,28,18,29,27)
      line('g1',6,18,8,24,14)
      line('g3',3,18,8,24,14)
      line('k',3,12,20,25,7)
      line('a4',1,12,20,25,7)
      poly('s3',20,7,30,2,25,12,25,7)
      metal('s',12,20,3,3)
      break
    case 'arrow':
      for(const d of [-3,3]){
        line('w1',3,5+d,24+d,22+d,7+d)
        line('a3',1,5+d,23+d,22+d,6+d)
        poly('r1',2+d,26+d,3+d,20+d,9+d,14+d,8+d,22+d,15+d,21+d,9+d,27+d)
        line('r3',2,4+d,24+d,11+d,17+d)
        poly('s1',14+d,10+d,26+d,2+d,22+d,15+d,19+d,10+d)
        poly('s4',14+d,10+d,26+d,2+d,19+d,10+d)
      }
      break
    case 'rune':case 'fireRune':case 'voidRune':{
      const c={rune:'t',fireRune:'r',voidRune:'p'}[name]
      poly('s0',3,19,9,5,20,2,29,14,26,26,13,30,4,26)
      poly('s2',3,18,9,5,20,2,27,13,24,23,12,27,4,24)
      poly('s4',3,18,9,5,20,2,11,8)
      poly(c+0,6,18,11,8,19,5,25,13,22,21,13,25,7,23)
      const path={rune:[10,19,17,9,20,18,14,15,14,22],fireRune:[10,18,16,9,16,15,21,12,19,19,15,22,10,18],voidRune:[11,13,16,9,21,13,16,21,11,13,21,13]}[name]
      line(c+2,3,...path);line(c+4,1,...path)
      break
    }
    case 'spells':
      poly('w0',2,6,16,10,30,6,30,25,16,30,2,25)
      poly('a2',3,5,16,9,29,5,29,23,16,27,3,23)
      poly('a4',4,4,16,8,28,4,28,21,16,25,4,21)
      line('a1',2,16,9,16,24);line('g2',2,4,24,16,28,28,24)
      gem('p',16,15,9,10);spark(11,8);spark(23,17);break
    case 'loot':
      oval('w0',16,20,13,10);oval('a1',15,19,12,9);oval('a2',13,19,9,8)
      poly('a3',7,3,13,5,17,2,24,4,20,11,12,11)
      line('w1',4,10,10,21,10);line('g3',1,10,9,21,9)
      metal('g',22,23,7,6);spark(24,19);break
    case 'attack': sword();for(let i=0;i<32;i++)pix.splice(i*32,32,...pix.slice(i*32,i*32+32).reverse());line('k',7,9,22,19,12)
    case 'sword': sword();break
    case 'bow':
      line('a3',1,3,5,5,26,26,28)
      line('w0',4,3,5,13,6,21,10,25,17,27,28)
      line('g2',3,3,4,13,5,21,9,26,17,28,28)
      line('g4',1,3,3,13,4,21,8,27,17,29,28)
      line('k',5,18,8,23,13);line('a2',3,18,8,23,13)
      line('k',3,4,27,26,5);line('a3',1,4,27,26,5)
      poly('s3',19,7,30,1,25,12,24,7);poly('s1',24,7,30,1,25,12)
      poly('r2',3,28,3,22,8,17,8,23,14,23,9,28);line('g4',1,3,28,11,20);break
    case 'staff':
      line('w0',4,4,28,10,20,13,19,19,11,18,6,22,3)
      line('w3',2,3,28,9,20,12,19,18,11,17,6,22,3)
      line('g2',3,16,11,21,15,27,13,29,9);line('g4',1,16,10,21,14,27,12)
      gem('p',24,7,6,6);metal('g',15,16,2,2);spark(21,4);spark(27,19);break
    case 'squareShield':
      box('g1',3,2,26,28);box('g3',4,3,24,25);box('b1',6,5,20,21)
      box('b3',7,6,9,19);box('g2',14,5,4,21);box('g2',6,13,20,4)
      for(const x of [7,25])for(const y of [6,24])metal('g',x,y,2,2)
      metal('s',16,15,5,5);break
    case 'roundShield':
      oval('g1',16,16,15,15);oval('g3',16,15,14,14);oval('b1',16,15,12,12)
      oval('b3',15,14,10,10);oval('b2',17,16,9,9)
      for(const [x,y] of [[6,15],[26,15],[16,5],[16,25]])metal('g',x,y,2,2)
      metal('g',16,15,6,6);metal('s',16,15,4,4);break
    case 'shield':
      poly('g0',2,7,16,2,30,7,28,19,24,25,16,31,8,25,4,19)
      poly('g3',2,6,16,1,30,6,27,19,23,24,16,29,9,24,5,19)
      poly('g2',16,2,30,6,27,19,23,24,16,29)
      poly('b0',5,8,16,4,27,8,25,18,21,23,16,26,10,22,7,17)
      poly('b2',6,9,16,5,16,25,9,18);poly('b1',16,5,26,9,23,18,16,25)
      line('g4',1,3,6,15,2);poly('g3',16,6,18,12,24,13,18,15,16,24,14,15,8,13,14,12)
      metal('g',16,13,3,3);box('s4',15,11,2,2);break
    case 'armor':
      poly('b0',2,7,9,3,16,8,23,3,30,7,29,15,25,17,24,28,16,30,8,28,7,17,2,15)
      for(let i=0;i<2;i++){
        poly('s1',1,11,4,5,10,3,13,7,8,15,1,14)
        poly('s3',2,10,5,5,10,4,7,9);line('g3',2,2,13,8,12)
        poly('s2',7,16,11,5,17,9,17,22,10,20);poly('s3',8,15,12,8,16,10,14,16,9,17)
        line('s4',1,9,14,12,9,14,10);line('g2',2,11,5,16,8)
        line('b2',2,9,22,16,24);line('g3',2,9,26,16,28)
        for(let j=0;j<32;j++)pix.splice(j*32,32,...pix.slice(j*32,j*32+32).reverse())
      }
      metal('g',16,23,3,3);box('b2',15,22,3,3);break
    case 'wood':
      for(const [x,y] of [[4,16],[14,20],[8,10]]){
        poly('w1',x,y,x+10,y-8,x+17,y-3,x+7,y+6)
        line('w3',2,x+3,y+1,x+12,y-6)
        oval('w1',x+4,y+3,5,5);oval('w4',x+4,y+3,4,4);oval('w2',x+4,y+3,2,2)
      }break
    case 'ore':
      poly('x1',2,23,7,11,14,5,24,7,30,21,21,28,8,28)
      poly('s3',7,11,14,5,24,7,18,14,9,18)
      poly('x2',9,18,18,14,21,28,8,27)
      line('g3',3,6,21,12,18,15,12,23,10);line('g2',2,17,13,22,18,26,18);break
    case 'bar':
      poly('s1',1,21,5,13,21,5,28,10,31,18,11,28)
      poly('s4',5,13,21,5,28,10,11,18)
      poly('s2',11,18,28,10,31,18,11,28)
      line('c3',1,11,18,28,10);break
    case 'rawFish':
      poly('t0',2,19,10,20,14,9,24,5,30,8,29,15,20,22,12,23,9,30,6,25,1,26)
      poly('t2',10,20,15,10,24,6,29,9,22,14,12,22)
      line('t4',2,13,21,22,17,28,13);oval('s4',25,10,2,2);put(25,10,'k');break
    case 'meat':case 'steak':
      oval('w0',16,17,14,11);oval('w4',16,16,13,10);oval(name==='meat'?'r2':'w2',16,16,11,8)
      oval('s4',21,14,4,3);oval('w2',21,14,2,1)
      for(let j=0;j<3;j++)line('w1',1,6+j*3,14,10+j*3,20);break
    case 'food':
      // Roast trout, with a forked tail and three diagonal cuts.
      poly('w1',3,21,7,9,12,10,14,3,21,7,30,5,31,13,25,19,19,23,12,24,6,30,6,25,1,25)
      poly('a2',3,20,8,12,18,7,29,6,29,13,23,19,13,22,9,21,7,24,3,24)
      poly('a4',7,18,13,12,28,7,24,14,15,19,10,20)
      poly('w3',7,14,12,9,22,7,13,14,7,20)
      for(let i=0;i<3;i++){
        line('w1',2,9+i*4,14-i*2,13+i*4,19-i*2)
        line('a3',1,8+i*4,15-i*2,12+i*4,20-i*2)
      }
      line('w1',1,21,8,22,14,25,16);oval('g4',26,10,2,2);put(26,10,'k')
      line('a2',1,6,22,2,23);line('a2',1,8,24,7,28);break
    case 'helm':case 'portrait':
      if(name==='portrait'){
        poly('b0',0,32,0,26,9,21,22,21,32,29,32,32);poly('b2',0,31,4,25,15,22,10,32)
        poly('s1',1,32,4,27,11,25,17,29,18,32);line('s3',2,3,31,6,28,11,27,14,29);line('g2',2,15,28,19,31,28,28)
        poly('b1',1,15,2,6,7,1,16,1,20,4,20,10,15,10,12,6,7,7)
        poly('b3',1,14,3,5,8,1,15,1,18,4,10,3,5,7);line('b4',1,5,4,9,2,13,2)
        line('s4',1,7,3,9,2,12,2);line('b2',1,3,13,5,8,9,6)
      }
      poly('s0',6,23,6,13,9,7,15,5,22,6,27,11,28,23,23,29,14,27)
      poly('s2',7,18,7,12,11,7,18,5,24,8,27,14,14,18)
      poly('s3',11,14,13,8,18,6,23,8,25,13);line('s4',2,14,11,16,8,19,8)
      line('g1',3,20,6,23,10,23,15);line('g4',1,19,6,22,10,22,14)
      poly('k',10,14,23,13,28,13,28,20,12,21)
      line('g2',2,9,14,22,13,27,13);line('g4',1,10,13,22,12,26,12)
      poly('s1',12,17,23,19,29,16,28,23,23,28,13,24)
      poly('s3',13,17,23,19,23,27,14,23);poly('s2',23,19,29,16,27,23,23,27)
      line('s4',1,13,17,22,19,28,16)
      for(let i=0;i<3;i++)box('s0',16+i*2,20+i%2,1,3)
      line('g2',1,12,24,23,28,27,24);metal('g',10,17,3,3);box('b1',9,16,3,3);box('b4',9,16,2,1)
      if(name==='helm')line('b2',3,9,8,13,4,19,3,21,5)
      break
    case 'potion':
      oval('s1',16,19,10,11);oval('s3',16,18,9,10);box('s2',12,5,8,9)
      oval('r0',16,20,8,8);oval('r2',15,20,7,6);box('s3',9,12,14,4);oval('r3',16,16,7,2)
      box('w2',12,2,8,5);box('a2',13,2,5,3);box('g1',10,6,12,4);box('g3',10,6,12,2)
      line('s4',2,10,20,11,16,13,14);box('r4',15,23,2,2);break
    case 'ring':
      metal('g',15,18,11,11);oval('k',15,18,7,7);oval('',15,18,6,6);gem('r',16,8,8,6);spark(23,5);break
    case 'hatchet':case 'axe':
      line('w1',5,5,27,24,5);line('w3',2,4,27,23,5)
      poly('s1',10,5,14,2,20,7,27,10,30,17,26,24,18,25,19,18,15,12)
      poly('s3',15,6,26,11,28,17,24,21,21,21,22,16);line('s4',2,18,24,25,22,29,16)
      metal('g',20,10,4,4);break
    case 'smallBones':case 'largeBones':case 'giantBones':case 'colossalBones':case 'wyrmBones':{
      const size=['smallBones','largeBones','giantBones','colossalBones','wyrmBones'].indexOf(name)
      const r=[2,3,4,5,5][size],pad=[9,6,6,6,6][size],tip=31-pad
      const bone=(x,y,X,Y)=>{
        line('a1',r*2+2,x,y,X,Y);line('a3',r*2,x,y,X,Y);line('a4',r-1,x-1,y-1,X-1,Y-1)
        for(const [u,v] of [[x,y],[X,Y]])for(const d of [-2,2]){
          oval('a2',u+d,v-d,r,r);oval('a4',u+d,v-d-1,r-1,r-1)
        }
      }
      if(size===3)bone(7,24,24,7)
      bone(pad,pad,tip,tip)
      if(size>=2){line('g1',5,12,19,19,12);line('g3',2,12,18,18,12)}
      if(size===4){poly('r2',4,13,3,23,11,18,18,11,23,3,13,4);gem('r',15,15,5,5)}
      break
    }
    case 'bones':
      for(const x of [6,25]){
        line('a2',5,x,7,31-x,24);line('a4',3,x,7,31-x,24)
        for(const y of [7,24]){oval('a4',x-2,y,3,3);oval('a4',x+1,y+2,3,3)}
      }
      break
    case 'skull':
      for(let x of [4,27]){line('a3',4,x,13,31-x,27);for(let y of [13,27]){oval('a4',x,y-1,2,2);oval('a4',x,y+1,2,2)}}
      oval('k',16,12,12,11);oval('s2',16,12,11,10);oval('s4',15,11,10,9);box('s3',10,18,12,7)
      for(let x of [11,21])oval('k',x,14,4,4)
      poly('k',16,16,19,21,13,21);for(let x of [12,15,18])box('k',x,22,1,3);break
    case 'gold':
      for(const [x,y,n] of [[18,21,4],[9,25,2],[22,27,2]])for(let i=0;i<n;i++){
        const j=y-4*i
        oval('g0',x,j,8,4);box('g1',x-7,j-2,15,4);box('g2',x-6,j,11,3)
        box('g4',x-4,j,2,3);box('g3',x+2,j,2,3);oval('g3',x,j-2,7,2)
        oval('g2',x,j-2,4,1);box('g4',x-4,j-4,6,1)
      }spark(24,5);break
    case 'xp':gem('t',16,16,14,13);spark(7,7);break
    case 'heart':
      oval('r0',10,12,8,8);oval('r0',22,12,8,8);poly('r0',2,14,30,14,16,30)
      oval('r2',10,11,7,7);oval('r2',21,11,7,7);poly('r2',3,13,28,13,15,27)
      poly('r1',4,16,14,21,24,17,29,12,28,17,16,29)
      line('r3',3,5,14,5,10,9,6,12,6);line('s4',2,7,11,9,8,11,8);box('r4',20,7,4,2);break
    case 'bank':
      box('w0',2,10,28,17);box('w2',3,11,26,14)
      for(let y of [17,21,25]){box('w1',3,y,26,1);box('w3',3,y+1,25,1)}
      poly('w1',2,15,2,9,6,5,26,5,30,9,30,15)
      box('w3',5,7,22,3);box('a3',7,7,16,1)
      for(let x of [5,23]){box('g0',x-1,6,5,21);box('g2',x,6,3,20);box('g4',x,7,2,4);box('g3',x,16,1,9);box('w0',x+1,22,1,1)}
      box('k',2,13,28,3);box('g3',2,13,28,1);box('g1',2,15,28,1)
      box('g0',11,12,10,9);box('g3',12,12,8,8);box('g4',12,12,8,2)
      box('k',14,14,4,3);box('k',15,17,2,2);box('g2',3,26,26,1);spark(7,7);break
    case 'bag':
      oval('w1',16,7,7,6);oval('',16,7,4,3);box('w0',5,9,22,20);box('w1',2,16,28,11)
      box('w2',7,10,18,17);box('w3',8,21,16,5);box('w0',5,7,22,11)
      poly('w3',5,7,27,7,26,14,16,18,6,14);line('a3',1,6,8,25,8)
      for(const x of [6,23]){
        box('g1',x,8,3,7);box('g3',x,8,2,6);box('g4',x,8,2,2)
        box('g2',x,19,3,7);box('g4',x,19,2,2)
      }
      box('w1',13,7,6,16);box('g1',11,13,10,9);box('g3',12,13,8,7)
      box('g4',12,13,8,2);box('w0',14,15,4,3);box('g4',15,15,2,2);break
    case 'skills':
      for(let i=0;i<3;i++){let m=['r','b','v'][i],x=3+i*9,y=20-i*6;box(m+0,x,y,7,29-y);box(m+2,x,y,6,27-y);box(m+4,x,y,6,2);box(m+3,x,y,2,27-y)}
      line('g3',3,3,15,10,10,13,11,21,4);poly('g4',14,3,24,2,22,11);break
    case 'shop':case 'home':
      box('w1',5,11,22,18);box('a3',7,13,18,14);box('w0',9,16,14,10)
      if(name==='shop'){
        box('w3',3,23,26,6);box('g3',3,23,26,2);metal('g',12,20,3,2);oval('r2',19,20,3,2)
        for(let i=0;i<5;i++){let x=1+i*6,m=i%2?'a':'r';poly(m+2,6+i*4,4,10+i*4,4,x+6,13,x,13);oval(m+3,x+3,13,3,3)}
        box('g3',5,3,22,2)
      }else{
        box('w2',21,4,5,10);box('a3',21,4,5,2);poly('r1',1,16,16,2,31,16)
        poly('r2',2,15,16,2,29,15);line('r3',2,2,15,16,3,29,15)
        line('g3',1,3,13,15,2,18,4);box('r0',2,15,28,2)
        box('a3',7,17,18,10);box('w0',12,18,8,11);box('g3',13,19,6,9)
        box('g4',14,20,4,7);box('w2',7,26,5,2);box('w2',20,26,5,2)
      }break
    case 'prayer':
      for(let i=0;i<12;i++){let a=i*Math.PI/6;line('g3',2,16,16,Math.round(16+13*Math.cos(a)),Math.round(16+13*Math.sin(a)))}
      metal('g',16,16,9,9);oval('g4',16,16,5,5);spark(15,15);break
    case 'strength':
      box('b1',8,14,17,15);box('g3',7,24,19,4);box('s1',6,9,21,12)
      for(let i=0;i<4;i++){let x=5+i*6,y=4+Math.abs(i-1)*2;box('s0',x,y,6,11);box('s2',x,y,5,9);box('s4',x,y,4,3);box('s1',x,y+5,5,1)}
      line('s0',7,7,18,15,14);line('s3',5,7,17,15,13);metal('g',16,25,3,3);break
    case 'map':case 'scroll':
      poly('a2',8,4,29,4,24,27,3,27);poly('a3',9,4,27,4,22,26,4,26)
      for(let i=0;i<2;i++){let x=i?2:6,y=i?24:3;box('a1',x,y,23,5);box('a4',x,y,22,3);oval('w1',x+21,y+2,2,2);put(x+21,y+2,'a3')}
      if(name==='map'){line('v1',2,8,20,13,12,17,16,20,13);line('r1',2,16,15,22,21);line('r1',2,22,15,16,21)}
      else{for(let i=0;i<4;i++)box('w2',11-i,10+3*i,12-i,1);metal('r',21,21,4,4)}break
    case 'boots':
      for(let x of [1,13]){poly('w0',x,5,x+12,5,x+10,19,x+17,23,x+17,28,x+1,28);box('w2',x+2,7,7,17);box('w3',x,5,12,5);box('g3',x+1,16,10,3);box('w3',x+5,22,9,3);box('a3',x+2,6,8,1)}break
    default:return ''
  }
  if(tint){
    const bands={potion:'r',sword:'s',staff:'pw',bow:'grw',crossbow:'s',armor:'sb',helm:'sb',shield:'b',hammer:'b',knife:'bs',
      dagger:'s',shortSword:'s',greatSword:'s',greataxe:'s',hatchet:'s',squareShield:'b',roundShield:'b',medHelm:'s',fullHelm:'s',plate:'s',chain:'s',legs:'s',boots:'wa',gloves:'s',cape:'s'}
    for(let i=0;i<pix.length;i++){
      if(pix[i] && bands[shape]?.includes(pix[i][0]))pix[i]=tint+pix[i][1]
    }
    if(shape==='armor')gem(tint,16,14,5,5)
    if(shape==='helm')gem(tint,16,7,4,4)
    if(shape==='shield')gem(tint,16,14,5,6)
  }
  const runs={}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    let i=y*N+x,c=pix[i]
    if(!c && ((x&&pix[i-1])||(x<31&&pix[i+1])||pix[i-N]||pix[i+N]))c='k'
    if(!c)continue
    let start=x
    while(x<31&&pix[y*N+x+1]===c)x++
    const w=x-start+1
    runs[c]=(runs[c]||'')+'M'+start+' '+y+'h'+w+'v1h-'+w+'z'
  }
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" shape-rendering="crispEdges" aria-hidden="true">'+Object.entries(runs).map(([c,d])=>'<path fill="#'+iconColors[c[0]][c[1]||0]+'" d="'+d+'"/>').join('')+'</svg>'
  pixelCache.set(name,svg)
  return svg
}

