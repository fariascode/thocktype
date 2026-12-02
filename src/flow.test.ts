// node src/flow.test.ts
import assert from 'node:assert/strict'
import { flowDrain, flowKey, newFlow } from './flow.ts'

const near = (a: number, b: number, eps = 0.011) => assert.ok(Math.abs(a - b) <= eps, `${a} is not within ${eps} of ${b}`)
const type = (n: number, kind: 'ok' | 'err' | 'back' = 'ok', f = newFlow(), t0 = 1000, gap = 100) => {
  for (let i = 0; i < n; i++) f = flowKey(f, t0 + i * gap, kind)
  return f
}

// climbs with clean keys, and caps at 1
near(type(50).v, 0.6)
assert.equal(type(200).v, 1)

// a mistake keeps 40%; it cannot go below zero
const full = type(100)
near(flowKey(full, 11000, 'err').v, 0.4) // right after the last key (at 10900)
assert.equal(flowKey(newFlow(), 1000, 'err').v, 0)

// correcting costs a little
near(flowKey(type(50), 6000, 'back').v, 0.57)

// a short pause is free, a long one drains (0.3 per second after 0.9 s)
const f50 = type(50) // last key at 1000 + 49 * 100 = 5900
near(flowDrain(f50, 5900 + 800).v, 0.6)
near(flowDrain(f50, 5900 + 900 + 1000).v, 0.3)
assert.equal(flowDrain(f50, 5900 + 60000).v, 0)

// draining is consistent however often the timer runs
const once = flowDrain(f50, 5900 + 3900)
let stepped = f50
for (let t = 5900; t <= 5900 + 3900; t += 150) stepped = flowDrain(stepped, t)
stepped = flowDrain(stepped, 5900 + 3900)
near(stepped.v, once.v, 0.005)

// the peak remembers the best moment, even after a fall
let g = type(100)
g = flowKey(g, 11000, 'err')
assert.equal(g.peak, 1)
assert.ok(g.v < 0.5)

// nothing happens before the first key
assert.deepEqual(flowDrain(newFlow(), 99999), newFlow())
console.log('flow ok')
