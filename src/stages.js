// Stable IDs are shared by the offline CRM and the private service.
const deferredStage = 13
function salesStages(hmw) {
  const labels = hmw
    ? ['New lead', 'Scan completed', 'Score shared', 'Follow-up in progress',
       'Trial verified', 'Proposal sent', 'Closed won', 'Not interested']
    : ['New lead', 'Follow-up call', 'Email sent', 'Demo scheduled',
       'Qualified lead', 'MOU sent', 'Closed won', 'Not interested',
       'Awaiting demo confirmation', 'MOU signed', 'Pilot in progress',
       'Payment received', 'Demo completed']
  labels[deferredStage] = 'Follow up later'
  const order = hmw
    ? [7, deferredStage, 0, 1, 2, 3, 4, 5, 6]
    : [7, deferredStage, 0, 1, 2, 8, 3, 12, 5, 9, 4, 10, 11, 6]
  return { labels, order }
}

// Clamp to the last day of shorter months, preserving the local call time.
function callbackMonth(months, start = new Date()) {
  const date = new Date(start)
  const wanted = date.getDate()
  date.setMonth(date.getMonth() + months + 1, 0)
  date.setDate(Math.min(wanted, date.getDate()))
  date.setSeconds(0, 0)
  return date
}

if (typeof module !== 'undefined') module.exports = { salesStages, deferredStage, callbackMonth }
