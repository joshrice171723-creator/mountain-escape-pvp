// Briar Camp. All dimensions include trim, shoes and tie-backs.
export function buildSites(d, kit) {
  const {box, beam} = kit;
  const [yard, tent, deck] = d.survey.construction.structures;
  const bark = 0x563729, ash = 0xae7948, rope = 0xd6ad6c, iron = 0x3e3937;
  const hide = 0x993e26, brass = 0xd69137;
  const timber = [0x895335, 0x99613b, 0x77432c, 0xa36639];

  function enclosure({bounds_XZ:[w,n,e,s], pad_Y:y, opening_XZ:[x], clear_width}) {
    const half = clear_width / 2;
    // Split rails follow each run separately so neither opening has a sill.
    function run(a,b,c,f) {
      const length = Math.hypot(c-a,f-b), count = Math.ceil(length/3.3);
      const dx = (c-a)/count, dz = (f-b)/count;
      for (let i=0; i<=count; i++) {
        const u=a+i*dx, v=b+i*dz, h=1.64+0.13*((i*3)%5);
        box(u,y+(h-.5)/2,v,.27,h+.5,.27,timber[i%4]);
        box(u,y+1.31,v,.32,.13,.32,rope);
        if (!i) continue;
        for (const level of [.48,1.23]) {
          beam([u-dx,y+level,v-dz],[u,y+level,v],.11,ash);
        }
        beam([u-dx*.93,y+.31,v-dz*.93],[u-dx*.07,y+1.42,v-dz*.07],.073,bark);
      }
    }
    for (const side of [-1,1]) {
      const outer = side<0 ? w+.2 : e-.2;
      const gate = x+side*(half+.21);
      run(outer,n+.2,outer,s-.2);
      for (const z of [n+.2,s-.2]) run(gate,z,outer-side*.19,z);
      // Folded hides lie flat against the south rails.
      const mid=gate+side*1.55;
      box(mid,y+1.29,s-.055,2.85,1.94,.09,hide);
      for (const lift of [.41,2.17]) box(mid,y+lift,s-.026,2.86,.086,.05,rope);
      for (const offset of [-1,0,1]) box(mid+offset,y+1.29,s-.024,.09,1.95,.044,bark);
      box(gate,y+1.57,s-.2,.38,4.14,.38,bark);
      for (const lift of [2.4,3.08,3.59]) box(gate,y+lift,s-.2,.4,.13,.4,brass);
      box(gate,y+3.36,s-.2,.397,.31,.397,0xffb64c);
      box(gate,y+3.82,s-.2,.31,.36,.31,iron);
    }
  }

  function canopy({opening_XZ:[x,s],exit_XZ:[,n],pad_Y:y}) {
    const z=(s+n)/2, depth=s-n;
    const roof = u => y+3.9-.7*(u/4.5)**2;
    // Overlapping canvas courses trace the curved ash ribs.
    for (const side of [-1,1]) {
      for (let i=0;i<15;i++) {
        const u=.15+i*.3;
        box(x+side*u,roof(u),z,.304,.2,depth,i%5===4 ? 0xae6033 : 0xd19757);
      }
      const edge=x+side*4.43;
      box(edge,y+1.57,z,.1,3.14,depth,0xb37842);
      for (const v of [n+.12,z,s-.12]) {
        box(edge,y+1.34,v,.14,3.48,.14,bark);
        for (let j=0;j<5;j++) {
          const u=j*.88;
          beam([x+side*u,roof(u)-.14,v],[x+side*(u+.88),roof(u+.88)-.14,v],.067,ash);
        }
        const peg=x+side*4.9;
        beam([edge,y+3.1,v],[peg,y-.09,v],.032,rope);
        box(peg,y-.04,v,.13,.36,.13,bark);
      }
      for (const v of [n+.1,s-.1]) {
        const inner=x+side*1.58;
        for (let j=0;j<5;j++) {
          const u=1.8+j*.58, h=roof(u)-y-3.14;
          box(x+side*u,y+3.08+h/2,v,.582,h,.1,0xc2864b);
        }
        box(inner,y+1.58,v,.14,3.96,.14,ash);
        box(x+side*3,y+1.56,v,2.87,3.12,.1,0xc2864b);
        box(x+side*1.84,y+1.57,v,.32,3.14,.15,hide);
        beam([x,y+3.42,v],[inner,y+3.42,v],.098,rope);
        for (const u of [.38,1.29]) box(x+side*u,y+3.42,v,.086,.24,.2,bark);
      }
    }
    beam([x,y+3.7,n+.1],[x,y+3.7,s-.1],.093,bark);
  }

  function platform({bounds_XZ:[w,n,e,s],pad_Y:y}) {
    for (const x of [w+.26,w+2.65,e-2.65,e-.26]) {
      box(x,y-.4,(n+s)/2,.31,.56,s-n-.08,bark);
    }
    for (let i=0;i<16;i++) {
      const z=n+(i+.5)*(s-n)/16;
      box((w+e)/2,y-.08,z,e-w,.16,.367,timber[i%4]);
      for (const x of [w+.26,e-.26]) box(x,y-.008,z,.056,.016,.056,iron);
    }
    // Rear shelf and strapped coffer stay west of the return strip.
    const x=w+1.23,z=n+.78;
    box(x,y+.125,z,2.17,.25,1.34,bark);
    box(x,y+.51,z,1.72,.52,.96,ash);
    box(x,y+.85,z,1.78,.16,1,0x84442a);
    for (const u of [-.63,.63]) {
      box(x+u,y+.62,z,.13,.74,1.03,iron);
      box(x+u,y+.94,z,.14,.12,.81,brass);
    }
    box(x,y+.7,z+.51,.24,.31,.07,brass);
    box(x,y+.69,z+.552,.055,.12,.025,iron);
  }

  enclosure(yard);
  canopy(tent);
  platform(deck);
}

