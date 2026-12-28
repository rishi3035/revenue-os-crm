// Mount behind the host's signed-in CampusOS access check. No file or DB writes.
const campusFeed = require('../src/campus-feed.js')
async function playbookHandler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  if (req.method !== 'GET') return res.writeHead(405, { Allow: 'GET' }).end()
  try {
    const data = await campusFeed.load(AbortSignal.timeout(12000))
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify(data))
  } catch {
    res.writeHead(502).end('CampusOS playbook unavailable')
  }
}
module.exports = { playbookHandler }
