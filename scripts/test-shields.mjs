import assert from 'node:assert/strict'
import test from 'node:test'
import { badge } from '../src/badges.ts'
import { people, timeline } from '../src/evidence.ts'
import { placeShields } from '../src/pinLayout.ts'

test('each person has unique initials and colour, with a rim shared by affiliation', () => {
  const symbols = Object.keys(people).map(badge)
  assert.equal(new Set(symbols.map(s => s.initials)).size, symbols.length)
  assert.equal(new Set(symbols.map(s => s.field)).size, symbols.length)
  assert.ok(symbols.every(s => s.border && /^[A-Z]{1,2}$/.test(s.initials)))
  assert.equal(badge('robert-flanders').border, badge('robert-normandy').border)
  assert.notEqual(badge('alexios').border, badge('godfrey').border)
})

test('the six participants at Antioch fit around one site regardless of input order', () => {
  const [episode] = timeline('', '1098-06-28').current
  const sites = Object.keys(episode.actions).map(id => ({ id, x: 240, y: 180 }))
  const layout = list => placeShields(list, 480, 360, 38, [])
  const positions = layout(sites)
  assert.equal(positions.size, 6)
  assert.deepEqual(positions, layout(sites.reverse()))
  for (const { x, y } of positions.values()) {
    assert.ok(Math.abs(Math.hypot(x - 240, y - 180) - 50) < 1)
  }
})

test('crowded mobile positions avoid each other, map controls, edges and site anchors', () => {
  const toolbar = { left: 160, top: 0, right: 310, bottom: 42 }
  for (const [cx, cy] of [[160, 82], [6, 6], [310, 154]]) {
    const sites = Object.keys(people).map((id, i) => ({ id, x: cx + i % 3, y: cy + i % 5 }))
    const positions = placeShields(sites, 320, 164, 26, [toolbar])
    assert.equal(positions.size, sites.length)
    const boxes = [toolbar]
    for (const { x, y } of positions.values()) {
      assert.ok(x >= 13 && x <= 307 && y >= 13 && y <= 151)
      assert.ok(sites.every(site => Math.abs(site.x - x) > 13 || Math.abs(site.y - y) > 13))
      for (const box of boxes) {
        assert.ok(x + 13 <= box.left || x - 13 >= box.right || y + 13 <= box.top || y - 13 >= box.bottom)
      }
      boxes.push({ left: x - 13, right: x + 13, top: y - 13, bottom: y + 13 })
    }
  }
})
