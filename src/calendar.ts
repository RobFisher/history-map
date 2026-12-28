// UTC day numbers let the playback clock retain a fraction of a day regardless
// of the viewer's time zone. The campaign uses the dates as narrated.
const msPerDay = 86_400_000
export const firstDate = '1095-01-01'
export const lastDate = '1099-12-31'
export const steps = ['Day', 'Week', 'Month', 'Year'] as const
export type Step = typeof steps[number]

export function dayNumber(date: string) {
  return Date.parse(date) / msPerDay
}

export function dateAt(time: number) {
  return new Date(Math.floor(time) * msPerDay).toISOString().slice(0, 10)
}

// Step out of an uncertain episode from its near edge in the chosen direction.
export function episodeEdge(date: string, direction: number) {
  if (date.length === 7) {
    if (direction < 0) return date + '-01'
    const [year, month] = date.split('-').map(Number)
    return dateAt(Date.UTC(year, month, 0) / msPerDay)
  }
  return date.split('/').at(direction < 0 ? 0 : -1)!
}

export function stepDate(date: string, unit: Step, direction: number) {
  const day = new Date(episodeEdge(date, direction))
  if (unit === 'Day' || unit === 'Week') {
    day.setUTCDate(day.getUTCDate() + direction * (unit === 'Week' ? 7 : 1))
  } else {
    const target = day.getUTCMonth() + direction * (unit === 'Year' ? 12 : 1)
    const last = new Date(Date.UTC(day.getUTCFullYear(), target + 1, 0)).getUTCDate()
    day.setUTCMonth(target, Math.min(day.getUTCDate(), last))
  }
  const result = day.toISOString().slice(0, 10)
  return result < firstDate ? firstDate : result > lastDate ? lastDate : result
}

export function advance(time: number, elapsedMs: number, daysPerSecond: number) {
  return Math.max(dayNumber(firstDate), Math.min(dayNumber(lastDate), time + elapsedMs * daysPerSecond / 1000))
}
