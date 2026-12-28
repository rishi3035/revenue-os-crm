// One event stream per staff member per workday. The HTTP adapter supplies its own clock.
// Milliseconds are kept until display to avoid rounding every pulse to a minute.
const activityClock = (() => {
  const timeout = 25000,
    idle = 300000,
    review = 1800000
  function record(shifts, event, ts) {
    const { type, tab } = event
    let s = shifts.at(-1)
    if (type === 'in') {
      if (!s || s.out)
        shifts.push({ start: ts, seen: ts, mode: 'away', spans: [] })
      return
    }
    if (!s || s.out || ts < s.seen) return
    if (type === 'note') {
      s.note = event.note.trim().slice(0, 240)
      return
    }
    // A background tab cannot stop or extend another tab's active interval.
    if ((type === 'idle' || type === 'away') && s.tab !== tab) return
    if (s.mode === 'active' && ts - s.seen <= timeout) {
      const span = s.spans.at(-1)
      if (span?.[1] === s.seen) span[1] = ts
      else if (ts > s.seen) s.spans.push([s.seen, ts])
    }
    s.seen = ts
    s.mode = type
    s.tab = tab
    if (type === 'out') s.out = ts
  }
  function totals(shifts, ts, current = true) {
    let active = 0,
      elapsed = 0,
      longest = 0,
      gaps = []
    const last = shifts.at(-1)
    const live =
      last &&
      !last.out &&
      current &&
      last.mode === 'active' &&
      ts - last.seen <= timeout
    function gap(a, b) {
      if (b <= a) return
      gaps.push([a, b])
      longest = Math.max(longest, b - a)
    }
    for (const s of shifts) {
      const end = Math.max(s.start, s.out ?? (current ? ts : s.seen))
      elapsed += end - s.start
      let cursor = s.start
      for (const [from, to] of s.spans) {
        gap(cursor, from)
        active += to - from
        cursor = to
      }
      if (s === last && live) {
        gap(cursor, s.seen)
        active += Math.max(0, end - s.seen)
      } else gap(cursor, end)
    }
    const missing = last && !last.out && !current
    const state = !last
      ? 'No tracking'
      : last.out
        ? 'Checked out'
        : missing
          ? 'No check-out'
          : live
            ? 'In CRM'
            : last.mode === 'idle'
              ? 'Idle'
              : 'Away'
    return {
      active,
      elapsed,
      away: Math.max(0, elapsed - active),
      longest,
      gaps,
      state,
      live,
      missing,
      flag: missing || longest >= review,
    }
  }
  return { record, totals, timeout, idle, review }
})()
if (typeof module !== 'undefined' && module.exports)
  module.exports = activityClock
