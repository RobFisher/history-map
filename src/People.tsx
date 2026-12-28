import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronRight, ExternalLink, X } from 'lucide-react'
import { Transport, usePlayback } from './Transport'
import { dateAt } from './calendar'
import { estimateLabel, positionsAt, type Estimate } from './travel'
import type { addHistory } from './history'
import { badge, borders } from './badges'
import { dateLabel, movement, people, timeline, videoLink } from './evidence'

const allDates = timeline('', '').dates

type Props = { history: ReturnType<typeof addHistory>, close: () => void }

function Shield({ id }: { id: string }) {
  const { initials, field, border, affiliation } = badge(id)
  return <span className="shield" data-initials={initials} title={affiliation}
    style={{ backgroundColor: border, color: field }} aria-hidden="true" />
}

export function People({ history, close }: Props) {
  const [person, setPerson] = useState('')
  const playback = usePlayback('1097-09-22')
  const { date, cursor, seek, direction } = playback
  const [interpolate, setInterpolate] = useState(true)
  const [paths, setPaths] = useState(false)
  const [lastKnown, setLastKnown] = useState(false)
  const list = useRef<HTMLDivElement>(null)
  const { current, previous, next, related, entries, dates } = useMemo(() => timeline(person, date), [person, date])
  const availableDates = paths || lastKnown ? allDates : dates
  const { journeys, reported, earlier } = useMemo(() => movement(date), [date])
  const estimates = interpolate ? positionsAt(cursor) : new Map<string, Estimate>()
  const recorded = new Set(reported.map(pin => pin.id))
  const allEstimated = [...estimates.values()].filter(e => !recorded.has(e.id))
  const allCarried = lastKnown ? earlier.filter(e => !estimates.has(e.id)) : []
  // Following someone filters the panel, but the map keeps everyone on this date.
  const estimated = allEstimated.filter(e => !person || person === e.id)
  const carried = allCarried.filter(e => !person || person === e.id)
  const hasPath = [...journeys].some(([id, stops]) =>
    (!person || person === id) && stops.some(o => o.place !== stops[0].place)) ||
    [...estimates.values()].some(e => (!person || person === e.id) && e.from.place !== e.to.place && e.progress > 0)

  function follow(id: string) {
    setPerson(id)
    const itinerary = timeline(id, date)
    if (id && !paths && !lastKnown && !estimates.has(id) && !itinerary.current.length) seek(itinerary.dates[0])
  }

  useEffect(() => () => history.showPeople(), [history])

  useEffect(() => {
    if (!direction) list.current!.scrollTop = 0
  }, [person, date, paths, lastKnown, interpolate])

  useEffect(() => {
    const pins = [...reported]
    for (const { id, last } of allCarried) pins.push({ id, observation: last })
    for (const { id, from } of allEstimated) pins.push({ id, observation: from })
    history.showPeople({ pins, estimates, cursor, journeys: paths ? journeys : undefined, person, date, follow })
  }, [history, person, cursor, paths, lastKnown, interpolate])

  function personButton(id: string) {
    return {
      id: 'person-' + id,
      title: person ? 'Show everyone on this date' : 'Follow this person',
      onClick: () => follow(person ? '' : id),
      onMouseEnter: () => history.highlight(id),
      onMouseLeave: () => history.highlight(),
      onFocus: () => history.highlight(id),
      onBlur: () => history.highlight(),
    }
  }

  return (
    <aside className="people" aria-label="People">
      <div className="people-title">
        <h2>People</h2>
        <span>Kings and Generals · Unverified</span>
        <button aria-label="Close people" onClick={close}><X /></button>
        <select aria-label="Follow a person" value={person} onChange={e => follow(e.target.value)}>
          <option value="">All people</option>
          {Object.entries(people).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </div>
      <Transport playback={playback} previous={previous} next={next} dates={availableDates} />
      <div className="movement-options">
        <label className="estimate-option"><input type="checkbox" checked={interpolate} onChange={e => setInterpolate(e.target.checked)} />Estimates</label>
        <label><input type="checkbox" checked={paths} onChange={e => setPaths(e.target.checked)} />Paths</label>
        <label className="last-option"><input type="checkbox" checked={lastKnown} onChange={e => setLastKnown(e.target.checked)} />Last known</label>
      </div>
      <div className="observations" ref={list} aria-live={direction ? 'off' : 'polite'}>
        {paths && <p className="path-key">
          {hasPath ? 'Dotted paths follow estimated great-circle routes.'
            : 'No path to show yet.'}
        </p>}
        {!current.length && !estimated.length && !carried.length && <p>No observation for this day.</p>}
        {current.map(o => (
          <section key={o.at} id={o.at} tabIndex={-1}>
            <div className="place-title">
              <h3>{o.place}</h3>
              <a href={videoLink(o.at)} target="_blank" rel="noreferrer">{o.at} <ExternalLink /></a>
            </div>
            {o.date.length === 7 && <p className="note">Month only · Day unknown</p>}
            {o.dateNote && <p className="note">Inferred date · {o.dateNote}</p>}
            {o.placeNote && <p className="note">Inferred place · {o.placeNote}</p>}
            {Object.entries(o.actions).map(([id, action]) => (!person || person === id) &&
              <div key={id} className="action">
                <button {...personButton(id)}><Shield id={id} />{people[id]}</button>
                <p>{action}</p>
                {estimates.has(id) && <p className="note">Estimated travel · {estimateLabel(estimates.get(id)!)}</p>}
              </div>
            )}
          </section>
        ))}
        {estimated.length > 0 &&
          <section className="estimates">
            <h3>Estimated positions</h3>
            <p>Gold diamonds mark assumed routes and stays.</p>
            {estimated.map(e => (
              <div key={e.id} className="last-row">
                <button {...personButton(e.id)}>
                  <Shield id={e.id} />
                  <span>{people[e.id]}<small>{estimateLabel(e)}</small>
                    {e.from.place !== e.to.place && e.progress < 1 &&
                      <small>{dateLabel(dateAt(e.depart))} – {dateLabel(dateAt(e.arrive))}</small>}
                  </span>
                </button>
              </div>
            ))}
          </section>}
        {carried.length > 0 &&
          <section className="last-known">
            <h3>Last known</h3>
            <p>A blue clock marks an earlier report.</p>
            {carried.map(({ id, last }) => (
              <div key={id} className="last-row">
                <button {...personButton(id)}>
                  <Shield id={id} />
                  <span>{people[id]}<small>{last.place} · {dateLabel(last.date)}</small></span>
                </button>
                <a href={videoLink(last.at)} target="_blank" rel="noreferrer" aria-label={`Source for ${people[id]}`}><ExternalLink /></a>
              </div>
            ))}
          </section>}
        {related.map(d => <button className="related" key={d} onClick={() => seek(d)}>
          Uncertain day · {dateLabel(d)} <ChevronRight />
        </button>)}
        {person && entries.length > 1 &&
          <nav className="itinerary" aria-label="Recorded stops">
            <h4>Recorded stops</h4>
            {entries.map(o => (
              <button key={o.date} aria-current={o.date === date ? 'date' : undefined}
                onClick={() => seek(o.date)}>
                {o.place} <span>{dateLabel(o.date)}</span>
              </button>
            ))}
          </nav>}
        <div className="caveat">
          <h4>Affiliation by shield rim</h4>
          <div className="rim-key">
            {Object.entries(borders).map(([name, colour]) =>
              <span key={name}><i style={{ borderColor: colour }} />{name}</span>)}
          </div>
          <p>Shields are modern map symbols. A dashed line to a site indicates an uncertain date or place.</p>
        </div>
      </div>
    </aside>
  )
}
