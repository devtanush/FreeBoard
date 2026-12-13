import assert from 'node:assert/strict'
import {bindTextEditor,textRightEdgeContains} from '../web/text-box.js'
const box={kind:'Text',points:[[20,20],[130,80]]}
assert.ok(textRightEdgeContains(box,130,23,8))
assert.ok(textRightEdgeContains(box,136,50,8))
assert.ok(!textRightEdgeContains(box,106,50,8))
assert.ok(!textRightEdgeContains(box,130,95,8))
assert.ok(!textRightEdgeContains({...box,kind:'Image'},130,50,8))

const nodes=new Map()
function find(id){
 if(!nodes.has(id))nodes.set(id,{})
 return nodes.get(id)
}
const dialog=find('text-editor')
dialog.showModal=()=>{dialog.open=true}
dialog.close=()=>{dialog.open=false}
const text=find('text-value')
text.focus=()=>{}
text.setSelectionRange=()=>{}
find('text-form').reportValidity=()=>true
const size=find('text-size')
Object.assign(size,{min:1,max:500})
Object.defineProperty(size,'valueAsNumber',{get(){return Number(this.value)}})
size.stepUp=()=>size.value++
size.stepDown=()=>size.value--
let saved
const editor=bindTextEditor(find)
editor.open('Sample',1,(value,pixels)=>{saved=[value,pixels]},true)
assert.ok(find('text-size-down').disabled)
find('text-size-up').onclick()
assert.equal(size.value,2)
assert.ok(!find('text-size-down').disabled)
find('text-form').onsubmit({preventDefault(){}})
assert.deepEqual(saved,['Sample',2])
assert.ok(!editor.isOpen())
console.log('Text edge, size stepper and editor submission passed')
