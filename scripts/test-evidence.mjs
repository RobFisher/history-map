import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { dateLabel, deathsBy, movement, observations, people, timeline, videoLink } from '../src/evidence.ts'
import { greatCircle, routeFeatures } from '../src/routes.ts'

const transcript = new URL('../transcripts/king_and_generals-first_crusade.txt', import.meta.url)

test('all observations resolve to map places, named people and valid dates in order', () => {
  const cities = JSON.parse(readFileSync(new URL('../public/data/1096/cities.geojson', import.meta.url)))
  const places = new Set(cities.features.map(f => f.properties.name))
  const seen = new Set()
  const dates = observations.map(o => o.date)
  assert.deepEqual(dates, dates.toSorted())
  for (const o of observations) {
    assert.ok(places.has(o.place), o.place)
    assert.match(o.at, /^\d{2}:[0-5]\d:[0-5]\d$/)
    assert.match(o.date, /^109[5-9]-\d\d(-\d\d(\/109[5-9]-\d\d-\d\d)?)?$/)
    const [start, end] = o.date.split('/')
    for (const part of o.date.split('/')) {
      const full = part.length === 7 ? part + '-01' : part
      assert.equal(new Date(full).toISOString().slice(0, 10), full)
    }
    if (end) assert.ok(start < end && o.dateNote)
    assert.ok(Object.keys(o.actions).length)
    for (const [person, action] of Object.entries(o.actions)) {
      assert.ok(people[person] && action.trim(), person)
      seen.add(person)
    }
  }
  assert.deepEqual(seen, new Set(Object.keys(people)))
})

test('video links start at transcript cues', { skip: !existsSync(transcript) }, () => {
  const timestamps = new Set(readFileSync(transcript, 'utf8').split(/\r?\n/).map(line => line.slice(0, 8)))
  for (const o of observations) assert.ok(timestamps.has(o.at), o.at)
  for (const death of Object.values(deathsBy)) assert.ok(timestamps.has(death.at), death.at)
  assert.equal(videoLink('02:31:07'), 'https://www.youtube.com/watch?v=kxfP_BSnmyw&t=9067s')
})

test('a day can have multiple sites, and similar names stay distinct', () => {
  const day = '1099-08-10'
  assert.deepEqual(timeline('', day).current.map(o => o.place), ['Ramleh', 'Jerusalem'])
  assert.deepEqual(movement(day).reported.map(({ id, observation }) => [id, observation.place]), [
    ['godfrey', 'Ramleh'], ['raymond', 'Ramleh'], ['robert-normandy', 'Ramleh'], ['peter-hermit', 'Jerusalem'],
  ])
  assert.equal(timeline('robert-normandy', day).current[0].place, 'Ramleh')
  assert.equal(timeline('robert-flanders', day).current.length, 0)
  assert.equal(timeline('peter-hermit', day).current[0].place, 'Jerusalem')
  assert.equal(timeline('peter-bartholomew', day).current.length, 0)
})

test('unknown days, windows and months never become daily positions', () => {
  const gap = timeline('tancred', '1097-09-25')
  assert.equal(gap.current.length, 0)
  assert.equal(gap.previous, '1097-09-22')
  assert.equal(gap.next, '1097-10-20')
  assert.ok(timeline('tancred', gap.previous).current[0].dateNote)
  const month = timeline('alexios', '1098-06-28')
  assert.deepEqual(month.related, ['1098-06'])
  assert.equal(month.current.length, 0)
  assert.equal(dateLabel('1098-06'), 'Jun 1098')
  assert.equal(dateLabel('1096-12-12/1096-12-23'), '12–23 Dec 1096')
  assert.equal(dateLabel('1096-07-12/1096-08-06'), '12 Jul–6 Aug 1096')
  const meeting = timeline('peter-hermit', '1096-07-20')
  assert.deepEqual(meeting.related, ['1096-07-12/1096-08-06'])
  assert.equal(meeting.current.length, 0)
  assert.equal(timeline('peter-hermit', '1096-07-12').current[0].place, 'Serdica')
})

test('last known separates the two Roberts and expires when a new observation arrives', () => {
  const { journeys, earlier } = movement('1099-08-10')
  assert.deepEqual(journeys.get('robert-flanders').map(o => o.place), ['Jerusalem'])
  const robert = earlier.find(e => e.id === 'robert-flanders')
  assert.equal(robert.last.date, '1099-08-09')
  assert.equal(robert.last.place, 'Jerusalem')
  assert.ok(!earlier.some(e => e.id === 'robert-normandy'))
  assert.ok(!movement('1099-08-08').journeys.has('robert-flanders'))
  assert.ok(!movement('1099-08-12').earlier.some(e => e.id === 'robert-flanders'))
  assert.equal(movement('1099-08-13').earlier.find(e => e.id === 'robert-flanders').last.place, 'Ascalon')
})

test('windows and months are not used prematurely, and death ends carry-forward only', () => {
  const last = (id, date) => movement(date).journeys.get(id)?.at(-1).place
  assert.equal(last('alexios', '1096-07-25'), undefined)
  assert.equal(last('alexios', '1096-07-12/1096-08-06'), 'Constantinople')
  assert.equal(last('alexios', '1096-08-06'), 'Constantinople')
  assert.equal(last('alexios', '1098-06-28'), 'Constantinople')
  assert.equal(last('alexios', '1098-07-01'), 'Philomelion')
  const after = movement('1099-08-10')
  for (const id of Object.keys(deathsBy)) {
    assert.ok(after.journeys.has(id))
    assert.ok(!after.earlier.some(e => e.id === id))
  }
})

test('paths stop at the selected date, skip repeat sites and distinguish the selected person', () => {
  const data = JSON.parse(readFileSync(new URL('../public/data/1096/cities.geojson', import.meta.url)))
  const cities = new Map(data.features.map(f => [f.properties.name, f.geometry.coordinates]))
  const features = (date, id) => routeFeatures(movement(date).journeys, id, cities).features
  const selected = (date, id) => features(date, id).filter(f => f.properties.selected)
  assert.equal(selected('1099-08-10', 'robert-flanders').length, 0)
  const lines = selected('1099-08-10', 'godfrey').filter(f => f.geometry.type === 'LineString')
  assert.deepEqual(lines.map(f => f.geometry.coordinates.at(-1)),
    ['Constantinople', 'Antioch', 'Jerusalem', 'Ramleh'].map(p => cities.get(p)))
  const later = features('1099-08-12', 'robert-flanders')
  assert.ok(later.every(f => f.properties.dim === (f.properties.id !== 'robert-flanders')))
  const leg = later.find(f => f.properties.selected && f.geometry.type === 'LineString')
  assert.deepEqual(leg.geometry.coordinates[0], cities.get('Jerusalem'))
  assert.deepEqual(leg.geometry.coordinates.at(-1), cities.get('Ascalon'))
})

test('great-circle arcs bend poleward between northern sites at equal latitude', () => {
  const arc = greatCircle([-30, 45], [30, 45])
  assert.deepEqual(arc[0], [-30, 45])
  assert.deepEqual(arc.at(-1), [30, 45])
  const [lon, lat] = arc[Math.floor(arc.length / 2)]
  assert.ok(Math.abs(lon) < 0.5)
  assert.ok(Math.abs(lat - 49.1066) < 0.01)
})
