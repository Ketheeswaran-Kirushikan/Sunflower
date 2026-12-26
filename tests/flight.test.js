import assert from 'node:assert/strict'
import { test } from 'node:test'
import { aircraft } from '../src/flight.js'

for (const tall of [false,true]) {
  test(`Continuous reversible flight in ${tall ? 'portrait' : 'landscape'}`,()=>{
    const points = Array.from({length:1001},(_,i)=>aircraft(i/1000,tall,false))
    for (let i=1000;i>0;i--) {
      const here = points[i], previous = points[i-1]
      assert.deepEqual(aircraft(i/1000,tall,false),here)
      assert.ok(here.x>previous.x)
      assert.ok(Math.hypot(here.x-previous.x,here.y-previous.y)<.004)
      assert.ok(Math.abs(here.pitch-previous.pitch)<.25)
      assert.ok(Math.abs(here.width-previous.width)<.004)
      assert.ok(here.x-here.width/2>0 && here.x+here.width/2<1)
      const reduced = aircraft(i/1000,tall,true)
      assert.equal(reduced.pitch,0)
      assert.equal(reduced.x,here.x)
    }
  })
}
