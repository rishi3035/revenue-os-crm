// Vercel only. Publish the OAuth browser identifier, never any secrets.
module.exports = function calendarConfig(req, res) {
  const id = process.env.GOOGLE_CLIENT_ID || ''
  res.setHeader('Cache-Control', 'no-store')
  res.status(200).json({
    clientId: /^[-a-z0-9]+\.apps\.googleusercontent\.com$/i.test(id) ? id : '',
  })
}
