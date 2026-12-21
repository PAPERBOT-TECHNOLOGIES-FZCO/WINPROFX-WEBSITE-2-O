import { useEffect, useState } from 'react'

const cms = import.meta.env.VITE_CMS_URL || 'https://cms.winprofx.com'
const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: 'UTC' })
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC',
})

function expandHoliday({ date, timezone, title, schedules }) {
  const instant = new Date(date + 'T00:00:00Z')
  const localNow = new Date(Date.now() + Number(timezone.slice(3)) * 3600000)
  return schedules.map(({ market, instrument, impact, time }) => ({
    category: market,
    market: instrument ? market + ' – ' + instrument : market,
    event: title,
    impact: ['Early Close', 'Late Open'].includes(impact) ? impact + ' @ ' + time : impact,
    date: dateFormat.format(instant),
    day: weekday.format(instant),
    month: date.slice(0, 7),
    past: date < localNow.toISOString().slice(0, 10),
    timezone,
  }))
}

export default function useHolidayCalendar() {
  const [state, setState] = useState({ rows: [], loading: true })
  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const response = await fetch(cms + '/api/holiday-calendar?site=winprofx', {
          signal: controller.signal,
        })
        if (!response.ok) throw new Error('Calendar unavailable')
        const { data } = await response.json()
        setState({ rows: data.flatMap(expandHoliday) })
      } catch {
        if (!controller.signal.aborted) setState({ rows: [], error: true })
      }
    }
    load()
    return () => controller.abort()
  }, [])
  return state
}
