import account from './first-crusade.json' with { type: 'json' }

export const people: Record<string, string> = account.people
export const video = account.video

export type Observation = {
  date: string
  place: string
  at: string
  actions: Partial<Record<keyof typeof account.people, string>>
  dateNote?: string
  placeNote?: string
}

export const observations: Observation[] = account.observations

export function videoLink(at: string) {
  const [h, m, s] = at.split(':').map(Number)
  return `${video}&t=${h * 3600 + m * 60 + s}s`
}

// Preserve the narrator's calendar. A month or window means "sometime within".
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export function dateLabel(date: string) {
  const parts = date.split('/')
  const [start, end] = parts
  return parts.map((part, index) => {
    const [year, month, day] = part.split('-').map(Number)
    if (end && index === 0 && start.slice(0, 4) === end.slice(0, 4)) {
      return start.slice(0, 7) === end.slice(0, 7) ? String(day) : `${day} ${months[month - 1]}`
    }
    return `${day ? day + ' ' : ''}${months[month - 1]} ${year}`
  }).join('–')
}

export function timeline(person: string, date: string) {
  const entries = observations.filter(o => !person || Object.hasOwn(o.actions, person))
  const dates = [...new Set(entries.map(o => o.date))]
  const current = entries.filter(o => o.date === date)
  const related = dates.filter(key => {
    if (date.length !== 10) return false
    const [from, to] = key.split('/')
    return to ? from <= date && date <= to : key === date.slice(0, 7)
  })
  return {
    dates, current, related, entries,
    previous: dates.filter(d => d < date).at(-1),
    next: dates.find(d => d > date),
  }
}
