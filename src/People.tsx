import { useEffect, useRef, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, ExternalLink, X } from 'lucide-react'
import type { addHistory } from './history'
import { dateLabel, people, timeline, videoLink } from './evidence'

type Props = { history: ReturnType<typeof addHistory>, close: () => void }

export function People({ history, close }: Props) {
  const [person, setPerson] = useState('')
  const [date, setDate] = useState('1097-09-22')
  const list = useRef<HTMLDivElement>(null)
  const { dates, current, previous, next, related, entries } = timeline(person, date)

  function follow(id: string) {
    setPerson(id)
    const itinerary = timeline(id, date)
    if (!itinerary.current.length) setDate(itinerary.dates[0])
  }

  useEffect(() => {
    list.current!.scrollTop = 0
    history.showPeople(current.map(o => {
      const ids = person ? [person] : Object.keys(o.actions)
      const who = ids.length === 1 ? people[ids[0]] : ids.length + ' people'
      return {
        place: o.place,
        label: `${o.place} · ${who}`,
        inferred: !!(o.dateNote || o.placeNote || o.date.length !== 10),
        select: () => document.getElementById(o.at)?.focus(),
      }
    }))
    return () => history.showPeople([])
  }, [history, person, date])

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
          {!current.length && <option value={date}>{dateLabel(date)}</option>}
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
      <div className="observations" ref={list} aria-live="polite">
        {!current.length && <p>No observation for this day. Use the arrows to jump to a recorded date.</p>}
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
                <button title={person ? 'Show everyone on this date' : 'Follow this person'}
                  onClick={() => follow(person ? '' : id)}>{people[id]}</button>
                <p>{action}</p>
              </div>
            )}
          </section>
        ))}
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
        <p className="caveat">Pins mark the nearest city or site. Dashed pins indicate an uncertain date or place. Gaps in the account are left open.</p>
      </div>
    </aside>
  )
}
