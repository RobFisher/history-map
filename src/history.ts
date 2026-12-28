import { LngLatBounds, Marker, Popup, type GeoJSONSource, type Map as LibreMap } from 'maplibre-gl'
import type { FeatureCollection, Point } from 'geojson'
import { dateLabel, people, type Observation } from './evidence'
import { badge } from './badges'
import { placeShields } from './pinLayout'
import { estimatedPosition, routeFeatures } from './routes'
import { estimateLabel, type Estimate } from './travel'

export function formatCoordinates({ lat, lng }: { lat: number, lng: number }) {
  return `${Math.abs(lat).toFixed(2)}° ${lat < 0 ? 'S' : 'N'} · ${Math.abs(lng).toFixed(2)}° ${lng < 0 ? 'W' : 'E'}`
}

type Place = {
  name: string
  rank: 1 | 2 | 3
  population?: number
  estimateYear?: number
  method?: string
}
type Realm = { name: string, label: string, minZoom: number }
export type Visibility = { Borders: boolean, Cities: boolean }

async function points<T>(file: string, signal: AbortSignal) {
  const response = await fetch(`/data/1096/${file}.geojson`, { signal })
  if (!response.ok) throw new Error(`Could not load ${file}`)
  const data: FeatureCollection<Point, T> = await response.json()
  return data.features
}

function details(name: string, city?: Place) {
  const content = document.createElement('div')
  const title = document.createElement('strong')
  title.textContent = name
  content.append(title)
  if (!city) {
    content.append('Approximate territory in 1096 · Cliopatria')
  } else if (city.population) {
    content.append(`Estimated population c. ${city.estimateYear} · ${city.population.toLocaleString('en-GB')}`)
    const source = document.createElement('small')
    source.textContent = 'E. Buringh' + (city.method ? ` · ${city.method}` : '')
    content.append(source)
  } else {
    content.append('Approximate location · Wikidata')
  }
  return content
}

function makeLabel(map: LibreMap, popup: Popup, coordinates: number[], p: Place | Realm) {
  const element = document.createElement('div')
  const text = document.createElement('button')
  const city = 'rank' in p
  element.className = city ? 'city' : 'realm'
  text.textContent = city ? p.name : p.label
  element.append(text)
  const marker = new Marker({ element, opacityWhenCovered: 0 })
    .setLngLat([coordinates[0], coordinates[1]]).addTo(map)

  // Allow native selection of the name without dragging the map underneath it.
  text.onmousedown = event => event.stopPropagation()
  element.onclick = event => {
    event.stopPropagation()
    const selection = window.getSelection()
    if (selection?.type === 'Range' && selection.containsNode(text, true)) return
    const content = details(p.name, city ? p : undefined)
    const location = marker.getLngLat()
    if (city) {
      const position = document.createElement('small')
      position.textContent = formatCoordinates(location)
      content.append(position)
    }
    popup.setLngLat(location).setDOMContent(content).addTo(map)
  }
  return {
    marker, element, text, city,
    minZoom: city ? [0, 1, 3.25, 4.7][p.rank] : p.minZoom,
    width: 0, height: 0,
  }
}

type Label = ReturnType<typeof makeLabel>

// Keep the anchor on the actual location. Only the name can change sides.
function layout(map: LibreMap, labels: Label[], visible: Visibility, pins: PersonMarker[]) {
  const { clientWidth, clientHeight } = map.getContainer()
  const occupied: DOMRect[] = []
  const controls = map.getContainer().parentElement?.querySelector('.controls')?.getBoundingClientRect()
  if (controls) {
    const frame = map.getContainer().getBoundingClientRect()
    occupied.push(new DOMRect(controls.x - frame.x, controls.y - frame.y, controls.width, controls.height))
  }
  function fits(box: DOMRect) {
    return box.left > 2 && box.top > 2 && box.right < clientWidth - 2 && box.bottom < clientHeight - 2 &&
      !occupied.some(b => box.left < b.right + 4 && box.right > b.left - 4 &&
        box.top < b.bottom + 4 && box.bottom > b.top - 4)
  }
  if (pins.length) {
    const size = pins[0].button.offsetWidth
    const sites = pins.filter(pin => !pin.marker.getElement().classList.contains('maplibregl-marker-covered'))
      .map(({ marker, id }) => {
        const { x, y } = map.project(marker.getLngLat())
        return { id, x: Math.round(x), y: Math.round(y) }
      }).filter(({ x, y }) => x >= 0 && y >= 0 && x <= clientWidth && y <= clientHeight)
    const positions = placeShields(sites, clientWidth, clientHeight, size, occupied)
    for (const { marker, button, line, id } of pins) {
      const el = marker.getElement()
      const position = positions.get(id)
      el.style.visibility = line.style.visibility = position ? 'visible' : 'hidden'
      if (!position) continue
      const { x, y } = map.project(marker.getLngLat())
      const dx = position.x - Math.round(x), dy = position.y - Math.round(y)
      line.style.width = Math.hypot(dx, dy) + 'px'
      line.style.transform = `translate(${x}px, ${y}px) rotate(${Math.atan2(dy, dx)}rad)`
      button.style.left = dx + 'px'
      button.style.top = dy + 'px'
      button.classList.toggle('tip-below', position.y < 95)
      const tipX = Math.max(108, Math.min(clientWidth - 108, position.x))
      button.style.setProperty('--tip-offset', tipX - position.x + 'px')
      occupied.push(new DOMRect(position.x - size / 2, position.y - size / 2, size, size))
    }
  }
  for (const { marker, element, text, city, minZoom, width, height } of labels) {
    element.style.visibility = 'hidden'
    if (!(city ? visible.Cities : visible.Borders) || map.getZoom() < minZoom ||
        element.classList.contains('maplibregl-marker-covered')) continue

    const { x, y } = map.project(marker.getLngLat())
    const dot = new DOMRect(x - 5, y - 5, 10, 10)
    if (city && !fits(dot)) continue
    const positions = city
      ? [[-width / 2, 8], [-width / 2, -height - 8], [8, -height / 2], [-width - 8, -height / 2]]
      : [[-width / 2, -height / 2]]
    for (const [left, top] of positions) {
      const box = new DOMRect(x + left, y + top, width, height)
      if (!fits(box)) continue
      if (city) occupied.push(dot)
      occupied.push(box)
      text.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`
      element.style.visibility = 'visible'
      break
    }
  }
}

type PeopleLayer = {
  pins: { id: string, observation: Observation }[]
  journeys?: Map<string, Observation[]>
  estimates: Map<string, Estimate>
  cursor: number | string
  person: string
  date: string
  follow: (id: string) => void
}

function makePersonMarker(map: LibreMap, location: [number, number], id: string, follow: () => void) {
  const { initials, field, border, affiliation } = badge(id)
  const el = document.createElement('div')
  el.className = 'person-site'
  // Keep all connectors below the shields, including shields at nearby sites.
  const line = document.createElement('div')
  line.className = 'person-link'
  map.getCanvasContainer().append(line)
  const button = document.createElement('button')
  button.className = 'people-pin'
  button.dataset.person = id
  const shield = document.createElement('span')
  shield.className = 'shield'
  shield.dataset.initials = initials
  shield.style.backgroundColor = border
  shield.style.color = field
  button.append(shield)
  button.onclick = event => {
    event.stopPropagation()
    const entry = document.getElementById('person-' + id)
    if (entry) entry.focus()
    else follow()
  }
  el.append(button)
  const marker = new Marker({ element: el, opacityWhenCovered: 0, subpixelPositioning: true })
    .setLngLat(location).addTo(map)
  function update(position: [number, number], o: Observation, date: string, dim: boolean, estimate?: Estimate) {
    const { lng, lat } = marker.getLngLat()
    if (lng !== position[0] || lat !== position[1]) marker.setLngLat(position)
    const earlier = !estimate && o.date !== date
    const inferred = !!(estimate || o.dateNote || o.placeNote || o.date.length !== 10)
    el.classList.toggle('dim', dim)
    line.classList.toggle('dim', dim)
    line.classList.toggle('inferred', inferred)
    button.classList.toggle('previous-pin', earlier)
    button.classList.toggle('estimated-pin', !!estimate)
    const when = estimate ? 'Estimated · ' + dateLabel(date)
      : (earlier ? 'Last known · ' : '') + dateLabel(o.date) + (inferred ? ' (uncertain)' : '')
    const place = estimate ? estimateLabel(estimate) : o.place
    const details = [people[id], affiliation + ' · ' + place, when]
    if (button.dataset.tip !== details.join('\n')) {
      button.setAttribute('aria-label', details.join(', '))
      button.dataset.tip = details.join('\n')
    }
  }
  return { id, marker, button, line, update, remove() { marker.remove(); line.remove() } }
}
type PersonMarker = ReturnType<typeof makePersonMarker>

export function addHistory(map: LibreMap, onError: (error: unknown) => void) {
  const popup = new Popup({ offset: 10, maxWidth: '260px' })
  const controller = new AbortController()
  const labels: Label[] = []
  let visible: Visibility = { Borders: true, Cities: true }
  const pins: PersonMarker[] = []
  let selection: PeopleLayer | undefined
  let fitPending = false
  let pathsVisible = false
  const citiesByName = new Map<string, [number, number]>()
  const update = () => layout(map, labels, visible, pins)

  function showPeople(next?: PeopleLayer) {
    // Date navigation keeps the camera fixed, even if the map data is still loading.
    fitPending = !selection || selection.person !== next?.person || selection.cursor === next?.cursor
    selection = next
    renderPeople()
  }

  function renderPeople() {
    popup.remove()
    const source = map.getSource<GeoJSONSource>('journeys')
    if (!source || !citiesByName.size) return
    const bounds = new LngLatBounds()
    const { pins: sites = [], journeys, estimates, person = '', date = '' } = selection ?? {}
    if (journeys || pathsVisible) {
      const routes = routeFeatures(journeys ?? new Map(), person, citiesByName, estimates)
      source.setData(routes)
      pathsVisible = !!journeys
      if (fitPending) {
        for (const { properties, geometry } of routes.features) {
          if (properties?.dim || geometry.type !== 'LineString') continue
          for (const [lng, lat] of geometry.coordinates) bounds.extend([lng, lat])
        }
      }
    }

    // Keep the same DOM nodes (and keyboard focus) as the clock advances.
    const previous = new Map(pins.splice(0).map(pin => [pin.id, pin]))
    for (const { id, observation } of sites) {
      const estimate = estimates?.get(id)
      const location = estimate ? estimatedPosition(estimate, citiesByName) : citiesByName.get(observation.place)
      if (!location) continue
      if (fitPending) {
        bounds.extend(location)
        // Leave room for the rest of each active journey without panning during playback.
        if (estimate && estimate.progress < 1) {
          const destination = citiesByName.get(estimate.to.place)
          if (destination) bounds.extend(destination)
        }
      }
      const pin = previous.get(id) ?? makePersonMarker(map, location, id, () => selection?.follow(id))
      previous.delete(id)
      pin.update(location, observation, date, !!person && person !== id, estimate)
      pins.push(pin)
    }
    for (const pin of previous.values()) pin.remove()
    if (fitPending && !bounds.isEmpty()) {
      fitPending = false
      map.resize()
      const { clientWidth, clientHeight } = map.getContainer()
      const padding = Math.min(90, clientHeight * 0.34, clientWidth * 0.25)
      map.fitBounds(bounds, { padding, maxZoom: bounds.getWest() !== bounds.getEast() ? 7 : 4, duration: 450, linear: true })
    }
    update()
  }
  function measure() {
    for (const label of labels) {
      label.width = label.text.offsetWidth
      label.height = label.text.offsetHeight
    }
    update()
  }
  async function load() {
    const [cities, realms] = await Promise.all([
      points<Place>('cities', controller.signal), points<Realm>('labels', controller.signal),
    ])
    if (controller.signal.aborted) return
    // Resolve collisions in priority order, with major realms before secondary cities.
    const priority = (p: Place | Realm) => 'rank' in p ? p.rank : p.minZoom < 4 ? 1.5 : 2.5
    const ordered = [...realms, ...cities].sort((a, b) => priority(a.properties) - priority(b.properties))
    for (const point of ordered) {
      labels.push(makeLabel(map, popup, point.geometry.coordinates, point.properties))
    }
    for (const { properties, geometry } of cities) {
      const [lng, lat] = geometry.coordinates
      citiesByName.set(properties.name, [lng, lat])
    }
    if (selection) renderPeople()
    measure()
    document.fonts.ready.then(() => { if (!controller.signal.aborted) measure() })
    map.on('move', update)
    map.on('projectiontransition', update)
    map.on('idle', update)
    map.on('resize', measure)
  }
  map.once('load', () => { if (selection) renderPeople() })
  load().catch(error => { if (!controller.signal.aborted) onError(error) })
  map.on('click', 'territories', ({ features, lngLat }) => {
    if (features?.length) popup.setLngLat(lngLat).setDOMContent(details(features[0].properties.name)).addTo(map)
  })
  return {
    showPeople,
    highlight(id?: string) {
      for (const pin of pins) pin.marker.getElement().classList.toggle('lit', pin.id === id)
    },
    close: () => popup.remove(),
    setVisible(next: Visibility) {
      popup.remove()
      if (next.Borders !== visible.Borders) {
        for (const id of ['territories', 'frontiers']) {
          map.setLayoutProperty(id, 'visibility', next.Borders ? 'visible' : 'none')
        }
      }
      visible = next
      update()
    },
    remove() {
      controller.abort()
      popup.remove()
      for (const pin of pins) pin.remove()
      for (const { marker } of labels) marker.remove()
    },
  }
}
