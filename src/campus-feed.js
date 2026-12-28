// Shared by the private server, same-origin sites and the local file reader.
// Read the embedded JSON only. Never insert a source document into the DOM.
const campusFeed = (() => {
  const url = 'https://aiviintelligence.com/campus-sales/'
  const limit = 2 * 1024 * 1024
  const text = (value) => typeof value === 'string'
  const has = (obj, keys) => keys.every((key) => text(obj?.[key + '_en']))
  const list = (items, valid) =>
    Array.isArray(items) && items.length && items.every(valid)

  function validate(data) {
    const valid =
      list(data?.pillars, (p) => has(p, ['title', 'desc'])) &&
      list(data.personas, (p) => has(p, ['persona', 'fear', 'quote'])) &&
      has(data.elevator, ['problem', 'solution']) &&
      list(
        data.scripts,
        (s) =>
          has(s, ['title']) &&
          list(s.acts, (a) => has(a, ['title']) && list(a.paras_en, text)),
      ) &&
      list(data.battlecard?.headers_en, text) &&
      list(data.battlecard.rows, (row) => list(row, text)) &&
      list(
        data.categories,
        (c) => has(c, ['short']) && Number.isInteger(c.id),
      ) &&
      list(
        data.qas,
        (q) => has(q, ['q', 'l', 'r']) && Number.isInteger(q.catIndex),
      )
    if (!valid) throw new Error('Unrecognized CampusOS playbook format')
    return data
  }
  function parse(html) {
    if (html.length > limit) throw new Error('Playbook exceeds size limit')
    const block = html.match(
      /<script\b(?=[^>]*\bid=["']app-data["'])(?=[^>]*\btype=["']application\/json["'])[^>]*>([\s\S]*?)<\/script\s*>/i,
    )
    if (!block) throw new Error('Missing playbook data')
    return validate(JSON.parse(block[1]))
  }
  async function load(signal) {
    const response = await fetch(url, {
      signal,
      cache: 'no-store',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      redirect: 'error',
    })
    if (!response.ok) throw new Error('Sales guide unavailable')
    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let size = 0,
      html = ''
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > limit) {
        await reader.cancel()
        throw new Error('Playbook exceeds size limit')
      }
      html += decoder.decode(value, { stream: true })
    }
    return parse(html + decoder.decode())
  }
  return { url, limit, parse, validate, load }
})()
if (typeof module !== 'undefined' && module.exports) module.exports = campusFeed
