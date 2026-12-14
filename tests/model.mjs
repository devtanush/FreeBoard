import {maskErasedObjects,transformMark} from '../web/manual-eraser.js'
import {moveSlide} from '../web/model.js'
import assert from 'node:assert/strict'
import {fresh,verify,History,page} from '../web/model.js'
import {kinds,bounds,constrain} from '../web/geometry.js'
const d=fresh();d.pages.push(page())
const a=d.pages[0],h=new History()
h.splice(d.pages,2,0,page(5));assert.equal(d.pages.length,3)
h.splice(d.pages,2,1);h.back();assert.equal(d.pages[2].background,5);h.forward()
for(const kind of kinds){
 const m={kind,points:[[0,0],constrain(kind,[0,0],[20,13])],width:4,color:'#123456',curve:1,sides:9}
 h.splice(a.marks,a.marks.length,0,m)
}
assert.deepEqual(bounds(a.marks.find(m=>m.kind==='Circle')),[0,0,20,20])
h.splice(a.marks,0,a.marks.length);assert.equal(a.marks.length,0);h.back()
assert.equal(a.marks.length,kinds.length)
const erased=maskErasedObjects(a.marks,{points:[[8,5],[10,5]],radius:3})
const masked=erased.find(m=>m.kind==='Dotted line')
assert.ok(masked.erasures.length)
const shifted=transformMark(masked,(x,y)=>[x+15,y-4])
assert.deepEqual(shifted.erasures[0].points,[[23,1],[25,1]])
const checkDoc={...d,pages:[{...a,marks:[shifted]}]}
assert.deepEqual(verify(JSON.parse(JSON.stringify(checkDoc))),checkDoc)
d.pages[1].pdf='data:image/png;base64,abc';d.pages[1].size=[100,100];d.pages[1].marks=[a.marks[0]]
assert.deepEqual(verify(JSON.parse(JSON.stringify(d))),d)
assert.throws(()=>verify({...d,index:20}))
const legacy={...d,version:1,index:0}
const migrated=verify(legacy)
assert.equal(migrated.version,2)
assert.deepEqual(migrated.pages,legacy.pages)
assert.equal(migrated.index,legacy.index)
assert.equal(verify(fresh()).pages.length,1)
assert.throws(()=>verify({...d,pages:[{...a,spacing:0}]}),/spacing/)
assert.equal(verify(fresh()).pages[0].spacing,36)
const deck=[{name:'A'},{name:'B'},{name:'C'}]
const swapped=moveSlide(deck,1,1)
assert.deepEqual(swapped.pages.map(p=>p.name),['A','C','B'])
assert.strictEqual(swapped.pages[swapped.index],deck[1])
assert.equal(moveSlide(deck,0,-1),null)
assert.deepEqual(moveSlide(swapped.pages,2,-1).pages,deck)
console.time('10k stroke bounds and serialization')
for(let i=0;i<10000;i++)a.marks.push({...a.marks[0],kind:'Pen',points:Array.from({length:24},(_,j)=>[j,i,.5,0,0])})
a.marks.forEach(bounds);verify(JSON.parse(JSON.stringify(d)))
console.timeEnd('10k stroke bounds and serialization')
console.log(kinds.length,'geometry tools, slide edits, clear, history, annotation persistence passed')
