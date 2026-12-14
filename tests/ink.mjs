import assert from 'node:assert/strict'
import {world,zoom,weight,sample,ink,PenSamples,straightenInk} from '../web/ink.js'
let v={x:23,y:9000,z:1}
for(let i=0;i<500;i++){
 const a=world(v,123,345)
 zoom(v,123,345,(i%11)+.25)
 assert.ok(Math.abs(world(v,123,345)[1]-a[1])<1e-8)
}
for(const pointerType of ['mouse','touch','pen']){
 const p=sample(v,{pointerType,pressure:.278,clientX:123,clientY:345,tiltX:-6})
 assert.equal(p[2],pointerType==='pen'?.278:.5)
 assert.equal(p[3],-6)
}
function filter(points,strength=.8,zoom=1){
 const output=[points[0]],samples=new PenSamples(output,zoom,strength)
 for(const point of points.slice(1,-1))samples.push(point)
 samples.finish(points.at(-1))
 return output
}
const wobble=[[0,0,.5,0,0],[2,1,.7,0,0],[4,0,.5,0,0]]
assert.ok(filter(wobble)[1][1]<.25,'small sideways wobble is reduced')
assert.equal(filter(wobble)[1][0],2,'smoothing does not pull strokes backward')
assert.ok(filter(wobble)[1][2]>.6,'pressure peak remains visible')
assert.deepEqual(filter(wobble,0),wobble,'smoothing can be disabled')
assert.deepEqual(filter(wobble).at(-1),wobble.at(-1),'pen lift position stays exact')
const corner=[[0,0,.5,0,0],[6,0,.5,0,0],[6,6,.5,0,0]]
assert.deepEqual(filter(corner),corner,'deliberate corner is preserved')
assert.equal(filter([[0,0,.5,0,0],[.1,.1,.5,0,0]]).length,1,'a dot stays a dot')
const longLine=[[0,0,.5],[25,1,.5],[50,-1,.5],[75,1,.5],[100,-1,.5],[125,0,.5]]
const straightened=straightenInk(longLine,1)
assert.ok(straightened.every((point,i)=>Math.abs(point[1])<=Math.abs(longLine[i][1])*.29))
assert.deepEqual(straightened.at(-1),longLine.at(-1))
assert.equal(straightenInk(longLine,.5),null,'short handwriting strokes stay unchanged')
assert.equal(straightenInk(longLine.map(([x,y,p])=>[x,Math.abs(y),p]),1),null,'a shallow deliberate bow stays curved')
assert.equal(straightenInk(longLine.map(([x,y,p])=>[x,y+15*Math.sin(x/125*Math.PI),p]),1),null,'a curve stays curved')
assert.ok(weight(.1,1)<weight(.8,1))
assert.equal(weight(.1,0),weight(.8,0))
let segments=[]
const ctx={beginPath(){},moveTo(){},quadraticCurveTo(a,b,x,y){segments.push([x,y,this.lineWidth,this.strokeStyle,a,b])},stroke(){}}
let m={points:[],curve:1,width:5,color:'#ff0000'},cursor=0
for(let i=0;i<100;i++){
 m.points.push([i,i*i,i/100]);cursor=ink(ctx,m,cursor,false)
}
ink(ctx,m,cursor)
const live=segments; segments=[]
ink(ctx,JSON.parse(JSON.stringify(m)))
assert.deepEqual(segments,live)
assert.equal(segments.at(-1)[0],99)
assert.equal(segments.at(-1)[3],m.color)
segments=[]
ink(ctx,{...m,curve:0,points:[[0,0,.5],[10,10,.5],[20,0,.5]]})
assert.deepEqual(segments[1].slice(4),[10,10])
let markerPasses=0
const markerContext={
 globalAlpha:1,save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},quadraticCurveTo(){},
 stroke(){assert.equal(this.globalAlpha,.3);markerPasses++}
}
ink(markerContext,{...m,opacity:.3,points:[[0,0,.5],[6,4,.5],[1,0,.5],[10,5,.5]]})
assert.equal(markerPasses,1,'highlighter composites crossed segments as one stroke')
console.log("Ink replay, pressure, fallback and focus tests passed")
