import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Globe, Map as MapIcon, Minus, Plus, RotateCcw, Scan, Crosshair, Info, X, Check } from 'lucide-react'
import { Map, setWorkerUrl } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { geography } from './geography'
import { addHistory, formatCoordinates, type Visibility } from './history'
import { People } from './People'
import { video } from './evidence'
import './style.css'

setWorkerUrl(workerUrl)

type View = 'globe' | 'mercator'

function initialView(view: View, container: HTMLElement): { center: [number, number], zoom: number } {
  const { clientWidth: width, clientHeight: height } = container
  if (view === 'globe') {
    return { center: [14, 34], zoom: Math.log2(Math.min(width, height) / 180) }
  }
  // Fit Iberia through the Levant on desktop. Start closer to central Europe on phones.
  const pixelsPerDegree = Math.min(width / (width < 700 ? 38 : 60), height / 44)
  return { center: [14, 46.1], zoom: Math.log2(pixelsPerDegree * 360 / 512) }
}

function App() {
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<Map | null>(null)
  const coordinates = useRef<HTMLSpanElement>(null)
  const [view, setView] = useState<View>('mercator')
  const [visible, setVisible] = useState({ Borders: true, Cities: true })
  const [showPeople, setShowPeople] = useState(false)
  const history = useRef<ReturnType<typeof addHistory> | null>(null)
  const sources = useRef<HTMLDialogElement>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let instance: Map
    try {
      instance = new Map({
        container: container.current!,
        style: geography,
        ...initialView('mercator', container.current!),
        minZoom: -2,
        renderWorldCopies: false,
        maxZoom: 7,
        maxPitch: 0,
        dragRotate: false,
        attributionControl: false,
        canvasContextAttributes: { antialias: true },
      })
    } catch (err) {
      console.error(err)
      setError('Could not start the map. Check that WebGL 2 is enabled in your browser.')
      return
    }
    map.current = instance
    const reportError = (error: unknown) => {
      console.error(error)
      setError('Some map data could not load. Refresh to try again.')
    }
    history.current = addHistory(instance, reportError)
    instance.touchZoomRotate.disableRotation()
    instance.keyboard.disableRotation()
    function updateCoordinates() {
      coordinates.current!.textContent = formatCoordinates(instance.getCenter().wrap())
    }
    updateCoordinates()
    instance.on('move', updateCoordinates)
    instance.on('error', ({ error }) => reportError(error))
    return () => {
      history.current?.remove()
      map.current = null
      instance.remove()
    }
  }, [])

  function switchView(next: View) {
    if (view === next || !map.current) return
    history.current?.close()
    map.current.setProjection({ type: next })
    if (!showPeople) map.current.jumpTo(initialView(next, container.current!))
    setView(next)
  }

  function toggle(group: keyof Visibility) {
    const next = { ...visible, [group]: !visible[group] }
    history.current?.setVisible(next)
    setVisible(next)
  }

  return (
    <>
      <header>
        <h1><img src="/compass.svg" alt="" />History Map</h1>
        <div className="period">The First Crusade <span>{showPeople && 'Base map · '}1096 CE</span></div>
        <div className="projections panel" role="group" aria-label="Map projection">
          <button aria-pressed={view === 'globe'} onClick={() => switchView('globe')}>
            <Globe />Globe
          </button>
          <button aria-pressed={view === 'mercator'} onClick={() => switchView('mercator')}>
            <MapIcon />Flat map
          </button>
        </div>
      </header>
      <main>
        <div ref={container} className="map" />
        {showPeople && history.current && <People history={history.current} close={() => setShowPeople(false)} />}
        <div className="controls" role="group" aria-label="Map controls">
          <button title="Reset view" aria-label="Reset view" className="panel"
            onClick={() => {
              history.current?.close()
              map.current?.easeTo(initialView(view, container.current!))
            }}><RotateCcw /></button>
          <div className="zoom panel">
            <button title="Zoom in" aria-label="Zoom in" onClick={() => map.current?.zoomIn()}><Plus /></button>
            <button title="Zoom out" aria-label="Zoom out" onClick={() => map.current?.zoomOut()}><Minus /></button>
          </div>
          {document.fullscreenEnabled &&
            <button title="Toggle fullscreen" aria-label="Toggle fullscreen" className="panel"
              onClick={() => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()}>
              <Scan />
            </button>}
        </div>
      </main>
      <footer>
        <div className="layers" role="group" aria-label="Map layers">
          {(['Borders', 'Cities'] as const).map(group => (
            <button key={group} aria-pressed={visible[group]} onClick={() => toggle(group)}>
              <span>{visible[group] && <Check />}</span>{group}
            </button>
          ))}
          <button aria-pressed={showPeople} onClick={() => setShowPeople(!showPeople)}>
            <span>{showPeople && <Check />}</span>People
          </button>
        </div>
        <div className="position" title="Map centre"><Crosshair /><span ref={coordinates} /></div>
        <button className="sources" onClick={() => sources.current?.showModal()}>
          <Info /><span>Approximate borders · </span>Sources
        </button>
      </footer>
      <dialog ref={sources} aria-labelledby="sources-title">
        <button aria-label="Close" onClick={() => sources.current?.close()}><X /></button>
        <h2 id="sources-title">Map sources</h2>
        <p>The base map shows the <a href="https://www.worldhistory.org/First_Crusade/">First Crusade</a> in 1096. Borders stay fixed when you change the date.</p>
        <h3>People</h3>
        <p>Selected episodes from a transcript of the <a href={video}>Kings and Generals documentary</a>, 1095–1099.
          These accounts have not been independently verified. Times link to the video. Dates follow the narration without calendar conversion.
          A range means the event occurred sometime within it. City points stand in for nearby camps and battlefields.</p>
        <p>Gold diamonds mark estimated positions. The animation assumes travel dates, steady speeds and some stays
          between reports. Dotted paths follow great-circle arcs and may cross water or mountains.
          Turn off Estimates to hide these positions. Blue clocks mark earlier reports.</p>
        <p>Shield initials and colours are modern identifiers. Rim colours group people by broad campaign affiliation.
          Each line connects a shield to its map position. Its length has no historical meaning.</p>
        <h3>Borders</h3>
        <p>Adapted from <a href="https://doi.org/10.5281/zenodo.24518977">Cliopatria v0.2.2</a> by Ed Chalstrey and James Bennett, Seshat Global History Databank
          {' '}(<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>). We selected and coloured 66 territories. Borders are approximate, and unshaded areas fall outside this reconstruction.</p>
        <h3>Cities</h3>
        <p>Selected centres and campaign sites. Population estimates come from
          {' '}<a href="https://doi.org/10.17026/DANS-XZY-U62Q">E. Buringh</a> for 1100, the nearest sample. Some are inferred. Additional locations come from
          {' '}<a href="https://www.wikidata.org/">Wikidata</a>. Both datasets are CC0.</p>
        <h3>Physical geography</h3>
        <p>Made with <a href="https://www.naturalearthdata.com/">Natural Earth</a>. Modern coastlines and lakes stand in for medieval geography.</p>
      </dialog>
      {error && <p role="alert">{error}</p>}
    </>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
