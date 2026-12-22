// Static title art. Paint once, before the player has committed to a save slot.
// Keep the far slopes and settlement under their own layers of valley haze.
export function summitDawn(){
  const canvas=document.createElement('canvas')
  canvas.width=1920;canvas.height=1080
  canvas.setAttribute('aria-hidden','true')
  const c=canvas.getContext('2d'),tau=2*Math.PI
  let seed=617
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function poly(color,...p){
    c.beginPath();c.moveTo(...p[0]);for(let i=1;i<p.length;i++)c.lineTo(...p[i])
    c.closePath();c.fillStyle=color;c.fill()
  }
  function wash(y,to,...colors){
    const g=c.createLinearGradient(0,y,0,to)
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
    c.fillStyle=g;c.fillRect(0,y,1920,to-y)
  }
  function line(color,w,...p){
    c.beginPath();c.moveTo(...p[0]);for(const a of p.slice(1))c.lineTo(...a)
    c.strokeStyle=color;c.lineWidth=w;c.stroke()
  }
  function sun(x,y,r,col){c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=col;c.fill()}
  wash(0,1080,'#152b4e','#5f7794','#e0a27f','#ffd696','#d49469','#295471')
  for(let i=0;i<260;i++)sun(rnd()*1920,rnd()*290,.35+rnd()*1.1,'#fff5d591')
  const glow=c.createRadialGradient(1300,402,48,1300,402,456)
  glow.addColorStop(0,'#ffeb9d');glow.addColorStop(.4,'#ffb45888');glow.addColorStop(1,'#ffb75d00')
  c.fillStyle=glow;c.fillRect(800,0,1120,870)
  sun(1300,402,86,'#fff5c9')
  for(let i=0;i<52;i++){
    const x=rnd()*2000-130,y=181+rnd()*344,w=37+rnd()*255
    poly(i%3?'#ffddaa40':'#f4e1d21d',[x,y],[x+w*.44,y-rnd()*13],[x+w,y-3],[x+w*1.5,y+1],[x+w*.4,y+4])
  }
  function peak(x,y,w,h,shade,light,snow){
    const l=[x-w,y+h],r=[x+w,y+h],p=[x,y]
    const edge=[[x-w*.63,y+h*.63],[x-w*.46,y+h*.56],[x-w*.36,y+h*.33],[x-w*.26,y+h*.31],[x-w*.12,y+h*.11]]
    const spine=[[x+w*.08,y+h*.19],[x+w*.04,y+h*.27],[x+w*.25,y+h*.54],[x+w*.27,y+h*.68]]
    const east=[[x+w*.55,y+h*.52],[x+w*.45,y+h*.37],[x+w*.36,y+h*.39],[x+w*.19,y+h*.13]]
    poly(shade,l,...edge,p,...east.slice().reverse(),r)
    poly(light,l,...edge,p,...spine,[x+w*.63,y+h])
    poly(shade,[x-w*.54,y+h*.92],edge[2],edge[3],[x-w*.22,y+h*.41])
    poly(snow,p,edge[4],edge[3],[x-w*.22,y+h*.29],[x-w*.32,y+h*.49],[x-w*.065,y+h*.21],
      [x-w*.09,y+h*.35],spine[0],[x+w*.04,y+h*.09],east[3],[x+w*.26,y+h*.26],[x+w*.19,y+h*.20])
    poly('#ffedc86e',edge[4],p,[x-w*.18,y+h*.23])
    for(let i=0;i<12;i++){
      const a=.14+rnd()*.5,b=.02+rnd()*.14
      poly('#101d3226',[x+w*a,y+h*(a+b)],[x+w*(a+.12),y+h*(a+b+.22)],[x+w*(a+.19),y+h*(a+b+.28)])
    }
  }
  for(let i=0;i<11;i++)peak(i*225,324+rnd()*175,320,365,'#7a6e7c','#c09080','#ffe2b7')
  wash(465,825,'#ffc58300','#ffcc93','#d3a694')
  peak(998,310,429,510,'#4a5169','#987d7c','#f5cec0')
  peak(1685,112,530,698,'#283c55','#617792','#f6d8bc')
  peak(1890,257,435,548,'#2d3f59','#5b6981','#ffdbaf')
  peak(717,198,560,603,'#344660','#5b6f87','#f4d6c1')
  wash(498,841,'#ffa66100','#ffbb784d','#ffd696')
  function pine(x,y,h,color){
    c.fillStyle=color;c.fillRect(x-h*.017,y-h*.73,h*.034,h*.75)
    for(let j=0;j<6;j++){
      const w=h*(.049+j*.022),a=y-h+j*h*.121
      poly(color,[x,a],[x-w,a+h*.28],[x-w*.29,a+h*.246],[x,a+h*.275],[x+w,a+h*.258])
    }
  }
  function ridge(fn,color,n,max){
    const pts=[]
    for(let i=0;i<=160;i++){const x=12*i;pts.push([x,fn(x)+rnd()*9])}
    poly(color,[0,1080],...pts,[1920,1080])
    for(let i=0;i<n;i++){const x=rnd()*1920;pine(x,fn(x)+13,12+rnd()*max,color)}
  }
  ridge(x=>715+Math.cos(x*.0048)*58+Math.sin(.013*x)*23,'#514f65',680,30)
  wash(640,923,'#ffdb9200','#e5a27082','#ffc794')
  ridge(x=>824+81*Math.sin(x*.0056+.38),'#263e51',490,62)
  function tower(x,y,w,h,flag){
    const top=y-h
    c.fillStyle='#162739';c.fillRect(x-w/2,top,w,h+5)
    c.fillStyle='#594450';c.fillRect(x-w/2,top,w*.23,h)
    for(let i=0;i<3;i++){c.fillStyle='#ffd67c';c.fillRect(x-w*.28,top+14+i*20,3,7)}
    poly('#132338',[x-w*.67,top+2],[x,top-w*1.18],[x+w*.67,top+2])
    poly('#a75738',[x-w*.67,top],[x,top-w*1.18],[x-w*.18,top])
    if(flag){
      const tip=top-w*1.18
      line('#162739',3,[x,tip+3],[x,tip-45])
      poly('#ae392d',[x,tip-43],[x-20,tip-48],[x-44,tip-41],[x-67,tip-47],[x-54,tip-33],[x-71,tip-27],[x-46,tip-20],[x-19,tip-29],[x,tip-24])
      sun(x,tip-46,3,'#ffd991')
    }
  }
  poly('#132436',[1290,1080],[1430,802],[1488,760],[1524,694],[1746,672],[1840,751],[1920,688],[1920,1080])
  for(const [x,w,h] of [[1570,55,162],[1655,63,212],[1711,49,123],[1529,41,82],[1609,42,110],[1740,37,77]])tower(x,704,w,h,x===1655)
  for(let i=0;i<14;i++){c.fillStyle='#162739';c.fillRect(1520+i*16,659,9,36)}
  for(let i=0;i<11;i++){
    const x=1106+rnd()*225,y=224+rnd()*93,s=3+rnd()*10
    line('#392f3a',1.8,[x-s,y-3],[x-s*.3,y-2],[x,y+1],[x+s*.7,y-5],[x+s,y-4])
  }
  ridge(x=>902+163*Math.cos(.0055*x+.25),'#112538',315,121)
  for(const [x,y,h] of [[1910,1030,567],[1790,1010,340],[801,1175,323],[936,1095,223],[1460,1170,228]])pine(x,y,h,'#081622')
  wash(850,1080,'#09152200','#091522af')
  return canvas
}
