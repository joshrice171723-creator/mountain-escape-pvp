import {WILD_HALF} from './navigation.js'

// The bezel and north pin share a single transparent stamp. Cut the brass
// facets once at backing resolution, never in the moving marker loop.
let bezel,north
function rose(c,r){
  c.save()
  for(const step of [1,0])for(let i=step;i<8;i+=2){
    c.save();c.rotate(i*Math.PI/4)
    const h=step?r*.62:i===0?r:r*.87,w=step?r*.12:r*.23
    c.beginPath();c.moveTo(0,-h);c.lineTo(w,0);c.lineTo(-w,0);c.closePath()
    c.fillStyle=i===0?'#a52f22':'#85532e';c.fill()
    c.lineWidth=.9;c.strokeStyle='#29170f';c.stroke()
    c.beginPath();c.moveTo(0,-h);c.lineTo(0,0);c.lineTo(-w,0);c.closePath()
    c.fillStyle=i===0?'#ff7961':'#ffe3a5';c.fill()
    c.restore()
  }
  c.restore()
}
function stamp(full){
  const canvas=document.createElement('canvas'),w=full?48:164
  canvas.width=canvas.height=w*2
  const c=canvas.getContext('2d')
  c.scale(2,2)
  // Vary the grain under the glass without adding a per-frame layer.
  if(!full){
    const grain=c.createImageData(328,328)
    let seed=826
    for(let i=0;i<grain.data.length;i+=4){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      const x=i/4%328-164,y=Math.floor(i/1312)-164
      if(x*x+y*y>19600)continue
      const light=seed&32768
      grain.data[i]=light?255:54;grain.data[i+1]=light?231:26;grain.data[i+2]=light?171:11
      grain.data[i+3]=seed>>>27
    }
    c.putImageData(grain,0,0)
  }
  function brass(r){
    const g=c.createLinearGradient(-r*.42,-r,r*.6,r)
    ;['#fff2be','#dc9a50','#754126','#f8c275','#905731','#3e2117','#cb8c44'].forEach((v,i)=>g.addColorStop(i/6,v))
    return g
  }
  function ring(r,color,width=1){
    c.beginPath();c.arc(0,0,r,0,Math.PI*2)
    c.strokeStyle=color;c.lineWidth=width;c.stroke()
  }
  function disc(r,color){
    c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fillStyle=color;c.fill()
  }
  if(!full){
    c.translate(82,82)
    const metal=brass(82)
    ring(75.75,'#21120c',12.5)
    ring(77.5,metal,6.4)
    ring(76,'#4a291c',4.9)
    ring(72,metal,2.3)
    ring(80.4,'#ffe0a286',.8)
    for(let i=0;i<72;i++){
      c.save();c.rotate(i*Math.PI/36)
      c.lineWidth=i%3?.85:1.6;c.strokeStyle=i%3?'#c18d54':'#ffdfa0'
      c.beginPath();c.moveTo(0,-78);c.lineTo(0,i%3?-76.6:-74.6);c.stroke()
      if(i%9===0){
        c.translate(0,-76)
        disc(4.1,'#25130d');disc(3.3,brass(3));disc(1.8,i%18?'#5a321c':'#176e6c')
        c.translate(-.55,-.8);disc(.8,'#fff5c4')
      }
      c.restore()
    }
    c.translate(0,-66)
  }else c.translate(24,19)
  disc(15,'#20110b');disc(13.9,brass(14));disc(11.9,'#322014')
  c.translate(0,17);rose(c,full?12:9);disc(2.3,'#462419');disc(1.4,'#ffda80')
  c.textAlign='center';c.fillStyle='#fff2c2';c.font='bold 15px Georgia,serif'
  c.fillText('N',0,-12)
  return canvas
}
export function compass(c,full){
  if(full)c.drawImage(north??=stamp(true),561,1,48,48)
  else c.drawImage(bezel??=stamp(false),0,0,164,164)
}

// The marks on the unused south margins are printed on the overview only.
// At higher zoom, the scale and orientation remain exact.
export function chartMargins(c,{s,w,X}){
  const left=X(-WILD_HALF),right=w-X(WILD_HALF),x=left*.5,y=w-63
  c.save()
  c.lineWidth=.9;c.strokeStyle='#623714a8';c.strokeRect(4,4,w-8,w-8)
  c.strokeStyle='#fff1b376';c.strokeRect(5,5,w-10,w-10)
  c.translate(x,y)
  const r=Math.min(34,left*.27)
  c.strokeStyle='#774522ad'
  for(const d of [r*.7,r*.77,r]){
    c.beginPath();c.arc(0,0,d,0,2*Math.PI);c.stroke()
  }
  c.fillStyle='#57331e';c.font='bold 12px Georgia,serif'
  c.textAlign='center'
  for(let i=0;i<32;i++){
    c.save();c.rotate(i*Math.PI/16);c.fillRect(-.6,-r,1.2,i%4?3:7);c.restore()
  }
  rose(c,r*1.14)
  c.beginPath();c.arc(0,0,3.5,0,Math.PI*2);c.fill()
  c.fillText('N',0,-r-5);c.fillText('S',0,r+14)
  c.fillText('W',-r-11,4);c.fillText('E',r+11,4)
  c.restore()
  c.save();c.translate(w-right/2,y+13)
  const length=s*200
  c.fillStyle='#492812';c.font='bold 13px Georgia,serif';c.textAlign='center'
  c.fillText('200 units',0,-6)
  c.fillRect(-length/2-1,0,length+2,6)
  c.fillStyle='#ffefb9';c.fillRect(-length/2,1,length/2,4)
  c.restore()
}

// Group notes by bank, then push adjacent titles apart. Only ink moves.
// The survey projection, centres of the markers and hit boxes stay fixed.
export function chartNotes(c,{X,w}){
  const sides=[[],[]]
  return {
    add(title,x,y,kind='place'){
      if(x>=0&&x<=w&&y>=0&&y<=w)sides[Number(x>X(0))].push({title,x,y,kind})
    },
    print(){
      c.save();c.textBaseline='middle'
      for(const [side,notes] of sides.entries()){
        const sign=side?1:-1,edge=X(sign*WILD_HALF)+sign*(side?31:24)
        const outer=side?w-9:9,limit=Math.abs(edge-outer)-5
        const gap=Math.min(23,400/Math.max(1,notes.length-1))
        notes.sort((a,b)=>a.y-b.y)
        let cursor=side?48:17
        for(const note of notes){note.row=Math.max(cursor,note.y);cursor=note.row+gap}
        cursor=452
        for(let i=notes.length-1;i>=0;i--){
          const n=notes[i];n.row=Math.min(cursor,n.row);cursor=n.row-gap
        }
        for(const {title,x,y,row,kind} of notes){
          const color=kind==='mine'?'#79400f':kind==='gate'?'#143c4a':'#462311'
          c.beginPath();c.moveTo(x+sign*6,y);c.lineTo(edge-sign*15,row);c.lineTo(edge,row)
          c.strokeStyle='#361b13a8';c.lineWidth=1.8;c.stroke()
          c.strokeStyle='#ffebbcba';c.lineWidth=.85;c.stroke()
          c.fillStyle=color;c.fillRect(edge-1.5,row-1.5,3,3)
          c.font=kind==='place'?'bold 13px Georgia,serif':'700 15px "Barlow Condensed",sans-serif'
          c.textAlign=side?'left':'right';// Two underground markers enter the far eastern margin at base zoom.
          c.fillText(title,edge+sign*5,row,side&&row>200&&row<325?limit-19:limit)
        }
      }
      c.restore()
    }
  }
}

// Irregular ink tips and sunlit facets replace the old pairs of dots.
export function tree(c,x,y,r,leaf){
  c.fillStyle='#1d3024cc'
  c.beginPath();c.moveTo(x-r,y+r*.65);c.lineTo(x,y-r*1.55);c.lineTo(x+r*1.18,y+r)
  c.lineTo(x+.18*r,y+r*.67);c.lineTo(x,y+r*1.45);c.closePath();c.fill()
  c.fillStyle=leaf
  c.beginPath();c.moveTo(x-r*.9,y+r*.52);c.lineTo(x,y-r*1.55)
  c.lineTo(x+.48*r,y-r*.4);c.lineTo(x,y-r*.64);c.lineTo(x+.15*r,y);c.closePath();c.fill()
}
export function lake(c,x,y,rx,ry){
  c.save();c.translate(x,y);c.scale(rx,ry)
  const wash=c.createRadialGradient(.08,.13,.15,0,0,1)
  for(const [at,color] of [[0,'#134864'],[.45,'#1a6883'],[.8,'#4fa9aa'],[.94,'#9ee0d2'],[1,'#24555c']])wash.addColorStop(at,color)
  c.fillStyle=wash;c.beginPath();c.arc(0,0,1,0,Math.PI*2);c.fill()
  c.fillStyle='#b4eff3a6';c.fillRect(-.55,-.33,.46,.075);c.fillRect(-.27,-.19,.21,.065)
  c.restore()
}
