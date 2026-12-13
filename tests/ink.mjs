import assert from 'node:assert/strict'
import {world,zoom,weight,sample,ink,stabilizedPoint} from '../web/ink.js'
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
assert.equal(stabilizedPoint([.1,.1,.7],[0,0],1),null)
const smoothed=stabilizedPoint([1,0,.7,0,0],[0,0],1)
assert.ok(smoothed[0]>0&&smoothed[0]<1)
assert.equal(smoothed[2],.7)
assert.deepEqual(stabilizedPoint([50,0,.7,0,0],[0,0],1),[48.55,0,.7,0,0])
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
console.log("Ink replay, pressure, fallback and focus tests passed")
