import { dayNumber, episodeEdge } from './calendar.ts'
import { deathsBy, observations, type Observation } from './evidence.ts'

// Editorial timing only. Key each exception by the person and the observation
// they leave. Long gaps between reports needn't mean years spent on the road.
const timing: Record<string, Record<string, { depart: string, arrive?: string }>> = {
  urban: { '1095-11-17': { depart: '1099-05-01' } },
  hugh: {
    '1096-02': { depart: '1096-08-01' },
    '1096-12-12/1096-12-23': { depart: '1097-04-26', arrive: '1097-10-20' },
  },
  alexios: { '1096-07-12/1096-08-06': { depart: '1098-05-01' } },
  'peter-hermit': { '1096-07-12/1096-08-06': { depart: '1097-04-26', arrive: '1099-06-07' } },
  godfrey: {
    '1096-12-12/1096-12-23': { depart: '1097-04-26' },
    '1098-06-28': { depart: '1099-01-15', arrive: '1099-06-07' },
  },
  raymond: {
    '1097-04-26': { depart: '1097-04-26', arrive: '1097-10-20' },
    '1098-06-28': { depart: '1099-01-15' },
    '1099-02-14': { depart: '1099-05-07', arrive: '1099-06-07' },
    '1099-07-15': { depart: '1099-08-09' },
  },
  tancred: {
    '1098-04': { depart: '1099-01-15' },
    '1099-07-15': { depart: '1099-08-09' },
  },
  'peter-bartholomew': { '1098-06-10': { depart: '1099-01-15' } },
}

// Use the same cutoff as the last-known layer for imprecise observations.
function anchor(date: string) {
  return dayNumber(episodeEdge(date, 1)) + (date.length === 7 ? 1 : 0)
}

type Leg = {
  id: string
  from: Observation
  to: Observation
  depart: number
  arrive: number
  end: number
}

function buildLegs() {
  const last = new Map<string, Observation>()
  const legs: Leg[] = []
  for (const to of observations) {
    for (const id of Object.keys(to.actions)) {
      const from = last.get(id)
      last.set(id, to)
      if (!from) continue
      const override = timing[id]?.[from.date]
      const end = anchor(to.date)
      const depart = override ? dayNumber(override.depart) : anchor(from.date)
      const arrive = override?.arrive ? dayNumber(override.arrive) : dayNumber(episodeEdge(to.date, 1))
      if (!(anchor(from.date) <= depart && depart < arrive && arrive <= end)) {
        throw new Error(`Invalid travel dates for ${id} from ${from.date}`)
      }
      legs.push({ id, from, to, depart, arrive, end })
    }
  }
  return legs
}

const legs = buildLegs()
export type Estimate = Leg & { progress: number }

export function positionsAt(time: number | string) {
  const estimates = new Map<string, Estimate>()
  if (typeof time === 'string') return estimates
  for (const leg of legs) {
    const { id, from, depart, arrive, end } = leg
    if (time < depart || time >= end) continue
    // An exact observation takes precedence until the person starts moving.
    if (from.date.length === 10 && Math.floor(time) === dayNumber(from.date) &&
        (time === depart || from.place === leg.to.place)) continue
    if (deathsBy[id] && time >= dayNumber(deathsBy[id].date)) continue
    const progress = Math.min(1, (time - depart) / (arrive - depart))
    estimates.set(id, { ...leg, progress })
  }
  return estimates
}

export function estimateLabel({ from, to, progress }: Estimate) {
  return from.place === to.place || progress === 1 ? to.place : `${from.place} → ${to.place}`
}
