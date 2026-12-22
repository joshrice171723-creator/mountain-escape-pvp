import assert from 'node:assert/strict'
import {Game} from './game.js'
import {prayers,tickPrayer} from './prayers.js'
import {prayerBook} from './prayer-ui.js'
const g=new Game({server:true}),h=g.hero
assert.equal(g.setWard('divine'),false)
assert.equal(g.setWard(['stone','magic']),false)
assert.equal(g.setWard(['magic','focus']),false)
assert(!g.setWard('magic'))
g.levels.prayer=36
assert(!g.setWard('magic'))
g.levels.prayer=37
assert.equal(g.setWard('magic'),true)
g.levels.prayer=100
assert(!g.setWard('divine'))
assert(g.setWard(['ranged','stride']))
assert.equal(h.ward,'ranged')
assert.equal(h.blessing,'stride')
g.iceMember=true
assert(g.setWard('divine'))
g.levels.prayer=99
tickPrayer(g,h,.1)
assert.equal(h.blessing,null)
h.wardCharge=1
tickPrayer(g,h,1)
assert.equal(h.wardCharge,0)
assert.equal(h.ward,null)
assert(!g.setWard('magic'))
tickPrayer(g,h,2)
assert(g.setWard('mend'))
h.hp=8;h.wardCharge=100
tickPrayer(g,h,4)
assert.equal(h.hp,8)
tickPrayer(g,h,2)
assert.equal(h.hp,9)
tickPrayer(g,h,6)
assert.equal(h.hp,10)
const memory=new Map()
globalThis.localStorage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)}
const b=prayerBook(g)
b.mode('quick');b.action('magic');b.action('stone')
assert.equal(b.quick(),'Arcane + Stoneguard')
const v=new Game({server:true})
v.levels.prayer=37
const book=prayerBook(v)
book.toggle()
assert.equal(v.hero.ward,'magic')
assert.equal(v.hero.blessing,'stone')
// Protection and blessing groups each follow unlock level.
const html=book.render()
const order=[...html.matchAll(/data-value="([^"]+)"/g)].map(m=>m[1])
assert.deepEqual(order,prayers.slice().sort((a,b)=>a.slot-b.slot||a.level-b.level).map(p=>p.id))
assert.deepEqual(order.filter(id=>['melee','ranged','magic'].includes(id)),['magic','ranged','melee'])
assert.deepEqual([...html.matchAll(/data-value="([^"]+)" aria-pressed="true"/g)].map(m=>m[1]),['magic','stone'])
assert(html.includes('Stoneguard')&&html.includes('Blade'))
book.toggle()
assert(!v.hero.ward&&!v.hero.blessing)
console.log('Access, drain, regen, healing, saved quick setup, grid order and toggle passed')
