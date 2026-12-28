// Local-only fictional attendance backend. No real identities or production credentials.
const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const { createAttendance } = require('./attendance.cjs')
const { playbookHandler } = require('./playbook.cjs')
const port = Number(process.env.PORT || 4311)
const base = 'http://127.0.0.1:' + port
const app = createAttendance({
  filename: process.env.ATTENDANCE_DB || path.join(__dirname, 'demo.sqlite'),
  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
})
const members = [0, 0, 0, 1, 1, 1, 0, 0, 1, 1, 0, 1].map((team, index) => ({
  team,
  index,
  id: 'sample-' + index,
}))
// The profile picker substitutes for sign-in only in the loopback demonstration.
const setup = `<script>
window.revenuePlaybook='/api/campus-sales'
window.revenueAttendance=(()=>{
 let actor,queue=Promise.resolve()
 function call(payload,month){
   const selected=actor
   const send=async()=>{
     const response=await fetch('/api/attendance'+(month?'?month='+encodeURIComponent(month):''),{
       method:payload?'POST':'GET',keepalive:true,cache:'no-store',
       headers:{'X-Demo-Profile':selected,'Content-Type':'application/json'},
       body:payload?JSON.stringify(payload):undefined
     })
     if(!response.ok)throw new Error('Could not sync attendance')
     return response.json()
   }
   queue=queue.then(send,send)
   return queue
 }
 return {bindDemo:(workspace,role,id)=>{actor=[workspace,role,id].join('-')},send:payload=>call(payload),read:month=>call(null,month)}
})()
</script>`
http
  .createServer(async (req, res) => {
    try {
      res.setHeader('Cache-Control', 'no-store')
      if (
        req.headers.host !== '127.0.0.1:' + port ||
        (req.headers.origin && req.headers.origin !== base)
      ) {
        res.writeHead(403).end()
        return
      }
      const url = new URL(req.url, base)
      if (
        ['/', '/index.html', '/Dashboard.html'].includes(url.pathname) &&
        req.method === 'GET'
      ) {
        const file =
          url.pathname === '/Dashboard.html' ? 'Dashboard.html' : 'index.html'
        const html = fs.readFileSync(
          path.join(__dirname, '../docs', file),
          'utf8',
        )
        res
          .writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
          .end(html.replace('<script>', setup + '<script>'))
        return
      }
      if (url.pathname === '/api/campus-sales') {
        return playbookHandler(req, res)
      }
      if (url.pathname !== '/api/attendance') {
        res.writeHead(404).end()
        return
      }
      const id = req.headers['x-demo-profile']
      if (!/^[01]-[012]-\d$/.test(id)) {
        res.writeHead(403).end()
        return
      }
      const [workspace, role, profileId] = id.split('-').map(Number)
      const userId =
        role === 2
          ? 'director-' + profileId
          : members[role ? 10 + profileId : profileId]?.id
      let body = ''
      for await (const chunk of req) {
        body += chunk
        if (body.length > 2048) {
          res.writeHead(413).end()
          return
        }
      }
      const data =
        req.method === 'GET'
          ? Object.fromEntries(url.searchParams)
          : JSON.parse(body || '{}')
      const result = app.run(
        { workspace, role, profileId, userId, members },
        req.method,
        data,
      )
      res
        .writeHead(200, { 'Content-Type': 'application/json' })
        .end(JSON.stringify(result))
    } catch (error) {
      res.writeHead(error.status || 400).end()
    }
  })
  .listen(port, '127.0.0.1', () =>
    console.log('Fictional attendance server at ' + base),
  )
