import { LngLatBounds, Marker, Popup, type GeoJSONSource, type Map as LibreMap } from 'maplibre-gl'
import type { FeatureCollection, Point } from 'geojson'
import type { Observation } from './evidence'
import { routeFeatures } from './routes'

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
function layout(map: LibreMap, labels: Label[], visible: Visibility, pins: Marker[]) {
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
  // Draw a leader back to the site if a count would overlap another pin.
  for (const pin of pins) {
    const { x, y } = map.project(pin.getLngLat())
    const el = pin.getElement()
    const { offsetWidth: width, offsetHeight: height } = el
    if (!el.classList.contains('compact')) {
      const below = el.classList.contains('maplibregl-marker-anchor-top')
      occupied.push(new DOMRect(x - width / 2, below ? y - 3 : y - height, width, height + 3))
      continue
    }
    if (x < 0 || x > clientWidth || y < 0 || y > clientHeight) continue
    const box = new DOMRect(x - width / 2, y - height / 2, width, height)
    let dx = 0, dy = 0
    for (let i = 0; !fits(box) && i < 64; i++) {
      const radius = 25 * (1 + Math.floor(i / 16))
      dx = Math.round(radius * Math.sin(i * Math.PI / 8))
      dy = -Math.round(radius * Math.cos(i * Math.PI / 8))
      box.x = x + dx - width / 2
      box.y = y + dy - height / 2
    }
    el.style.translate = `${dx}px ${dy}px`
    el.style.setProperty('--length', Math.hypot(dx, dy) + 'px')
    el.style.setProperty('--angle', Math.atan2(-dy, -dx) + 'rad')
    occupied.push(box)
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

export type Pin = {
  place: string
  label?: string
  inferred?: boolean
  earlier: { name: string, date: string }[]
  select: () => void
}

type PeopleLayer = {
  pins: Pin[]
  journeys?: Map<string, Observation[]>
  person: string
  date: string
}

export function addHistory(map: LibreMap, onError: (error: unknown) => void) {
  const popup = new Popup({ offset: 10, maxWidth: '260px' })
  const controller = new AbortController()
  const labels: Label[] = []
  let visible: Visibility = { Borders: true, Cities: true }
  const pins: Marker[] = []
  let selection: PeopleLayer | undefined
  let fitPending = false
  const citiesByName = new Map<string, [number, number]>()
  const update = () => layout(map, labels, visible, pins)

  function showPeople(next?: PeopleLayer) {
    // Date navigation keeps the camera fixed, even if the map data is still loading.
    fitPending = !selection || selection.person !== next?.person || selection.date === next?.date
    selection = next
    renderPeople()
  }

  function renderPeople() {
    popup.remove()
    for (const pin of pins.splice(0)) pin.remove()
    const source = map.getSource<GeoJSONSource>('journeys')
    if (!source || !citiesByName.size) return
    const bounds = new LngLatBounds()
    const { pins: sites = [], journeys, person = '' } = selection ?? {}
    const routes = routeFeatures(journeys ?? new Map(), person, citiesByName)
    source.setData(routes)
    let hasPath = false
    let arrivingFromNorth = false
    for (const { properties, geometry } of routes.features) {
      if (properties?.dim || geometry.type !== 'LineString') continue
      hasPath = true
      arrivingFromNorth = geometry.coordinates[0][1] > geometry.coordinates.at(-1)![1]
      for (const [lng, lat] of geometry.coordinates) bounds.extend([lng, lat])
    }

    const located = sites.flatMap(pin => {
      const location = citiesByName.get(pin.place)
      return location ? [{ ...pin, location }] : []
    })
    // Keep neighbouring current sites (Ramleh and Jerusalem) on opposite sides.
    located.sort((a, b) => Number(!!b.label) - Number(!!a.label) || b.location[1] - a.location[1])
    for (const { location, place, label, earlier, inferred, select } of located) {
      const button = document.createElement('button')
      button.className = 'people-pin' + (inferred ? ' inferred' : '')
      if (label) button.textContent = label
      const compact = !person && !label
      if (earlier.length) {
        const badge = document.createElement('span')
        badge.className = 'last-badge'
        badge.textContent = person ? `${place} · ${earlier[0].date}` : String(earlier.length)
        button.append(badge)
        const names = earlier.map(e => `${e.name} · ${e.date}`)
        button.title = [place + ' · Last known', ...names].join('\n')
        button.setAttribute('aria-label', [label, button.title].filter(Boolean).join(' · '))
        if (!label) button.classList.add('previous-pin')
        if (compact) button.classList.add('compact')
      } else if (label) button.setAttribute('aria-label', label)
      button.onclick = event => {
        event.stopPropagation()
        select()
      }
      bounds.extend(location)
      const below = person ? arrivingFromNorth : pins.length > 0
      const anchor = compact ? 'center' : below ? 'top' : 'bottom'
      pins.push(new Marker({ element: button, anchor, opacityWhenCovered: 0 })
        .setLngLat(location).addTo(map))
    }
    if (fitPending && !bounds.isEmpty()) {
      fitPending = false
      map.resize()
      const { clientWidth, clientHeight } = map.getContainer()
      const padding = Math.min(90, clientHeight * 0.34, clientWidth * 0.25)
      map.fitBounds(bounds, { padding, maxZoom: hasPath || pins.length > 1 ? 7 : 4, duration: 450, linear: true })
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
