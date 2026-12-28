import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { advance, dateAt, dayNumber, firstDate, lastDate, stepDate } from '../src/calendar.ts'
import { deathsBy, movement, timeline } from '../src/evidence.ts'
import { estimatedPosition, routeFeatures } from '../src/routes.ts'
import { estimateLabel, positionsAt } from '../src/travel.ts'

const data = JSON.parse(readFileSync(new URL('../public/data/1096/cities.geojson', import.meta.url)))
const cities = new Map(data.features.map(f => [f.properties.name, f.geometry.coordinates]))

test('calendar steps respect month lengths, leap days and the campaign limits', () => {
  assert.equal(stepDate('1096-02-28', 'Day', 1), '1096-02-29')
  assert.equal(stepDate('1097-01-05', 'Week', -1), '1096-12-29')
  assert.equal(stepDate('1096-01-31', 'Month', 1), '1096-02-29')
  assert.equal(stepDate('1097-03-31', 'Month', -1), '1097-02-28')
  assert.equal(stepDate('1096-02-29', 'Year', 1), '1097-02-28')
  assert.equal(stepDate('1095-05-02', 'Year', -1), firstDate)
  assert.equal(stepDate('1099-12-30', 'Week', 1), lastDate)
})

test('stepping from an imprecise date leaves the whole episode', () => {
  for (const [episode, before, after] of [
    ['1096-02', '1096-01-31', '1096-03-01'],
    ['1096-07-12/1096-08-06', '1096-07-11', '1096-08-07'],
  ]) {
    assert.equal(stepDate(episode, 'Day', -1), before)
    assert.equal(stepDate(episode, 'Day', 1), after)
    assert.equal(positionsAt(episode).size, 0)
  }
})

test('elapsed time drives fractional movement, speed changes, reversal and stops', () => {
  const start = dayNumber('1097-09-22')
  const half = advance(start, 500, 1)
  assert.equal(half, start + 0.5)
  assert.equal(dateAt(half), '1097-09-22')
  assert.equal(dateAt(advance(half, 1000, 7)), '1097-09-29')
  assert.equal(advance(half, 500, -1), start)
  assert.equal(advance(start, 1000, 365), start + 365)
  assert.equal(advance(start, 5000, 365), dayNumber(lastDate))
  assert.equal(advance(start, 5000, -365), dayNumber(firstDate))
})

test('a one-day journey animates between observations, including its partial path', () => {
  const id = 'godfrey', date = '1099-08-09', start = dayNumber(date)
  assert.ok(!positionsAt(start).has(id))
  const estimates = positionsAt(start + 0.5)
  const leg = estimates.get(id)
  assert.equal(leg.progress, 0.5)
  assert.equal(estimateLabel(leg), 'Jerusalem → Ramleh')
  const tip = estimatedPosition(leg, cities)
  assert.notDeepEqual(tip, cities.get('Jerusalem'))
  assert.notDeepEqual(tip, cities.get('Ramleh'))
  const { features } = routeFeatures(movement(date).journeys, id, cities, estimates)
  const lines = features.filter(f => f.properties.selected && f.geometry.type === 'LineString')
  assert.deepEqual(lines.at(-1).geometry.coordinates[0], cities.get('Jerusalem'))
  assert.deepEqual(lines.at(-1).geometry.coordinates.at(-1), tip)
  assert.ok(!features.some(f => f.geometry.type === 'Point' && f.geometry.coordinates === tip))
  assert.ok(!positionsAt(start + 1).has(id))
  assert.equal(timeline(id, dateAt(start + 1)).current[0].place, 'Ramleh')
})

test('a midpoint follows the short great circle and leaves the evidence unchanged', () => {
  const date = '1097-10-06', id = 'tancred'
  const estimate = positionsAt(dayNumber(date)).get(id)
  assert.equal(estimate.progress, 0.5)
  const [lon, lat] = estimatedPosition(estimate, new Map([['Tarsus', [-30, 45]], ['Antioch', [30, 45]]]))
  assert.ok(Math.abs(lon) < 0.001 && Math.abs(lat - 49.1066) < 0.001)
  assert.deepEqual(timeline(id, date).current, [])
  assert.equal(movement(date).journeys.get(id).at(-1).place, 'Tarsus')
})

test('delayed departures, estimated stays, repeated places and coarse dates', () => {
  const at = (id, date) => positionsAt(dayNumber(date)).get(id)
  assert.equal(at('raymond', '1099-05-06'), undefined)
  assert.equal(at('raymond', '1099-05-07').progress, 0)
  assert.equal(estimateLabel(at('raymond', '1099-06-08')), 'Jerusalem')
  assert.equal(estimateLabel(at('godfrey', '1098-01-01')), 'Antioch')
  assert.equal(at('baldwin', '1098-03-31').progress, 1)
  assert.equal(at('peter-hermit', '1096-07-20').to.date, '1096-07-12/1096-08-06')
  assert.equal(at('peter-hermit', '1096-07-11'), undefined)
  assert.equal(at('robert-flanders', '1099-08-13'), undefined)
  for (const [id, death] of Object.entries(deathsBy)) assert.equal(at(id, death.date), undefined)
})
