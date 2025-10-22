import Database from 'better-sqlite3'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'data.sqlite')

export const db = new Database(DB_PATH)

export function initSchema() {
  db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS resorts(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    key TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS pr_releases(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    date TEXT NOT NULL,
    status TEXT NOT NULL,
    type TEXT NOT NULL,
    brand TEXT NOT NULL,
    url TEXT
  );
  CREATE TABLE IF NOT EXISTS satisfaction_points(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    resort_key TEXT NOT NULL,
    month TEXT NOT NULL,
    csat REAL NOT NULL,
    nps REAL,
    UNIQUE(resort_key, month)
  );
  CREATE TABLE IF NOT EXISTS reputation(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    resort_key TEXT NOT NULL,
    sentiment TEXT NOT NULL,
    google REAL,
    tripadvisor REAL,
    tripadvisor_destination_rank TEXT,
    tripadvisor_country_rank TEXT,
    highlight TEXT
  );
  CREATE TABLE IF NOT EXISTS weather_status(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    resort_key TEXT NOT NULL,
    status TEXT NOT NULL, -- clear | watch | warning
    status_text TEXT,
    distance_km INTEGER
  );
  CREATE TABLE IF NOT EXISTS news_items(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS other_news(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    link TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS report_links(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    section TEXT UNIQUE NOT NULL,
    label TEXT NOT NULL,
    url TEXT NOT NULL
  );
  `)

  const hasColumn = (table, column) => {
    const rows = db.prepare(`PRAGMA table_info(${table})`).all()
    return rows.some(r => r.name === column)
  }

  if (!hasColumn('reputation', 'tripadvisor_destination_rank')) {
    db.exec(`ALTER TABLE reputation ADD COLUMN tripadvisor_destination_rank TEXT`)
  }

  const hasCountry = hasColumn('reputation', 'tripadvisor_country_rank')
  const hasMexico = hasColumn('reputation', 'tripadvisor_mexico_rank')

  if (hasMexico && !hasCountry) {
    try {
      db.exec(`ALTER TABLE reputation RENAME COLUMN tripadvisor_mexico_rank TO tripadvisor_country_rank`)
    } catch {
      db.exec(`ALTER TABLE reputation ADD COLUMN tripadvisor_country_rank TEXT`)
      db.exec(`UPDATE reputation SET tripadvisor_country_rank = tripadvisor_mexico_rank WHERE tripadvisor_country_rank IS NULL`)
    }
  } else if (!hasCountry) {
    db.exec(`ALTER TABLE reputation ADD COLUMN tripadvisor_country_rank TEXT`)
  }

  if (!hasColumn('satisfaction_points', 'nps')) {
    db.exec(`ALTER TABLE satisfaction_points ADD COLUMN nps REAL`)
  }

  const monthMap = {
    jan: '01',
    feb: '02',
    mar: '03',
    apr: '04',
    may: '05',
    jun: '06',
    jul: '07',
    aug: '08',
    sep: '09',
    oct: '10',
    nov: '11',
    dec: '12'
  }

  const normalizeMonth = (value) => {
    if (!value) return value
    if (value.includes('-')) return value
    const key = value.slice(0, 3).toLowerCase()
    if (monthMap[key]) {
      const year = new Date().getFullYear()
      return `${year}-${monthMap[key]}`
    }
    return value
  }

  const existingMonths = db.prepare('SELECT id, resort_key, month FROM satisfaction_points').all()
  const updateMonth = db.prepare('UPDATE satisfaction_points SET month=? WHERE id=?')
  const hasMonth = db.prepare('SELECT 1 FROM satisfaction_points WHERE resort_key=? AND month=? LIMIT 1')
  existingMonths.forEach(row => {
    const normalized = normalizeMonth(row.month)
    if (normalized !== row.month) {
      const conflict = hasMonth.get(row.resort_key, normalized)
      if (!conflict) {
        updateMonth.run(normalized, row.id)
      }
    }
  })

  db.prepare('UPDATE satisfaction_points SET nps = 0 WHERE nps IS NULL').run()
}

export function seedData() {
  const resorts = [
    { key: 'ATPM', name: 'ATELIER Playa Mujeres' },
    { key: 'OLCP', name: 'ÓLEO Cancún Playa' }
  ]
  const insertResort = db.prepare('INSERT OR IGNORE INTO resorts(key,name) VALUES(?,?)')
  resorts.forEach(r => insertResort.run(r.key, r.name))

  const pr = db.prepare(`INSERT INTO pr_releases (title,date,status,type,brand,url) VALUES (?,?,?,?,?,?)`)
  const countPR = db.prepare(`SELECT COUNT(*) as c FROM pr_releases`).get().c
  if (!countPR) {
    pr.run('ATELIER Playa Mujeres achieves Five-Star Green Certification','2025-09-28','Released','Press','ATELIER','https://atelierdehoteles.com/press/green-certification')
    pr.run('ÓLEO Cancún Playa unveils refreshed beachfront experiences','2025-10-10','Scheduled','Digital','ÓLEO','https://atelierdehoteles.com/press/oleo-refresh')
    pr.run('NUUP Spa introduces AI-personalised therapies','2025-09-05','Released','Influencer','NUUP','https://atelierdehoteles.com/press/nuup-ai')
  }

  const sat = db.prepare(`INSERT OR IGNORE INTO satisfaction_points(resort_key, month, csat, nps) VALUES (?,?,?,?)`)
  const months = ['2024-05','2024-06','2024-07','2024-08','2024-09','2024-10']
  const dataset = {
    ATPM: { csat: [88,89,90,89,91,91], nps: [65,67,70,68,72,74] },
    OLCP: { csat: [85,86,87,86,88,89], nps: [55,56,58,57,60,62] }
  }
  const countSat = db.prepare(`SELECT COUNT(*) as c FROM satisfaction_points`).get().c
  if (!countSat) {
    Object.entries(dataset).forEach(([key, data]) => {
      months.forEach((month, idx) => {
        sat.run(
          key,
          month,
          data.csat[idx],
          data.nps[idx]
        )
      })
    })
  }

  const rep = db.prepare(`INSERT INTO reputation(resort_key, sentiment, google, tripadvisor, tripadvisor_destination_rank, tripadvisor_country_rank, highlight) VALUES (?,?,?,?,?,?,?)`)
  const countRep = db.prepare(`SELECT COUNT(*) as c FROM reputation`).get().c
  if (!countRep) {
    rep.run(
      'ATPM',
      'Very Positive',
      4.8,
      4.7,
      '#2 in Playa Mujeres',
      '#18 in Mexico',
      "Guests praise service personalisation and dining quality; repeated mentions of 'Handcrafted Hospitality'."
    )
    rep.run(
      'OLCP',
      'Positive',
      4.5,
      4.4,
      '#5 in Cancún',
      '#32 in Mexico',
      'Beachfront improvements and staff friendliness driving review gains.'
    )
  }

  const wx = db.prepare(`INSERT INTO weather_status(resort_key,status,status_text,distance_km) VALUES (?,?,?,?)`)
  const countWx = db.prepare(`SELECT COUNT(*) as c FROM weather_status`).get().c
  if (!countWx) {
    wx.run('ATPM','clear','No active systems nearby',900)
    wx.run('OLCP','watch','Tropical disturbance east; monitoring',450)
  }

  const news = db.prepare(`INSERT INTO news_items(title, active) VALUES (?, ?)`)
  const countNews = db.prepare(`SELECT COUNT(*) as c FROM news_items`).get().c
  if (!countNews) {
    news.run('New Caribbean media tour scheduled for December.', 1)
    news.run('Hurricane readiness drill completed successfully.', 0)
  }

  const otherNews = db.prepare(`INSERT INTO other_news(title, description, link) VALUES (?,?,?)`)
  const countOtherNews = db.prepare(`SELECT COUNT(*) as c FROM other_news`).get().c
  if (!countOtherNews) {
    otherNews.run(
      'VIP Fam Trip — Luxury agents onsite',
      'Top-tier travel advisors visiting ATELIER Playa Mujeres for curated experiences this weekend.',
      ''
    )
    otherNews.run(
      'Chef’s Table collaboration announced',
      'NUUP Spa partners with Michelin-starred chef for wellness dinner series.',
      'https://atelierdehoteles.com/events/chefs-table'
    )
  }

  const reportLinkStmt = db.prepare(`INSERT OR IGNORE INTO report_links(section, label, url) VALUES (?,?,?)`)
  const existingLinks = db.prepare('SELECT section FROM report_links').all().map(row => row.section)
  if (!existingLinks.includes('satisfaction')) {
    reportLinkStmt.run('satisfaction', 'Performance folder', 'https://example.com/satisfaction')
  }
  if (!existingLinks.includes('reputation')) {
    reportLinkStmt.run('reputation', 'Reputation reports', 'https://example.com/reputation')
  }
}
