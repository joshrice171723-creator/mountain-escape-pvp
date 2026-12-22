"""Deterministic spacing pass for the four authored mine components."""
from math import hypot
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt

# Route start, outbound direction and lateral offset of the free bypass lane.
TUNNELS={
 'M12W':(28,1083.5,-214.5,0,1,-5,0),
 'M12X':(31,1276.5,-225.5,0,1,-5,0),
 'M12Y':(46,1393.5,-734.5,1,0,0,-5),
 'M12Z':(36,1193.5,-658.5,0,1,5,0)
}
# Fill the interior of broad chambers. Keep shaft landings and work tiles free.
CENTERS={
 'M12W':{22:(1036,-134),23:(1028,-244),25:(1143,-165),26:(1131,-89),33:(1131,-285)},
 'M12X':{22:(1257,-157),35:(1256,-260),25:(1491,-222),29:(1423,-115)},
 'M12Y':{34:(1279,-583),35:(1250,-704),37:(1366,-471),40:(1446,-593),47:(1443,-734),53:(1326,-558),49:(1411,-445)},
 'M12Z':{32:(999,-797),33:(983,-559),35:(1156,-809),38:(1119,-448),41:(1074,-700),52:(1148,-466),56:(1153,-588)}
}
def dist(a,b):
 return max(abs(a[0]-b[0]),abs(a[1]-b[1]))
def add(p,v):
 return (p[0]+v[0],p[1]+v[1])
def line(a,b):
 n=int(dist(a,b))
 return [(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n) for i in range(n+1)]
def candidates(origin,limit):
 for i,j in sorted(((i,j) for i in range(-limit,limit+1) for j in range(-limit,limit+1)),key=lambda q:q[0]**2+q[1]**2):
  yield add(origin,(i,j))
def layout(zone):
 key=zone['key']
 groups=zone['groups']
 # Three samples per tile. The runtime test checks exact distances to all rock edges.
 im=Image.new('1',(680*3,870*3))
 for i,ring in enumerate(zone['rings']):
  ImageDraw.Draw(im).polygon([((x-920)*3,-z*3) for x,z in ring],fill=not i)
 field=distance_transform_edt(np.asarray(im)[1::3,1::3])
 def clear(p):
  x,z=p
  return float(field[int(-z),int(x)-920])
 nodes=zone['nodes']
 ore=[n['at'] for n in nodes]
 stands=[n['stand'] for n in nodes]
 gates=[p[:2] for p in zone['markers'] if p[2].startswith('Leave')]
 features=[p[0] for p in zone['features']]
 slots={(i,j):tuple(p) for i,g in enumerate(groups,1) for j,p in enumerate(g['pts'])}
 guards={n['id']:[s for s,p in slots.items() if dist(n['at'],p)<=3] for n in nodes}
 guarded={k for k,v in guards.items() if v}
 quiet=[n['at'] for n in nodes if n['id'] not in guarded]
 used,block,paths={},set(),set()
 def allowed(p):
  return (min(dist(p,q) for q in gates)>=8 and min(dist(p,q) for q in features)>=3 and
    all(dist(p,q)>3 for q in quiet) and all(dist(p,q)>1 for q in stands) and
    all(dist(p,q)>=1.5 for q in ore))
 def free(p,spacing=2.4):
  if p in paths or p in block or not allowed(p):return False
  near=[]
  for q in used.values():
   dx,dz=p[0]-q[0],p[1]-q[1]
   if abs(dx)>13 or abs(dz)>13:continue
   if hypot(dx,dz)<spacing:return False
   # Reject three actors on the same local line, even across adjacent camps.
   if any(dx*v==dz*u for u,v in near):return False
   near.append((dx,dz))
  return True
 wander,x,z,dx,dz,lx,lz=TUNNELS[key]
 patrol=groups[wander-1]
 assert patrol['kind']=='Farm' and 'rail' not in patrol
 start=(x,z);end=(x+dx*14,z+dz*14)
 used[(wander,0)]=start
 patrol.update(route=[start,end],offset=0,period=36,wanderer=True,bypass=[add(start,(lx,lz)),add(end,(lx,lz))])
 for p in line(start,end):
  for i in range(-4,5):
   for j in range(-4,5):paths.add(add(p,(i,j)))
 for p in line(*patrol['bypass']):paths.add(p)
 # Translate a rail, its brace, the pull and both patrol endpoints together.
 for i,g in enumerate(groups,1):
  if not g.get('route') or i==wander:continue
  p=slots[i,0]
  for q in candidates(p,52):
   if clear(q)<4.5 or not free(q):continue
   v=q[0]-p[0],q[1]-p[1]
   route=[add(r,v) for r in g['route']]
   track=line(*route)
   if any(clear(t)<3.6 or t in block or t in paths or not allowed(t) for t in track):continue
   if 'rail' in g:
    pull=[add(r,v) for r in g['pull']]
    rail=[add(r,v) for r in g['rail']]
    screen=add(g['screen'],v)
    reserved=rail+[screen]+line(*pull)
    if any(clear(t)<2.5 or t in block or t in paths or min(dist(t,s) for s in stands+ore+features)<1.5 for t in reserved):continue
    g.update(rail=rail,screen=screen,pull=pull)
    block.update(rail+[screen])
    # Preserve the firing tile, the retreat strip, and a two-tile margin.
    for point in line(*pull):
     for a in range(-2,3):
      for b in range(-2,3):paths.add(add(point,(a,b)))
   used[i,0]=q
   g['route']=route
   paths.update(track)
   break
  else:raise ValueError((key,i,'no patrol'))
 # Preserve the surveyed set of defended deposits, even where an original
 # perimeter spawn had to leave the corresponding work tile.
 for node in nodes:
  if node['id'] not in guarded or any(dist(node['at'],p)<=3 for p in used.values()):continue
  opts=sorted((s for s in slots if s not in used and s[0] not in CENTERS[key]),key=lambda s:(s not in guards[node['id']],dist(slots[s],node['at'])))
  s=opts[0]
  center=tuple(np.floor(node['at'])+.5)
  points=[p for p in candidates(center,3) if dist(p,node['at'])<=3 and clear(p)>=3.25 and free(p,2)]
  if not points:raise ValueError((key,node['id'],'no guard'))
  used[s]=min(points,key=lambda p:dist(p,slots[s])-.45*min(8,clear(p)))
 # Stagger groups using a different asymmetric footprint around each anchor.
 for i,g in enumerate(groups,1):
  center=CENTERS[key].get(i)
  origin=(center[0]+.5,center[1]-.5) if center else used.get((i,0),slots[i,0])
  for j in range(len(g['pts'])):
   if (i,j) in used:continue
   angle=i*2.39996+j*2.2
   radius=0 if j==0 else 3+(j+i)%4
   goal=add(origin,(round(radius*np.cos(angle)),round(radius*np.sin(angle))))
   points=[]
   for p in candidates(goal,26):
    if clear(p)<5 or not free(p,3):continue
    if min(dist(p,s) for s in block)<2:continue
    points.append(p)
    if len(points)==12:break
   if not points:raise ValueError((key,i,j,'no stagger'))
   used[i,j]=min(points,key=lambda p:dist(p,goal)-.55*min(11,clear(p)))
 for i,g in enumerate(groups,1):
  g['pts']=[list(used[i,j]) for j in range(len(g['pts']))]
  if 'rail' not in g:
   x,z=g['pts'][0]
   for dx,dz in [(1,0),(-1,0),(0,1),(0,-1)]:
    a,b=(x+dx*4,z+dz*4),(x+dx*7,z+dz*7)
    if all(clear(p)>=2 and p not in block for p in line((x,z),b)):
     g['pull']=[a,b]
     break
 actual={n['id'] for n in nodes if any(dist(n['at'],q)<=3 for q in used.values())}
 assert actual==guarded,(key,actual^guarded)
 print(key,len(used),'guarded',len(actual),'min',min(clear(p) for p in used.values()))
