import { useEffect, useRef, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, Pause, Play, SkipBack, SkipForward } from 'lucide-react'
import { advance, dateAt, dayNumber, episodeEdge, firstDate, lastDate, stepDate, steps, type Step } from './calendar'
import { dateLabel } from './evidence'

const rates = [1, 3, 7, 14, 30, 90, 180, 365]

export function usePlayback(initialDate: string) {
  // A selected source episode can be a month or window without a specific day.
  const [cursor, setCursor] = useState<number | string>(() => dayNumber(initialDate))
  const [direction, setDirection] = useState(0)
  const [speed, setSpeed] = useState(7)
  const clock = useRef(dayNumber(initialDate))
  const date = typeof cursor === 'number' ? dateAt(cursor) : cursor

  function seek(target: string) {
    setDirection(0)
    setCursor(target.length === 10 ? dayNumber(target) : target)
  }

  function play(sign: number) {
    clock.current = typeof cursor === 'number' ? cursor : dayNumber(episodeEdge(cursor, sign))
    setCursor(clock.current)
    setDirection(sign)
  }

  useEffect(() => {
    if (!direction) return
    let previous = performance.now()
    let frame: number
    function tick(now: number) {
      const elapsed = now - previous
      if (elapsed >= 32) {
        previous = now
        clock.current = advance(clock.current, elapsed, speed * direction)
        setCursor(clock.current)
        if (clock.current === dayNumber(direction > 0 ? lastDate : firstDate)) {
          setDirection(0)
          return
        }
      }
      frame = requestAnimationFrame(tick)
    }
    const pause = () => { if (document.hidden) setDirection(0) }
    document.addEventListener('visibilitychange', pause)
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', pause)
    }
  }, [direction, speed])

  return { date, cursor, direction, speed, setSpeed, seek, play }
}

type Props = {
  playback: ReturnType<typeof usePlayback>
  previous?: string
  next?: string
  dates: string[]
}

export function Transport({ playback, previous, next, dates }: Props) {
  const { date, cursor, direction, speed, setSpeed, seek, play } = playback
  const [step, setStep] = useState<Step>('Day')
  const back = stepDate(date, step, -1), forward = stepDate(date, step, 1)
  const unit = step.toLowerCase()

  return <div className="transport">
    <div className="timeline">
      <button aria-label="Previous observation" title="Previous observation" disabled={!previous}
        onClick={() => previous && seek(previous)}><SkipBack /></button>
      <select aria-label="Observations by date" value={date} onChange={e => seek(e.target.value)}>
        {!dates.includes(date) && <option value={date}>{dateLabel(date)}</option>}
        {dates.map(d => <option key={d} value={d}>{dateLabel(d)}</option>)}
      </select>
      <button aria-label="Next observation" title="Next observation" disabled={!next}
        onClick={() => next && seek(next)}><SkipForward /></button>
      <label className="calendar" title="Choose a specific day">
        <CalendarDays />
        <input type="date" aria-label="Choose a specific day" min={firstDate} max={lastDate}
          value={date.length === 10 ? date : ''}
          onChange={e => { if (e.target.value && e.target.validity.valid) seek(e.target.value) }} />
      </label>
    </div>
    <div className="timeline" role="group" aria-label="Calendar steps">
      <button aria-label={`Previous ${unit}`} title={`Previous ${unit}`} disabled={back === date}
        onClick={() => seek(back)}><ChevronLeft /></button>
      <div className="step-size">
        {steps.map(s => <button key={s} aria-pressed={s === step} onClick={() => setStep(s)}>{s}</button>)}
      </div>
      <button aria-label={`Next ${unit}`} title={`Next ${unit}`} disabled={forward === date}
        onClick={() => seek(forward)}><ChevronRight /></button>
    </div>
    <div className="timeline playback" role="group" aria-label="Playback">
      <button aria-label="Play backwards" title="Play backwards" aria-pressed={direction < 0}
        disabled={cursor === dayNumber(firstDate)} onClick={() => play(-1)}><Play className="reverse" /></button>
      <button aria-label="Pause" title="Pause" disabled={!direction} onClick={() => play(0)}><Pause /></button>
      <button aria-label="Play forwards" title="Play forwards" aria-pressed={direction > 0}
        disabled={cursor === dayNumber(lastDate)} onClick={() => play(1)}><Play /></button>
      <select aria-label="Playback speed" value={speed} onChange={e => setSpeed(Number(e.target.value))}>
        {rates.map(rate => <option key={rate} value={rate}>
          {rate === 365 ? '1 year' : rate === 1 ? '1 day' : rate + ' days'} / second
        </option>)}
      </select>
    </div>
  </div>
}
