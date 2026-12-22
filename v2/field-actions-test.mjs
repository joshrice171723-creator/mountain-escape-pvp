import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const source=readFileSync(new URL('./skill-actions.js',import.meta.url),'utf8')
const {fieldActions}=await import('data:text/javascript,'+encodeURIComponent(source))
const calls=[],p={x:5,y:5},walk=()=>calls.push('walk')
let menu
globalThis.innerWidth=800
globalThis.innerHeight=600
globalThis.document={
  body:{append(el){menu=el}},
  createElement(){return {style:{},children:[],append(b){this.children.push(b)},addEventListener(){},showPopover(){},hidePopover(){},querySelector(){}}}
}
const view={pendingCut:true,renderer:{domElement:{getBoundingClientRect:()=>({left:0,top:0})}}}
const rows=[['Cut Willow',()=>calls.push('cut')]]
fieldActions(view,p,rows,true,walk)
assert.deepEqual(menu.children.map(b=>b.textContent),['Cut Willow','Walk here'])
assert.equal(view.pendingCut,true)
assert.deepEqual(calls,[])
menu.children[0].onclick()
fieldActions(view,p,rows,false,walk)
assert.deepEqual(calls,['cut','cut'])
assert.equal(view.pendingCut,null)
fieldActions(view,p,[],true,walk)
assert.deepEqual(menu.children.map(b=>b.textContent),['Walk here'])
menu.children[0].onclick()
fieldActions(view,p,[['Depleted',null]],false,walk)
assert.deepEqual(calls,['cut','cut','walk','walk'])
console.log('Field actions passed')
