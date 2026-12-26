import { useEffect, useRef, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, ExternalLink, X } from 'lucide-react'
import type { addHistory } from './history'
import { badge, borders } from './badges'
import { dateLabel, movement, people, timeline, videoLink } from './evidence'

type Props = { history: ReturnType<typeof addHistory>, close: () => void }

function Shield({ id }: { id: string }) {
  const { initials, field, border, affiliation } = badge(id)
  return <span className="shield" data-initials={initials} title={affiliation}
    style={{ backgroundColor: border, color: field }} aria-hidden="true" />
}

export function People({ history, close }: Props) {
  const [person, setPerson] = useState('')
  const [date, setDate] = useState('1097-09-22')
  const [paths, setPaths] = useState(false)
  const [lastKnown, setLastKnown] = useState(false)
  const list = useRef<HTMLDivElement>(null)
  const { current, previous, next, related, entries } = timeline(person, date)
  const { dates } = timeline(paths || lastKnown ? '' : person, date)
  const { journeys, earlier } = movement(date)
  const carried = lastKnown ? earlier.filter(e => !person || e.id === person) : []
  const hasPath = [...journeys].some(([id, stops]) =>
    (!person || person === id) && stops.some(o => o.place !== stops[0].place))

  function follow(id: string) {
    setPerson(id)
    const itinerary = timeline(id, date)
    if (!paths && !lastKnown && !itinerary.current.length) setDate(itinerary.dates[0])
  }

  useEffect(() => () => history.showPeople(), [history])

  useEffect(() => {
    list.current!.scrollTop = 0
    const pins = current.flatMap(observation =>
      (person ? [person] : Object.keys(observation.actions)).map(id => ({ id, observation })))
    for (const { id, last } of carried) pins.push({ id, observation: last })
    history.showPeople({ pins, journeys: paths ? journeys : undefined, person, date })
  }, [history, person, date, paths, lastKnown])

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
      </div>
      <select aria-label="Follow a person" value={person} onChange={e => follow(e.target.value)}>
        <option value="">All people</option>
        {Object.entries(people).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select>
      <div className="timeline">
        <button aria-label="Previous observation" disabled={!previous}
          onClick={() => previous && setDate(previous)}><ChevronLeft /></button>
        <select aria-label="Observations by date" value={date} onChange={e => setDate(e.target.value)}>
          {!dates.includes(date) && <option value={date}>{dateLabel(date)}</option>}
          {dates.map(d => <option key={d} value={d}>{dateLabel(d)}</option>)}
        </select>
        <button aria-label="Next observation" disabled={!next}
          onClick={() => next && setDate(next)}><ChevronRight /></button>
        <label className="calendar" title="Choose a specific day">
          <CalendarDays />
          <input type="date" aria-label="Choose a specific day" min="1095-01-01" max="1099-12-31"
            value={date.length === 10 ? date : ''}
            onChange={e => { if (e.target.value && e.target.validity.valid) setDate(e.target.value) }} />
        </label>
      </div>
      <div className="movement-options">
        <label><input type="checkbox" checked={paths} onChange={e => setPaths(e.target.checked)} />Paths</label>
        <label className="last-option"><input type="checkbox" checked={lastKnown} onChange={e => setLastKnown(e.target.checked)} />Last known</label>
      </div>
      <div className="observations" ref={list} aria-live="polite">
        {paths && <p className="path-key">
          {hasPath ? 'Dotted paths show great-circle estimates between recorded stops.'
            : 'A path needs two different places recorded by this date.'}
        </p>}
        {!current.length && !carried.length && <p>No observation for this day.</p>}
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
              </div>
            )}
          </section>
        ))}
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
        {related.map(d => <button className="related" key={d} onClick={() => setDate(d)}>
          Uncertain day · {dateLabel(d)} <ChevronRight />
        </button>)}
        {person && entries.length > 1 &&
          <nav className="itinerary" aria-label="Recorded stops">
            <h4>Recorded stops</h4>
            {entries.map(o => (
              <button key={o.date} aria-current={o.date === date ? 'date' : undefined}
                onClick={() => setDate(o.date)}>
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
