import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dubaiLight } from '../src/scenes.js'

for (const [time, expected] of [
  ['00:00:00',true],['05:59:59',true],['06:00:00',false],
  ['17:59:59',false],['18:00:00',true],['23:59:59',true]
]) {
  test('Dubai ' + time + (expected ? ' is night' : ' is day'), () => {
    for (const date of ['2026-01-01','2026-07-01']) {
      const now = new Date(date + 'T' + time + '.123+04:00')
      const {night, nextChange} = dubaiLight(now)
      assert.equal(night, expected)
      assert.ok(nextChange > now.getTime() && nextChange - now <= 12 * 3600000)
      assert.equal(dubaiLight(new Date(nextChange - 1)).night,expected)
      assert.equal(dubaiLight(new Date(nextChange)).night,!expected)
    }
  })
}
