import express from 'express'
import cors from 'cors'
import path from 'path'
import { fileURLToPath } from 'url'
import { db, initSchema, seedData } from './db.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()
const PORT = process.env.PORT || 8080
const API_TOKEN = process.env.API_TOKEN || ''

app.use(cors())
app.use(express.json({ limit: '2mb' }))

function requireToken(req, res, next) {
  const t = req.headers['x-api-token'] || ''
  if (!API_TOKEN) return res.status(500).json({ error: 'Server missing API_TOKEN' })
  if (t !== API_TOKEN) return res.status(401).json({ error: 'Invalid token' })
  next()
}

initSchema()
seedData()

// Helpers
const ok = (res, data) => res.json({ ok: true, data })
const run = (stmt, ...args) => db.prepare(stmt).run(...args)
const all = (stmt, ...args) => db.prepare(stmt).all(...args)
const get = (stmt, ...args) => db.prepare(stmt).get(...args)

// Misc metadata
app.get('/api/config', (_, res) => ok(res, { requiresToken: !!API_TOKEN }))
app.post('/api/auth/check', (req, res) => {
  if (!API_TOKEN) return ok(res, { valid: true, requiresToken: false })
  const provided = req.headers['x-api-token'] || ''
  if (provided !== API_TOKEN) {
    return res.status(401).json({ ok: false, error: 'Invalid token' })
  }
  ok(res, { valid: true, requiresToken: true })
})

// Resorts
app.get('/api/resorts', (_, res) => ok(res, all('SELECT key, name FROM resorts ORDER BY name')))
app.post('/api/resorts', requireToken, (req, res) => {
  const { key, name } = req.body
  run('INSERT INTO resorts(key,name) VALUES(?,?)', key, name)
  ok(res, { key, name })
})
app.put('/api/resorts/:key', requireToken, (req, res) => {
  const { name } = req.body
  run('UPDATE resorts SET name=? WHERE key=?', name, req.params.key)
  ok(res, { key: req.params.key, name })
})
app.delete('/api/resorts/:key', requireToken, (req, res) => {
  run('DELETE FROM resorts WHERE key=?', req.params.key)
  ok(res, true)
})

// PR Releases CRUD
app.get('/api/pr', (_, res) => ok(res, all('SELECT * FROM pr_releases ORDER BY date DESC, id DESC')))
app.post('/api/pr', requireToken, (req, res) => {
  const { title, date, status, type, brand, url } = req.body
  run('INSERT INTO pr_releases(title,date,status,type,brand,url) VALUES (?,?,?,?,?,?)', title, date, status, type, brand, url)
  ok(res, true)
})
app.put('/api/pr/:id', requireToken, (req, res) => {
  const { title, date, status, type, brand, url } = req.body
  run('UPDATE pr_releases SET title=?, date=?, status=?, type=?, brand=?, url=? WHERE id=?', title, date, status, type, brand, url, req.params.id)
  ok(res, true)
})
app.delete('/api/pr/:id', requireToken, (req, res) => {
  run('DELETE FROM pr_releases WHERE id=?', req.params.id)
  ok(res, true)
})

// Satisfaction CRUD
app.get('/api/satisfaction', (req, res) => {
  const monthsAll = all('SELECT DISTINCT month FROM satisfaction_points').map(x=>x.month)
  const uniqueMonths = monthsAll
    .map(m => ({ m, sort: Number(m.replace('-', '')) || 0 }))
    .sort((a, b) => a.sort - b.sort)
    .map(item => item.m)
  const months = uniqueMonths.slice(-12)
  const resorts = all('SELECT key,name FROM resorts ORDER BY name')
  const series = resorts.map(r => ({
    key: r.key,
    name: r.name,
    csat: months.map(m => (get('SELECT csat FROM satisfaction_points WHERE resort_key=? AND month=?', r.key, m) || {}).csat ?? null),
    nps: months.map(m => (get('SELECT nps FROM satisfaction_points WHERE resort_key=? AND month=?', r.key, m) || {}).nps ?? null)
  }))
  const points = all('SELECT id, resort_key, month, csat, nps FROM satisfaction_points ORDER BY resort_key, month')
    .filter(p => months.includes(p.month))
  ok(res, { months, resorts, series, points })
})
app.post('/api/satisfaction/point', requireToken, (req, res) => {
  const { resort_key, month, csat, nps } = req.body
  run('INSERT OR REPLACE INTO satisfaction_points(resort_key,month,csat,nps) VALUES (?,?,?,?)', resort_key, month, csat, nps)
  ok(res, true)
})
app.delete('/api/satisfaction/point', requireToken, (req, res) => {
  const { resort_key, month } = req.body
  run('DELETE FROM satisfaction_points WHERE resort_key=? AND month=?', resort_key, month)
  ok(res, true)
})

// Reputation CRUD
app.get('/api/reputation', (_, res) => ok(res, all('SELECT * FROM reputation ORDER BY id DESC')))
app.post('/api/reputation', requireToken, (req, res) => {
  const {
    resort_key,
    sentiment,
    google,
    tripadvisor,
    tripadvisor_destination_rank,
    tripadvisor_country_rank,
    highlight
  } = req.body
  run(
    'INSERT INTO reputation(resort_key,sentiment,google,tripadvisor,tripadvisor_destination_rank,tripadvisor_country_rank,highlight) VALUES (?,?,?,?,?,?,?)',
    resort_key,
    sentiment,
    google,
    tripadvisor,
    tripadvisor_destination_rank,
    tripadvisor_country_rank,
    highlight
  )
  ok(res, true)
})
app.put('/api/reputation/:id', requireToken, (req, res) => {
  const {
    resort_key,
    sentiment,
    google,
    tripadvisor,
    tripadvisor_destination_rank,
    tripadvisor_country_rank,
    highlight
  } = req.body
  run(
    'UPDATE reputation SET resort_key=?, sentiment=?, google=?, tripadvisor=?, tripadvisor_destination_rank=?, tripadvisor_country_rank=?, highlight=? WHERE id=?',
    resort_key,
    sentiment,
    google,
    tripadvisor,
    tripadvisor_destination_rank,
    tripadvisor_country_rank,
    highlight,
    req.params.id
  )
  ok(res, true)
})
app.delete('/api/reputation/:id', requireToken, (req, res) => {
  run('DELETE FROM reputation WHERE id=?', req.params.id)
  ok(res, true)
})

// Weather CRUD
app.get('/api/weather', (_, res) => ok(res, all('SELECT * FROM weather_status ORDER BY id DESC')))
app.post('/api/weather', requireToken, (req, res) => {
  const { resort_key, status, status_text, distance_km } = req.body
  run('INSERT INTO weather_status(resort_key,status,status_text,distance_km) VALUES (?,?,?,?)',
    resort_key, status, status_text, distance_km)
  ok(res, true)
})
app.put('/api/weather/:id', requireToken, (req, res) => {
  const { resort_key, status, status_text, distance_km } = req.body
  run('UPDATE weather_status SET resort_key=?, status=?, status_text=?, distance_km=? WHERE id=?',
    resort_key, status, status_text, distance_km, req.params.id)
  ok(res, true)
})
app.delete('/api/weather/:id', requireToken, (req, res) => {
  run('DELETE FROM weather_status WHERE id=?', req.params.id)
  ok(res, true)
})

// News ticker
app.get('/api/news', (_, res) => {
  const rows = all('SELECT id, title, active FROM news_items ORDER BY created_at DESC, id DESC')
  ok(res, rows.map(r => ({ ...r, active: !!r.active })))
})
app.post('/api/news', requireToken, (req, res) => {
  const { title, active = true } = req.body
  run('INSERT INTO news_items(title, active) VALUES (?, ?)', title, active ? 1 : 0)
  ok(res, true)
})
app.put('/api/news/:id', requireToken, (req, res) => {
  const { title, active } = req.body
  run('UPDATE news_items SET title=?, active=? WHERE id=?', title, active ? 1 : 0, req.params.id)
  ok(res, true)
})
app.delete('/api/news/:id', requireToken, (req, res) => {
  run('DELETE FROM news_items WHERE id=?', req.params.id)
  ok(res, true)
})

// Other news
app.get('/api/other-news', (_, res) => ok(res, all('SELECT id, title, description, link FROM other_news ORDER BY created_at DESC, id DESC')))
app.post('/api/other-news', requireToken, (req, res) => {
  const { title, description = '', link = '' } = req.body
  run('INSERT INTO other_news(title, description, link) VALUES (?,?,?)', title, description, link)
  ok(res, true)
})
app.put('/api/other-news/:id', requireToken, (req, res) => {
  const { title, description = '', link = '' } = req.body
  run('UPDATE other_news SET title=?, description=?, link=? WHERE id=?', title, description, link, req.params.id)
  ok(res, true)
})
app.delete('/api/other-news/:id', requireToken, (req, res) => {
  run('DELETE FROM other_news WHERE id=?', req.params.id)
  ok(res, true)
})

// Report links
app.get('/api/report-links', (_, res) => ok(res, all('SELECT section, label, url FROM report_links')))
app.post('/api/report-links/:section', requireToken, (req, res) => {
  const { section } = req.params
  const { label, url } = req.body
  run('INSERT INTO report_links(section,label,url) VALUES (?,?,?) ON CONFLICT(section) DO UPDATE SET label=excluded.label, url=excluded.url', section, label, url)
  ok(res, true)
})

// Serve built app
const distDir = path.join(__dirname, '..', 'dist')
app.use(express.static(distDir))
app.get('*', (_, res) => res.sendFile(path.join(distDir, 'index.html')))

app.listen(PORT, () => {
  console.log(`Server listening on :${PORT}`)
})
