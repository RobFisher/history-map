import type { FeatureCollection, LineString, Point } from 'geojson'
import type { Estimate } from './travel'
import type { Observation } from './evidence'

type Position = [number, number]
const radians = Math.PI / 180

function unitVector([lon, lat]: Position) {
  const x = lon * radians, y = lat * radians
  return [Math.cos(y) * Math.cos(x), Math.cos(y) * Math.sin(x), Math.sin(y)]
}

// Sample the short great-circle arc at most half a degree apart. All campaign
// sites lie in one hemisphere, away from the antimeridian.
function arc(from: Position, to: Position) {
  const a = unitVector(from), b = unitVector(to)
  const dot = a.reduce((sum, value, i) => sum + value * b[i], 0)
  const angle = Math.acos(Math.min(1, Math.max(-1, dot)))
  function at(fraction: number): Position {
    if (fraction === 0 || angle === 0) return from
    if (fraction === 1) return to
    const t = angle * fraction
    const [x, y, z] = a.map((value, j) => value * Math.sin(angle - t) + b[j] * Math.sin(t))
    return [Math.atan2(y, x) / radians, Math.atan2(z, Math.hypot(x, y)) / radians]
  }
  return { angle, at }
}

export function greatCircle(from: Position, to: Position): Position[] {
  const { angle, at } = arc(from, to)
  const steps = Math.max(1, Math.ceil(angle / (0.5 * radians)))
  return Array.from({ length: steps + 1 }, (_, i) => at(i / steps))
}

export function estimatedPosition(estimate: Estimate, cities: Map<string, Position>) {
  const from = cities.get(estimate.from.place), to = cities.get(estimate.to.place)
  if (!from || !to) return
  return from === to ? from : arc(from, to).at(estimate.progress)
}

export function routeFeatures(journeys: Map<string, Observation[]>, person: string,
  cities: Map<string, Position>, estimates?: Map<string, Estimate>) {
  const data: FeatureCollection<LineString | Point> = { type: 'FeatureCollection', features: [] }
  for (const [id, stops] of journeys) {
    const properties = { id, selected: id === person, dim: !!person && id !== person }
    const waypoints = new Set<Position>()
    let previous: Position | undefined
    for (const { place } of stops) {
      const position = cities.get(place)
      if (position && previous && position !== previous) {
        const geometry: LineString = { type: 'LineString', coordinates: greatCircle(previous, position) }
        data.features.push({ type: 'Feature', properties, geometry })
        if (properties.selected) waypoints.add(previous).add(position)
      }
      previous = position
    }
    const estimate = estimates?.get(id)
    if (previous && estimate && estimate.progress > 0 && estimate.from.place !== estimate.to.place) {
      const tip = estimatedPosition(estimate, cities)
      if (tip) {
        const geometry: LineString = { type: 'LineString', coordinates: greatCircle(previous, tip) }
        data.features.push({ type: 'Feature', properties, geometry })
        if (properties.selected) waypoints.add(previous)
      }
    }
    for (const coordinates of waypoints) {
      data.features.push({ type: 'Feature', properties, geometry: { type: 'Point', coordinates } })
    }
  }
  return data
}
