import type { FeatureCollection, LineString, Point } from 'geojson'
import type { Observation } from './evidence'

type Position = [number, number]
const radians = Math.PI / 180

function unitVector([lon, lat]: Position) {
  const x = lon * radians, y = lat * radians
  return [Math.cos(y) * Math.cos(x), Math.cos(y) * Math.sin(x), Math.sin(y)]
}

// Sample the short great-circle arc at most half a degree apart. All campaign
// sites lie in one hemisphere, away from the antimeridian.
export function greatCircle(from: Position, to: Position): Position[] {
  const a = unitVector(from), b = unitVector(to)
  const dot = a.reduce((sum, value, i) => sum + value * b[i], 0)
  const angle = Math.acos(Math.min(1, Math.max(-1, dot)))
  const steps = Math.ceil(angle / (0.5 * radians))
  const points = [from]
  for (let i = 1; i < steps; i++) {
    const t = angle * i / steps
    const [x, y, z] = a.map((value, j) => value * Math.sin(angle - t) + b[j] * Math.sin(t))
    points.push([Math.atan2(y, x) / radians, Math.atan2(z, Math.hypot(x, y)) / radians])
  }
  points.push(to)
  return points
}

export function routeFeatures(journeys: Map<string, Observation[]>, person: string, cities: Map<string, Position>) {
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
    for (const coordinates of waypoints) {
      data.features.push({ type: 'Feature', properties, geometry: { type: 'Point', coordinates } })
    }
  }
  return data
}
