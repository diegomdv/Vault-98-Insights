import express from 'express'
import path from 'path'
import { fileURLToPath } from 'url'
import multer from 'multer'
import cors from 'cors'
import fs from 'fs'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const app = express()
const PORT = process.env.PORT || 8080
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'public', 'data')
const API_TOKEN = process.env.API_TOKEN || ''

app.use(cors())
app.use(express.json({ limit: '2mb' }))

// Simple token middleware
function requireToken(req, res, next) {
  const t = req.headers['x-api-token'] || ''
  if (!API_TOKEN) return res.status(500).json({ error: 'Server missing API_TOKEN' })
  if (t !== API_TOKEN) return res.status(401).json({ error: 'Invalid token' })
  next()
}

// Ensure data dir exists
fs.mkdirSync(DATA_DIR, { recursive: true })

// File upload using multer to memory, then write to DATA_DIR
const storage = multer.memoryStorage()
const upload = multer({ storage })

app.post('/api/upload', requireToken, upload.single('file'), (req, res) => {
  const name = req.query.name
  if (!name) return res.status(400).json({ error: 'Missing ?name=' })
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' })
  const allowed = new Set(['pr_releases.json', 'satisfaction.json', 'reputation.json', 'weather.json'])
  if (!allowed.has(name)) return res.status(400).json({ error: 'Invalid file name' })
  const target = path.join(DATA_DIR, name)
  fs.writeFileSync(target, req.file.buffer)
  return res.json({ ok: true, saved: name })
})

// JSON save for satisfaction structure
app.post('/api/save/satisfaction', requireToken, (req, res) => {
  const body = req.body
  if (!body || !Array.isArray(body.months) || !Array.isArray(body.resorts)) {
    return res.status(400).json({ error: 'Invalid structure; expected { months:[], resorts:[{name,key,series:[]}] }' })
  }
  const target = path.join(DATA_DIR, 'satisfaction.json')
  fs.writeFileSync(target, JSON.stringify(body, null, 2))
  return res.json({ ok: true })
})

// Serve static files from dist (if built) or from root during dev
const distDir = path.join(__dirname, 'dist')
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir))
  app.get('*', (_, res) => res.sendFile(path.join(distDir, 'index.html')))
} else {
  // Fallback to Vite dev content path for completeness (not typically used here)
  app.use(express.static(path.join(__dirname)))
}

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT} with DATA_DIR=${DATA_DIR}`)
})
