import { LngLatBounds, Marker, Popup, type Map } from 'maplibre-gl'
import type { FeatureCollection, Point } from 'geojson'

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

function makeLabel(map: Map, popup: Popup, coordinates: number[], p: Place | Realm) {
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
    marker, element, text, city, name: p.name,
    minZoom: city ? [0, 1, 3.25, 4.7][p.rank] : p.minZoom,
    width: 0, height: 0,
  }
}

type Label = ReturnType<typeof makeLabel>

// Keep the anchor on the actual location. Only the name can change sides.
function layout(map: Map, labels: Label[], visible: Visibility, pins: Marker[]) {
  const { clientWidth, clientHeight } = map.getContainer()
  const occupied = pins.map(pin => {
    const { x, y } = map.project(pin.getLngLat())
    const { offsetWidth: width, offsetHeight: height } = pin.getElement()
    const below = pin.getElement().classList.contains('maplibregl-marker-anchor-top')
    return new DOMRect(x - width / 2, below ? y - 3 : y - height, width, height + 3)
  })
  function fits(box: DOMRect) {
    return box.left > 2 && box.top > 2 && box.right < clientWidth - 2 && box.bottom < clientHeight - 2 &&
      !occupied.some(b => box.left < b.right + 4 && box.right > b.left - 4 &&
        box.top < b.bottom + 4 && box.bottom > b.top - 4)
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

type Pin = { place: string, label: string, inferred: boolean, select: () => void }

export function addHistory(map: Map, onError: (error: unknown) => void) {
  const popup = new Popup({ offset: 10, maxWidth: '260px' })
  const controller = new AbortController()
  const labels: Label[] = []
  let visible: Visibility = { Borders: true, Cities: true }
  const pins: Marker[] = []
  let selection: Pin[] = []
  const update = () => layout(map, labels, visible, pins)
  function showPeople(next: Pin[]) {
    selection = next
    popup.remove()
    for (const pin of pins.splice(0)) pin.remove()
    const bounds = new LngLatBounds()
    const located = next.flatMap(pin => {
      const city = labels.find(l => l.city && l.name === pin.place)
      return city ? [{ ...pin, location: city.marker.getLngLat() }] : []
    })
    // Place the two labels on opposite sides of nearby sites such as Ramleh and Jerusalem.
    located.sort((a, b) => b.location.lat - a.location.lat)
    for (const { location, label, inferred, select } of located) {
      const button = document.createElement('button')
      button.className = 'people-pin' + (inferred ? ' inferred' : '')
      button.textContent = label
      button.setAttribute('aria-label', label)
      button.onclick = event => {
        event.stopPropagation()
        select()
      }
      bounds.extend(location)
      const anchor = pins.length ? 'top' : 'bottom'
      pins.push(new Marker({ element: button, anchor, opacityWhenCovered: 0 })
        .setLngLat(location).addTo(map))
    }
    if (pins.length) {
      map.resize()
      map.fitBounds(bounds, { maxZoom: pins.length > 1 ? 7 : 4, duration: 450, linear: true })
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
    if (selection.length) showPeople(selection)
    measure()
    document.fonts.ready.then(() => { if (!controller.signal.aborted) measure() })
    map.on('move', update)
    map.on('idle', update)
    map.on('resize', measure)
  }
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
