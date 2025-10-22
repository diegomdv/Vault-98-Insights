import React, { useEffect, useMemo, useState } from 'react'
import Card from './components/Card.jsx'
import Editor from './components/Editor.jsx'
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, Legend } from 'recharts'

function StormBadge({ name, status, status_text, distance_km }) {
  const map = {
    clear: { label: 'Clear', color: 'bg-emerald-500' },
    watch: { label: 'Watch', color: 'bg-amber-500' },
    warning: { label: 'Warning', color: 'bg-red-500' }
  }
  const meta = map[status] || { label: status || 'Unknown', color: 'bg-gray-400' }
  return (
    <span className="inline-flex items-center gap-2 bg-white/15 rounded-full px-3 py-1 text-xs font-semibold backdrop-blur">
      <span className={`inline-block w-2.5 h-2.5 rounded-full ${meta.color}`}></span>
      {name && <span className="tracking-tight">{name}</span>}
      <span className="uppercase">{meta.label}</span>
      {typeof distance_km === 'number' && distance_km >= 0 && (
        <span className="opacity-90">{distance_km} km</span>
      )}
      {status_text && <span className="opacity-80">{status_text}</span>}
    </span>
  )
}

function Header({ onEdit, storms, resortMap }) {
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="rounded-2xl header-gradient p-6 md:p-8 text-white mb-6 shadow-card">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl md:text-4xl font-black tracking-tight">PR & Satisfaction Dashboard</h1>
          <p className="opacity-90 mt-1">ATELIER de Hoteles — Executive Overview</p>
          {!!storms.length && (
            <div className="mt-3 space-y-2">
              <span className="inline-flex items-center gap-2 px-2 py-1 rounded-full bg-white/10 text-[11px] font-semibold uppercase tracking-wide text-white/80">
                Storm Status
              </span>
              <div className="flex flex-wrap gap-2">
                {storms.map((wx) => (
                  <StormBadge
                    key={wx.id}
                    name={wx.resort_key}
                    status={wx.status}
                    status_text={wx.status_text}
                    distance_km={wx.distance_km}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="flex items-start md:items-center gap-6 text-sm">
          <div className="text-white/70 text-xs md:text-sm text-right leading-tight md:mt-1">
            <div>{now.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</div>
            <div>{now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</div>
          </div>
          <button onClick={onEdit} className="bg-white/15 hover:bg-white/25 transition px-4 py-2 rounded-xl text-sm font-semibold">Edit</button>
          <img src="https://dummyimage.com/120x48/ffffff/00426a.png&text=ADH" alt="ADH Logo" className="h-10 md:h-12 rounded-md opacity-95" />
        </div>
      </div>
    </div>
  )
}

function NewsTicker({ items }) {
  const activeItems = useMemo(() => items.filter(item => item.active), [items])
  if (!activeItems.length) return null
  const repeated = [...activeItems, ...activeItems]
  return (
    <div className="bg-white border border-red-500/30 text-red-600 rounded-2xl px-4 py-3 mb-6 shadow-sm">
      <div className="flex items-center gap-4 whitespace-nowrap text-sm font-semibold overflow-hidden">
        <span className="uppercase tracking-wide text-xs text-red-600 flex-shrink-0">Latest</span>
        <div className="relative w-full overflow-hidden">
          <div className="ticker-track">
            {repeated.map((item, idx) => (
              <span key={`${item.id}-${idx}`} className="flex items-center gap-3">
                <span>{item.title}</span>
                <span className="opacity-40">•</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function PRReleases({ items }) {
  return (
    <ul className="divide-y divide-gray-100 max-h-80 overflow-auto">
      {items.map((r) => (
        <li key={r.id} className="py-3 flex items-start gap-3">
          <div className="flex flex-col items-start gap-1 mt-0.5">
            <span className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold" style={{backgroundColor: 'rgba(208,0,112,0.12)', color: '#D00070'}}>{r.status}</span>
            <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold bg-adh-blue/10 text-adh-blue">{r.brand}</span>
          </div>
          <div>
            <a href={r.url} target="_blank" rel="noreferrer" className="font-bold text-adh-ink hover:text-adh-blue">{r.title}</a>
            <div className="text-xs text-adh-soft-ink">
              {new Date(r.date).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: '2-digit' })
                .replace(/([A-Za-z]{3})/, (match) => match.charAt(0).toUpperCase() + match.slice(1))
                .replace(/\s/g, '-')}
              {' '}• {r.type}
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}

function SatisfactionMulti({ months, series }) {
  const data = useMemo(() => {
    if (!months || !series) return []
    return months.map((month, idx) => {
      const row = { month }
      series.forEach(res => {
        row[`${res.key}_csat`] = res.csat?.[idx] ?? null
        row[`${res.key}_nps`] = res.nps?.[idx] ?? null
      })
      return row
    })
  }, [months, series])
  const palette = ['#00426A', '#D00070', '#97D700', '#7AE1BF', '#333132', '#F39C12']
  const lines = useMemo(() => {
    return series.flatMap((res, idx) => {
      const color = palette[idx % palette.length]
      return [
        {
          key: `${res.key}_csat`,
          name: `${res.key} CSAT`,
          color,
          dash: '0'
        },
        {
          key: `${res.key}_nps`,
          name: `${res.key} NPS`,
          color,
          dash: '6 4'
        }
      ]
    })
  }, [series])
  return (
    <div className="h-40 md:h-56">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 4, right: 12, bottom: 16, left: 0 }}>
          <XAxis
            dataKey="month"
            tick={{ fontSize: 10, fill: '#4F5D75' }}
            height={24}
            tickMargin={6}
          />
          <YAxis
            domain={['dataMin-10', 'dataMax+10']}
            tick={{ fontSize: 10, fill: '#4F5D75' }}
            width={30}
            tickMargin={3}
          />
          <Tooltip />
          <Legend wrapperStyle={{ fontSize: 10, marginTop: 8 }} />
          {lines.map((line) => (
            <Line
              key={line.key}
              type="monotone"
              dataKey={line.key}
              name={line.name}
              stroke={line.color}
              strokeWidth={2}
              strokeDasharray={line.dash}
              dot={line.dash === '0' ? { r: 3 } : { r: 3, strokeWidth: 1.5, stroke: line.color, fill: '#fff' }}
              activeDot={{ r: 4 }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

function Reputation({ items, resortMap }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      {items.map((r) => {
        const destinationRank = r.tripadvisor_destination_rank || r.tripadvisorDestinationRank || ''
        const countryRank = r.tripadvisor_country_rank || r.tripadvisor_mexico_rank || r.tripadvisorCountryRank || ''
        return (
          <div key={r.id} className="rounded-xl border border-gray-100 p-4">
            <div className="flex items-center justify-between">
              <div className="font-bold">{resortMap[r.resort_key] || r.resort_key}</div>
              <div className="text-sm">Sentiment: <span className="font-black">{r.sentiment}</span></div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              <span className="badge badge-green">Google {r.google != null ? Number(r.google).toFixed(1) : '—'}</span>
              <span className="badge badge-green">TripAdvisor {r.tripadvisor != null ? Number(r.tripadvisor).toFixed(1) : '—'}</span>
              {destinationRank && (
                <span className="badge badge-green">TA Destination {destinationRank}</span>
              )}
              {countryRank && (
                <span className="badge badge-green">TA Country {countryRank}</span>
              )}
            </div>
            <div className="text-sm text-adh-soft-ink mt-3 leading-relaxed min-h-24">{r.highlight}</div>
          </div>
        )
      })}
    </div>
  )
}

function OtherNewsSection({ items }) {
  if (!items?.length) {
    return <p className="text-sm text-adh-soft-ink">No additional news at the moment.</p>
  }
  return (
    <ul className="space-y-3">
      {items.map(item => (
        <li key={item.id} className="border border-gray-100 rounded-xl p-3">
          <div className="font-semibold text-adh-ink">{item.title}</div>
          {item.description && (
            <div className="text-sm text-adh-soft-ink mt-1 leading-relaxed">{item.description}</div>
          )}
          {item.link && (
            <a
              href={item.link}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-adh-blue hover:text-adh-magenta"
            >
              View details →
            </a>
          )}
        </li>
      ))}
    </ul>
  )
}

export default function App() {
  const [pr, setPr] = useState([])
  const [satMonths, setSatMonths] = useState([])
  const [satSeries, setSatSeries] = useState([])
  const [satPoints, setSatPoints] = useState([])
  const [rep, setRep] = useState([])
  const [wx, setWx] = useState([])
  const [news, setNews] = useState([])
  const [otherNews, setOtherNews] = useState([])
  const [reportLinks, setReportLinks] = useState({})
  const [resorts, setResorts] = useState([])
  const [showEditor, setShowEditor] = useState(false)
  const [token, setToken] = useState(localStorage.getItem('api_token') || '')
  const [requiresToken, setRequiresToken] = useState(false)

  const resortMap = useMemo(()=> Object.fromEntries(resorts.map(r=>[r.key, r.name])), [resorts])

  const fetchAll = async () => {
    const [prR, satR, repR, wxR, resortsR, newsR, otherNewsR, linksR] = await Promise.all([
      fetch('/api/pr').then(r=>r.json()).then(x=>x.data||[]),
      fetch('/api/satisfaction').then(r=>r.json()).then(x=>x.data||{ months:[], series:[], points:[] }),
      fetch('/api/reputation').then(r=>r.json()).then(x=>x.data||[]),
      fetch('/api/weather').then(r=>r.json()).then(x=>x.data||[]),
      fetch('/api/resorts').then(r=>r.json()).then(x=>x.data||[]),
      fetch('/api/news').then(r=>r.json()).then(x=>x.data||[]),
      fetch('/api/other-news').then(r=>r.json()).then(x=>x.data||[]),
      fetch('/api/report-links').then(r=>r.json()).then(x=>x.data||[]),
    ])
    setPr(prR)
    setSatMonths(satR.months||[])
    setSatSeries(satR.series||[])
    setSatPoints(satR.points||[])
    setRep(repR)
    setWx(wxR)
    setResorts(resortsR)
    setNews(newsR)
    setOtherNews(otherNewsR)
    const linkMap = Object.fromEntries((linksR||[]).map(l => [l.section, { label: l.label, url: l.url }]))
    setReportLinks(linkMap)
  }

  useEffect(()=>{ fetchAll() }, [])

  useEffect(() => {
    const loadConfig = async () => {
      try {
        const res = await fetch('/api/config')
        if (!res.ok) throw new Error('Failed config fetch')
        const payload = await res.json()
        setRequiresToken(Boolean(payload?.data?.requiresToken))
      } catch {
        setRequiresToken(false)
      }
    }
    loadConfig()
  }, [])

  useEffect(()=>{
    localStorage.setItem('api_token', token || '')
  }, [token])

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-6">
      <Header onEdit={()=>setShowEditor(s=>!s)} storms={wx} resortMap={resortMap} />
      <NewsTicker items={news} />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        <Card title="PR Releases" subtitle="Latest press materials">
          <PRReleases items={pr} />
        </Card>
        <Card
          title="Satisfaction Overview"
          subtitle="CSAT & NPS by resort across months"
          right={reportLinks.satisfaction?.url ? (
            <a
              href={reportLinks.satisfaction.url}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-semibold text-adh-blue hover:text-adh-magenta"
            >
              {reportLinks.satisfaction.label}
            </a>
          ) : null}
        >
          <SatisfactionMulti months={satMonths} series={satSeries} />
        </Card>
        <Card title="Other News" subtitle="Awards, Certifications, VIP visits, happenings">
          <OtherNewsSection items={otherNews} />
        </Card>
        <Card
          title="Reputation Summary"
          subtitle="TripAdvisor performance & highlights"
          right={reportLinks.reputation?.url ? (
            <a
              href={reportLinks.reputation.url}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-semibold text-adh-blue hover:text-adh-magenta"
            >
              {reportLinks.reputation.label}
            </a>
          ) : null}
        >
          <Reputation items={rep} resortMap={resortMap} />
        </Card>
      </div>
      {showEditor && (
        <Editor
          token={token}
          setToken={setToken}
          requiresToken={requiresToken}
          prItems={pr}
          satisfactionPoints={satPoints}
          resorts={resorts}
          reputationItems={rep}
          weatherItems={wx}
          newsItems={news}
          otherNewsItems={otherNews}
          reportLinks={reportLinks}
          resortMap={resortMap}
          refresh={fetchAll}
        />
      )}
      <footer className="text-xs text-adh-soft-ink mt-6 text-center">
        © 2025 ATELIER de Hoteles — PR & Satisfaction Dashboard
      </footer>
    </div>
  )
}
