import React, { useEffect, useMemo, useState } from 'react'

const formatMonth = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  return `${year}-${month}`
}

const monthLookup = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11
}

const normalizeMonthValue = (value) => {
  if (!value) return value
  if (value.includes('-')) return value
  const trimmed = value.trim()
  if (/^\d{6}$/.test(trimmed)) {
    return `${trimmed.slice(0, 4)}-${trimmed.slice(4)}`
  }
  const short = trimmed.slice(0, 3).toLowerCase()
  if (monthLookup[short] !== undefined) {
    const referenceYear = new Date().getFullYear()
    return `${referenceYear}-${String(monthLookup[short] + 1).padStart(2, '0')}`
  }
  return trimmed
}

const tabs = [
  { key: 'news', label: 'News Ticker' },
  { key: 'otherNews', label: 'Other News' },
  { key: 'links', label: 'Report Links' },
  { key: 'pr', label: 'PR Releases' },
  { key: 'satisfaction', label: 'Satisfaction' },
  { key: 'reputation', label: 'Reputation' },
  { key: 'weather', label: 'Weather' },
  { key: 'resorts', label: 'Resorts' }
]

const weatherStatuses = [
  { value: 'clear', label: 'Clear' },
  { value: 'watch', label: 'Watch' },
  { value: 'warning', label: 'Warning' }
]

export default function Editor({
  token,
  setToken,
  requiresToken,
  newsItems = [],
  otherNewsItems = [],
  prItems,
  satisfactionPoints,
  resorts,
  reputationItems,
  weatherItems,
  reportLinks = {},
  resortMap,
  refresh
}) {
  const [tab, setTab] = useState('pr')
  const [status, setStatus] = useState(null)
  const [busy, setBusy] = useState(false)
  const [linksForm, setLinksForm] = useState({
    satisfaction: { label: reportLinks.satisfaction?.label || '', url: reportLinks.satisfaction?.url || '' },
    reputation: { label: reportLinks.reputation?.label || '', url: reportLinks.reputation?.url || '' }
  })

  const firstResortKey = useMemo(() => resorts[0]?.key || '', [resorts])

  const emptyPr = useMemo(() => ({
    title: '',
    date: '',
    status: 'Released',
    type: 'Press Release',
    brand: 'ATELIER',
    url: ''
  }), [])

  const emptyRep = useMemo(() => ({
    resort_key: '',
    sentiment: 'Positive',
    google: 4.5,
    tripadvisor: 4.5,
    tripadvisor_destination_rank: '',
    tripadvisor_country_rank: '',
    highlight: ''
  }), [])

  const emptyWx = useMemo(() => ({
    resort_key: '',
    status: 'clear',
    status_text: '',
    distance_km: 0
  }), [])

  const emptySat = useMemo(() => ({
    resort_key: '',
    month: '',
    csat: 90,
    nps: 0
  }), [])

  const emptyResort = useMemo(() => ({
    key: '',
    name: ''
  }), [])

  const [otherNewsForm, setOtherNewsForm] = useState({ title: '', description: '', link: '' })
  const [editingOtherNewsId, setEditingOtherNewsId] = useState(null)
  const [newsForm, setNewsForm] = useState({ title: '', active: true })
  const [editingNewsId, setEditingNewsId] = useState(null)
  const [prForm, setPrForm] = useState(emptyPr)
  const [editingPrId, setEditingPrId] = useState(null)
  const [repForm, setRepForm] = useState(emptyRep)
  const [editingRepId, setEditingRepId] = useState(null)
  const [wxForm, setWxForm] = useState(emptyWx)
  const [editingWxId, setEditingWxId] = useState(null)
  const [satForm, setSatForm] = useState(emptySat)
  const [editingSatId, setEditingSatId] = useState(null)
  const [resortForm, setResortForm] = useState(emptyResort)
  const [editingResortKey, setEditingResortKey] = useState(null)
  const [satFilter, setSatFilter] = useState('ALL')

  // Seed resort-based forms once resorts are loaded
  useEffect(() => {
    if (firstResortKey) {
      setRepForm(prev => prev.resort_key ? prev : { ...prev, resort_key: firstResortKey })
      setWxForm(prev => prev.resort_key ? prev : { ...prev, resort_key: firstResortKey })
    }
  }, [firstResortKey])

  useEffect(() => {
    if (satFilter !== 'ALL' && !resorts.some(r => r.key === satFilter)) {
      setSatFilter('ALL')
    }
  }, [resorts, satFilter])

  useEffect(() => {
    setLinksForm({
      satisfaction: {
        label: reportLinks.satisfaction?.label || '',
        url: reportLinks.satisfaction?.url || ''
      },
      reputation: {
        label: reportLinks.reputation?.label || '',
        url: reportLinks.reputation?.url || ''
      }
    })
  }, [reportLinks.satisfaction?.label, reportLinks.satisfaction?.url, reportLinks.reputation?.label, reportLinks.reputation?.url])

  const normalizedSatPoints = useMemo(
    () => satisfactionPoints.map(point => ({
      ...point,
      month: normalizeMonthValue(point.month),
      csat: point.csat != null ? Number(point.csat) : null,
      nps: point.nps != null ? Number(point.nps) : null
    })),
    [satisfactionPoints]
  )

  const satMonthOptions = useMemo(() => {
    const existing = Array.from(new Set(normalizedSatPoints.map(p => p.month).filter(Boolean))).sort()
    const latest = existing.length ? existing[existing.length - 1] : formatMonth(new Date())
    const [year, month] = latest.split('-').map(Number)
    const monthsList = []
    for (let offset = 11; offset >= 0; offset -= 1) {
      const date = new Date(year, (month - 1) - offset)
      monthsList.push(formatMonth(date))
    }
    return monthsList
  }, [normalizedSatPoints])

  const defaultMonth = satMonthOptions[satMonthOptions.length - 1] || formatMonth(new Date())
  const defaultSatResort = satFilter !== 'ALL' ? satFilter : (firstResortKey || '')

  useEffect(() => {
    if (!editingSatId) {
      setSatForm(prev => {
        const next = { ...prev }
        if (!next.resort_key && defaultSatResort) {
          next.resort_key = defaultSatResort
        }
        if (!next.month) {
          next.month = defaultMonth
        }
        return next
      })
    }
  }, [defaultSatResort, defaultMonth, editingSatId])

  const filteredSatPoints = useMemo(() => {
    const base = satFilter === 'ALL'
      ? normalizedSatPoints
      : normalizedSatPoints.filter(p => p.resort_key === satFilter)
    return [...base]
      .sort((a, b) => b.month.localeCompare(a.month))
      .slice(0, 12)
  }, [normalizedSatPoints, satFilter])

  const request = async (url, { method = 'GET', body } = {}) => {
    const headers = {}
    if (body !== undefined && !(body instanceof FormData)) {
      headers['Content-Type'] = 'application/json'
      body = JSON.stringify(body)
    }
    if (token) {
      headers['x-api-token'] = token
    }
    const res = await fetch(url, { method, headers, body })
    const payload = await res.json().catch(() => ({}))
    if (!res.ok || payload?.ok === false) {
      throw new Error(payload?.error || `Request failed (${res.status})`)
    }
    return payload?.data
  }

  const mutate = async (action, { successMessage = 'Saved.' } = {}) => {
    if (requiresToken && !token) {
      setStatus({ type: 'error', text: 'Token required. Paste the API_TOKEN used by the server.' })
      return false
    }
    setBusy(true)
    setStatus({ type: 'info', text: 'Working…' })
    try {
      await action()
      setStatus({ type: 'success', text: successMessage })
      await refresh()
      return true
    } catch (err) {
      setStatus({ type: 'error', text: err.message || 'Something went wrong.' })
      return false
    } finally {
      setBusy(false)
    }
  }

  const verifyToken = async () => {
    if (requiresToken && !token) {
      setStatus({ type: 'error', text: 'Enter the same value you set in API_TOKEN on the server.' })
      return
    }
    setBusy(true)
    try {
      const result = await request('/api/auth/check', { method: 'POST' })
      if (result?.requiresToken === false) {
        setStatus({ type: 'info', text: 'Server is not enforcing tokens. You can edit without one.' })
      } else {
        setStatus({ type: 'success', text: 'Token accepted. You can now update data.' })
      }
    } catch (err) {
      setStatus({ type: 'error', text: err.message || 'Token rejected.' })
    } finally {
      setBusy(false)
    }
  }

  const resetPrForm = () => {
    setPrForm(emptyPr)
    setEditingPrId(null)
  }

  const resetOtherNewsForm = () => {
    setOtherNewsForm({ title: '', description: '', link: '' })
    setEditingOtherNewsId(null)
  }

  const resetNewsForm = () => {
    setNewsForm({ title: '', active: true })
    setEditingNewsId(null)
  }

  const resetRepForm = () => {
    setRepForm(prev => ({
      ...emptyRep,
      resort_key: prev.resort_key || firstResortKey
    }))
    setEditingRepId(null)
  }

  const resetWxForm = () => {
    setWxForm(prev => ({
      ...emptyWx,
      resort_key: prev.resort_key || firstResortKey
    }))
    setEditingWxId(null)
  }

  const resetSatForm = () => {
    setSatForm({
      resort_key: defaultSatResort || '',
      month: defaultMonth,
      csat: 90,
      nps: 0
    })
    setEditingSatId(null)
  }

  const resetResortForm = () => {
    setResortForm(emptyResort)
    setEditingResortKey(null)
  }

  const renderNewsTab = () => (
    <div className="grid gap-5 md:grid-cols-2">
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-adh-blue">Ticker items</h3>
        {newsItems.length === 0 ? (
          <p className="text-xs text-adh-soft-ink">No news items yet.</p>
        ) : (
          <ul className="space-y-3">
            {newsItems.map(item => {
              const isActive = Boolean(item.active)
              return (
                <li key={item.id} className="border border-gray-100 rounded-lg p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-semibold text-adh-ink">{item.title}</div>
                      <div className={`text-xs font-semibold ${isActive ? 'text-emerald-600' : 'text-adh-soft-ink'}`}>
                        {isActive ? 'Active' : 'Inactive'}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <button
                        type="button"
                        className="text-xs font-semibold text-adh-blue"
                        onClick={() => {
                          setEditingNewsId(item.id)
                          setNewsForm({ title: item.title, active: isActive })
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="text-xs font-semibold text-adh-blue"
                        onClick={() => mutate(
                          () => request(`/api/news/${item.id}`, {
                            method: 'PUT',
                            body: { title: item.title, active: !isActive }
                          }),
                          { successMessage: !isActive ? 'News item activated.' : 'News item paused.' }
                        )}
                        disabled={busy}
                      >
                        {isActive ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        className="text-xs font-semibold text-adh-magenta"
                        onClick={() => mutate(
                          () => request(`/api/news/${item.id}`, { method: 'DELETE' }),
                          { successMessage: 'News item removed.' }
                        )}
                        disabled={busy}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
      <form
        className="space-y-3"
        onSubmit={async (event) => {
          event.preventDefault()
          const title = newsForm.title.trim()
          if (!title) {
            setStatus({ type: 'error', text: 'News message cannot be empty.' })
            return
          }
          const payload = { title, active: Boolean(newsForm.active) }
          const ok = await mutate(
            () => editingNewsId
              ? request(`/api/news/${editingNewsId}`, { method: 'PUT', body: payload })
              : request('/api/news', { method: 'POST', body: payload }),
            { successMessage: editingNewsId ? 'News item updated.' : 'News item added.' }
          )
          if (ok) resetNewsForm()
        }}
      >
        <h3 className="text-sm font-semibold text-adh-blue">
          {editingNewsId ? 'Edit news item' : 'Add news item'}
        </h3>
        <textarea
          className="w-full border rounded-lg px-3 py-2 text-sm"
          rows={3}
          placeholder="Ticker message"
          value={newsForm.title}
          onChange={e => setNewsForm({ ...newsForm, title: e.target.value })}
          required
        />
        <label className="flex items-center gap-2 text-xs font-semibold text-adh-ink">
          <input
            type="checkbox"
            checked={newsForm.active}
            onChange={e => setNewsForm({ ...newsForm, active: e.target.checked })}
          />
          Active
        </label>
        <div className="flex gap-2">
          <button
            type="submit"
            className="bg-adh-magenta text-white px-4 py-2 rounded-xl text-sm font-semibold"
            disabled={busy}
          >
            {editingNewsId ? 'Save changes' : 'Add news'}
          </button>
          {editingNewsId && (
            <button
              type="button"
              className="text-sm font-semibold text-adh-soft-ink"
              onClick={resetNewsForm}
              disabled={busy}
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  )

  const renderLinksTab = () => (
    <div className="grid gap-5 md:grid-cols-2">
      {['satisfaction', 'reputation'].map(section => (
        <form
          key={section}
          className="space-y-3 border border-gray-100 rounded-xl p-4"
          onSubmit={async (event) => {
            event.preventDefault()
            const payload = linksForm[section]
            if (!payload.label.trim() || !payload.url.trim()) {
              setStatus({ type: 'error', text: 'Both label and URL are required.' })
              return
            }
            const ok = await mutate(
              () => request(`/api/report-links/${section}`, { method: 'POST', body: payload }),
              { successMessage: 'Link saved.' }
            )
            if (ok) refresh()
          }}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-adh-blue uppercase tracking-wide">{section}</h3>
            {reportLinks[section]?.url && (
              <a
                href={reportLinks[section].url}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-semibold text-adh-blue hover:text-adh-magenta"
              >
                Open current
              </a>
            )}
          </div>
          <input
            className="w-full border rounded-lg px-3 py-2 text-sm"
            placeholder="Link label"
            value={linksForm[section].label}
            onChange={e => setLinksForm(prev => ({ ...prev, [section]: { ...prev[section], label: e.target.value } }))}
            required
          />
          <input
            className="w-full border rounded-lg px-3 py-2 text-sm"
            placeholder="https://..."
            value={linksForm[section].url}
            onChange={e => setLinksForm(prev => ({ ...prev, [section]: { ...prev[section], url: e.target.value } }))}
            required
          />
          <button
            type="submit"
            className="bg-adh-blue text-white px-4 py-2 rounded-xl text-sm font-semibold"
            disabled={busy}
          >
            Save link
          </button>
        </form>
      ))}
    </div>
  )

  const renderOtherNewsTab = () => (
    <div className="grid gap-5 md:grid-cols-2">
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-adh-blue">Highlights</h3>
        {otherNewsItems.length === 0 ? (
          <p className="text-xs text-adh-soft-ink">No additional news yet.</p>
        ) : (
          <ul className="space-y-3">
            {otherNewsItems.map(item => (
              <li key={item.id} className="border border-gray-100 rounded-lg p-3">
                <div className="font-semibold text-adh-ink">{item.title}</div>
                {item.description && (
                  <div className="text-xs text-adh-soft-ink mt-1 leading-snug">{item.description}</div>
                )}
                {item.link && (
                  <a
                    href={item.link}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-adh-blue hover:text-adh-magenta"
                  >
                    Visit link →
                  </a>
                )}
                <div className="flex gap-2 mt-3">
                  <button
                    type="button"
                    className="text-xs font-semibold text-adh-blue"
                    onClick={() => {
                      setEditingOtherNewsId(item.id)
                      setOtherNewsForm({
                        title: item.title || '',
                        description: item.description || '',
                        link: item.link || ''
                      })
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="text-xs font-semibold text-adh-magenta"
                    onClick={() => mutate(
                      () => request(`/api/other-news/${item.id}`, { method: 'DELETE' }),
                      { successMessage: 'Item removed.' }
                    )}
                    disabled={busy}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      <form
        className="space-y-3"
        onSubmit={async (event) => {
          event.preventDefault()
          const payload = {
            title: otherNewsForm.title.trim(),
            description: otherNewsForm.description.trim(),
            link: otherNewsForm.link.trim()
          }
          if (!payload.title) {
            setStatus({ type: 'error', text: 'Title cannot be empty.' })
            return
          }
          const ok = await mutate(
            () => editingOtherNewsId
              ? request(`/api/other-news/${editingOtherNewsId}`, { method: 'PUT', body: payload })
              : request('/api/other-news', { method: 'POST', body: payload }),
            { successMessage: editingOtherNewsId ? 'Item updated.' : 'Item added.' }
          )
          if (ok) resetOtherNewsForm()
        }}
      >
        <h3 className="text-sm font-semibold text-adh-blue">
          {editingOtherNewsId ? 'Edit highlight' : 'Add highlight'}
        </h3>
        <input
          className="w-full border rounded-lg px-3 py-2 text-sm"
          placeholder="Title"
          value={otherNewsForm.title}
          onChange={e => setOtherNewsForm({ ...otherNewsForm, title: e.target.value })}
          required
        />
        <textarea
          className="w-full border rounded-lg px-3 py-2 text-sm"
          rows={3}
          placeholder="Details (optional)"
          value={otherNewsForm.description}
          onChange={e => setOtherNewsForm({ ...otherNewsForm, description: e.target.value })}
        />
        <input
          className="w-full border rounded-lg px-3 py-2 text-sm"
          placeholder="External link (optional)"
          value={otherNewsForm.link}
          onChange={e => setOtherNewsForm({ ...otherNewsForm, link: e.target.value })}
        />
        <div className="flex gap-2">
          <button
            type="submit"
            className="bg-adh-magenta text-white px-4 py-2 rounded-xl text-sm font-semibold"
            disabled={busy}
          >
            {editingOtherNewsId ? 'Save changes' : 'Add news'}
          </button>
          {editingOtherNewsId && (
            <button
              type="button"
              className="text-sm font-semibold text-adh-soft-ink"
              onClick={resetOtherNewsForm}
              disabled={busy}
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  )

  const renderStatus = () => {
    if (!status) return null
    const palette = {
      success: 'bg-green-50 text-green-700',
      error: 'bg-red-50 text-red-700',
      info: 'bg-blue-50 text-blue-700'
    }
    const cls = palette[status.type] || 'bg-gray-50 text-adh-soft-ink'
    return (
      <div className={`${cls} rounded-xl px-4 py-2 text-sm`}>
        {status.text}
      </div>
    )
  }

  const renderPrTab = () => (
    <div className="grid gap-5 md:grid-cols-2">
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-adh-blue">Existing releases</h3>
        {prItems.length === 0 ? (
          <p className="text-xs text-adh-soft-ink">No PR records yet.</p>
        ) : (
          <ul className="space-y-3">
            {prItems.map(item => (
              <li key={item.id} className="border border-gray-100 rounded-lg p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-adh-ink">{item.title}</div>
                    <div className="text-xs text-adh-soft-ink">
                      {item.date} · {item.status} · {item.type} · {item.brand}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="text-xs font-semibold text-adh-blue"
                      onClick={() => {
                        setEditingPrId(item.id)
                        setPrForm({
                          title: item.title || '',
                          date: item.date ? item.date.slice(0, 10) : '',
                          status: item.status || '',
                          type: item.type || '',
                          brand: item.brand || '',
                          url: item.url || ''
                        })
                      }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="text-xs font-semibold text-adh-magenta"
                      onClick={() => mutate(
                        () => request(`/api/pr/${item.id}`, { method: 'DELETE' }),
                        { successMessage: 'PR deleted.' }
                      )}
                      disabled={busy}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      <form
        className="space-y-3"
        onSubmit={async (event) => {
          event.preventDefault()
          const payload = { ...prForm }
          const ok = await mutate(
            () => editingPrId
              ? request(`/api/pr/${editingPrId}`, { method: 'PUT', body: payload })
              : request('/api/pr', { method: 'POST', body: payload }),
            { successMessage: editingPrId ? 'PR updated.' : 'PR created.' }
          )
          if (ok) resetPrForm()
        }}
      >
        <h3 className="text-sm font-semibold text-adh-blue">
          {editingPrId ? 'Edit release' : 'Add new release'}
        </h3>
        <input
          className="w-full border rounded-lg px-3 py-2 text-sm"
          placeholder="Title"
          value={prForm.title}
          onChange={e => setPrForm({ ...prForm, title: e.target.value })}
          required
        />
        <input
          className="w-full border rounded-lg px-3 py-2 text-sm"
          type="date"
          value={prForm.date}
          onChange={e => setPrForm({ ...prForm, date: e.target.value })}
          required
        />
        <input
          className="w-full border rounded-lg px-3 py-2 text-sm"
          placeholder="Status (Released, Scheduled...)"
          value={prForm.status}
          onChange={e => setPrForm({ ...prForm, status: e.target.value })}
          required
        />
        <input
          className="w-full border rounded-lg px-3 py-2 text-sm"
          placeholder="Type (Press, Digital, Influencer...)"
          value={prForm.type}
          onChange={e => setPrForm({ ...prForm, type: e.target.value })}
          required
        />
        <input
          className="w-full border rounded-lg px-3 py-2 text-sm"
          placeholder="Brand"
          value={prForm.brand}
          onChange={e => setPrForm({ ...prForm, brand: e.target.value })}
          required
        />
        <input
          className="w-full border rounded-lg px-3 py-2 text-sm"
          placeholder="URL"
          value={prForm.url}
          onChange={e => setPrForm({ ...prForm, url: e.target.value })}
        />
        <div className="flex gap-2">
          <button
            type="submit"
            className="bg-adh-magenta text-white px-4 py-2 rounded-xl text-sm font-semibold"
            disabled={busy}
          >
            {editingPrId ? 'Save changes' : 'Add PR'}
          </button>
          {editingPrId && (
            <button
              type="button"
              className="text-sm font-semibold text-adh-soft-ink"
              onClick={resetPrForm}
              disabled={busy}
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  )

  const renderSatTab = () => (
    <div className="grid gap-5 md:grid-cols-2">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-adh-blue">Points</h3>
          <select
            className="border rounded-lg px-2 py-1 text-xs"
            value={satFilter}
            onChange={e => {
              setSatFilter(e.target.value)
              if (!editingSatId) {
                setSatForm(prev => ({
                  ...prev,
                  resort_key: e.target.value === 'ALL' ? (firstResortKey || '') : e.target.value
                }))
              }
            }}
          >
            <option value="ALL">All resorts</option>
            {resorts.map(r => (
              <option key={r.key} value={r.key}>{r.name}</option>
            ))}
          </select>
        </div>
        {filteredSatPoints.length === 0 ? (
          <p className="text-xs text-adh-soft-ink">
            {satFilter === 'ALL' ? 'No satisfaction points yet.' : 'No points for this resort yet.'}
          </p>
        ) : (
          <ul className="space-y-2 max-h-80 overflow-auto pr-1">
            {filteredSatPoints.map(point => (
              <li key={point.id} className="border border-gray-100 rounded-lg px-3 py-2 text-sm flex items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-adh-ink">
                    {resortMap[point.resort_key] || point.resort_key}
                  </div>
                  <div className="text-xs text-adh-soft-ink">
                    {point.month} · CSAT {point.csat ?? '—'} · NPS {point.nps ?? '—'}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="text-xs font-semibold text-adh-blue"
                    onClick={() => {
                      setSatFilter(point.resort_key)
                      setEditingSatId(point.id)
                      setSatForm({
                        resort_key: point.resort_key,
                        month: point.month,
                        csat: Number(point.csat ?? 0),
                        nps: Number(point.nps ?? 0)
                      })
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="text-xs font-semibold text-adh-magenta"
                    onClick={() => mutate(
                      () => request('/api/satisfaction/point', {
                        method: 'DELETE',
                        body: { resort_key: point.resort_key, month: point.month }
                      }),
                      { successMessage: 'Point deleted.' }
                    )}
                    disabled={busy}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      <form
        className="space-y-3"
        onSubmit={async (event) => {
          event.preventDefault()
          const payload = {
            resort_key: satForm.resort_key,
            month: normalizeMonthValue(satForm.month),
            csat: Number(satForm.csat),
            nps: Number(satForm.nps)
          }
          const ok = await mutate(
            () => request('/api/satisfaction/point', { method: 'POST', body: payload }),
            { successMessage: editingSatId ? 'Point updated.' : 'Point saved.' }
          )
          if (ok) resetSatForm()
        }}
      >
        <h3 className="text-sm font-semibold text-adh-blue">
          {editingSatId ? 'Edit point' : 'Add point'}
        </h3>
        <select
          className="w-full border rounded-lg px-3 py-2 text-sm"
          value={satForm.resort_key}
          onChange={e => setSatForm({ ...satForm, resort_key: e.target.value })}
          required
        >
          <option value="" disabled>Select resort</option>
          {resorts.map(r => (
            <option key={r.key} value={r.key}>{r.name}</option>
          ))}
        </select>
        <select
          className="w-full border rounded-lg px-3 py-2 text-sm"
          value={satForm.month}
          onChange={e => setSatForm({ ...satForm, month: e.target.value })}
          required
        >
          {satMonthOptions.map(m => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
        <input
          className="w-full border rounded-lg px-3 py-2 text-sm"
          type="number"
          min="0"
          max="100"
          step="1"
          placeholder="CSAT (0-100)"
          value={satForm.csat}
          onChange={e => setSatForm({ ...satForm, csat: e.target.value })}
          required
        />
        <input
          className="w-full border rounded-lg px-3 py-2 text-sm"
          type="number"
          min="-100"
          max="100"
          step="1"
          placeholder="NPS (-100 to 100)"
          value={satForm.nps}
          onChange={e => setSatForm({ ...satForm, nps: e.target.value })}
          required
        />
        <div className="flex gap-2">
          <button
            type="submit"
            className="bg-adh-magenta text-white px-4 py-2 rounded-xl text-sm font-semibold"
            disabled={busy}
          >
            {editingSatId ? 'Save changes' : 'Save point'}
          </button>
          {editingSatId && (
            <button
              type="button"
              className="text-sm font-semibold text-adh-soft-ink"
              onClick={resetSatForm}
              disabled={busy}
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  )

  const renderRepTab = () => (
    <div className="grid gap-5 md:grid-cols-2">
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-adh-blue">Entries</h3>
        {reputationItems.length === 0 ? (
          <p className="text-xs text-adh-soft-ink">No reputation items yet.</p>
        ) : (
          <ul className="space-y-3">
            {reputationItems.map(item => {
              const destinationRank = item.tripadvisor_destination_rank || item.tripadvisorDestinationRank || ''
              const countryRank = item.tripadvisor_country_rank || item.tripadvisor_mexico_rank || item.tripadvisorCountryRank || ''
              return (
                <li key={item.id} className="border border-gray-100 rounded-lg p-3">
                  <div className="font-semibold text-adh-ink">
                    {resortMap[item.resort_key] || item.resort_key}
                  </div>
                  <div className="text-xs text-adh-soft-ink">
                    {item.sentiment} · Google {item.google ?? '—'} · TripAdvisor {item.tripadvisor ?? '—'}
                  </div>
                  <div className="text-xs text-adh-soft-ink mt-1 flex flex-wrap gap-x-2 gap-y-1">
                    {destinationRank && (
                      <span>TA Destination: {destinationRank}</span>
                    )}
                    {countryRank && (
                      <span>TA Country: {countryRank}</span>
                    )}
                  </div>
                  <div className="text-xs text-adh-soft-ink mt-2 leading-relaxed">{item.highlight}</div>
                  <div className="flex gap-2 mt-2">
                    <button
                      type="button"
                      className="text-xs font-semibold text-adh-blue"
                      onClick={() => {
                        setEditingRepId(item.id)
                        setRepForm({
                          resort_key: item.resort_key,
                          sentiment: item.sentiment || '',
                          google: item.google ?? 0,
                          tripadvisor: item.tripadvisor ?? 0,
                          tripadvisor_destination_rank: destinationRank,
                          tripadvisor_country_rank: countryRank,
                          highlight: item.highlight || ''
                        })
                      }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="text-xs font-semibold text-adh-magenta"
                      onClick={() => mutate(
                        () => request(`/api/reputation/${item.id}`, { method: 'DELETE' }),
                        { successMessage: 'Entry deleted.' }
                      )}
                      disabled={busy}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
      <form
        className="space-y-3"
        onSubmit={async (event) => {
          event.preventDefault()
          const payload = {
            ...repForm,
            google: Number(repForm.google),
            tripadvisor: Number(repForm.tripadvisor)
          }
          const ok = await mutate(
            () => editingRepId
              ? request(`/api/reputation/${editingRepId}`, { method: 'PUT', body: payload })
              : request('/api/reputation', { method: 'POST', body: payload }),
            { successMessage: editingRepId ? 'Entry updated.' : 'Entry created.' }
          )
          if (ok) resetRepForm()
        }}
      >
        <h3 className="text-sm font-semibold text-adh-blue">
          {editingRepId ? 'Edit entry' : 'Add entry'}
        </h3>
        <select
          className="w-full border rounded-lg px-3 py-2 text-sm"
          value={repForm.resort_key}
          onChange={e => setRepForm({ ...repForm, resort_key: e.target.value })}
          required
        >
          <option value="" disabled>Select resort</option>
          {resorts.map(r => (
            <option key={r.key} value={r.key}>{r.name}</option>
          ))}
        </select>
        <input
          className="w-full border rounded-lg px-3 py-2 text-sm"
          placeholder="Sentiment"
          value={repForm.sentiment}
          onChange={e => setRepForm({ ...repForm, sentiment: e.target.value })}
          required
        />
        <input
          className="w-full border rounded-lg px-3 py-2 text-sm"
          type="number"
          step="0.1"
          min="0"
          max="5"
          value={repForm.google}
          onChange={e => setRepForm({ ...repForm, google: e.target.value })}
          required
        />
        <input
          className="w-full border rounded-lg px-3 py-2 text-sm"
          type="number"
          step="0.1"
          min="0"
          max="5"
          value={repForm.tripadvisor}
          onChange={e => setRepForm({ ...repForm, tripadvisor: e.target.value })}
          required
        />
        <input
          className="w-full border rounded-lg px-3 py-2 text-sm"
          placeholder="TripAdvisor destination rank (e.g. #2 in Playa Mujeres)"
          value={repForm.tripadvisor_destination_rank}
          onChange={e => setRepForm({ ...repForm, tripadvisor_destination_rank: e.target.value })}
        />
        <input
          className="w-full border rounded-lg px-3 py-2 text-sm"
          placeholder="TripAdvisor country rank (e.g. #18 in Mexico)"
          value={repForm.tripadvisor_country_rank}
          onChange={e => setRepForm({ ...repForm, tripadvisor_country_rank: e.target.value })}
        />
        <textarea
          className="w-full border rounded-lg px-3 py-2 text-sm"
          rows={4}
          placeholder="Highlight"
          value={repForm.highlight}
          onChange={e => setRepForm({ ...repForm, highlight: e.target.value })}
        />
        <div className="flex gap-2">
          <button
            type="submit"
            className="bg-adh-magenta text-white px-4 py-2 rounded-xl text-sm font-semibold"
            disabled={busy}
          >
            {editingRepId ? 'Save changes' : 'Add entry'}
          </button>
          {editingRepId && (
            <button
              type="button"
              className="text-sm font-semibold text-adh-soft-ink"
              onClick={resetRepForm}
              disabled={busy}
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  )

  const renderWeatherTab = () => (
    <div className="grid gap-5 md:grid-cols-2">
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-adh-blue">Status by resort</h3>
        {weatherItems.length === 0 ? (
          <p className="text-xs text-adh-soft-ink">No weather items yet.</p>
        ) : (
          <ul className="space-y-3">
            {weatherItems.map(item => (
              <li key={item.id} className="border border-gray-100 rounded-lg p-3">
                <div className="font-semibold text-adh-ink">
                  {resortMap[item.resort_key] || item.resort_key}
                </div>
                <div className="text-xs text-adh-soft-ink">
                  {item.status} · {item.distance_km} km
                </div>
                <div className="text-xs text-adh-soft-ink mt-1">{item.status_text}</div>
                <div className="flex gap-2 mt-2">
                  <button
                    type="button"
                    className="text-xs font-semibold text-adh-blue"
                    onClick={() => {
                      setEditingWxId(item.id)
                      setWxForm({
                        resort_key: item.resort_key,
                        status: item.status || 'clear',
                        status_text: item.status_text || '',
                        distance_km: item.distance_km ?? 0
                      })
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="text-xs font-semibold text-adh-magenta"
                    onClick={() => mutate(
                      () => request(`/api/weather/${item.id}`, { method: 'DELETE' }),
                      { successMessage: 'Weather entry removed.' }
                    )}
                    disabled={busy}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      <form
        className="space-y-3"
        onSubmit={async (event) => {
          event.preventDefault()
          const payload = {
            ...wxForm,
            distance_km: Number(wxForm.distance_km)
          }
          const ok = await mutate(
            () => editingWxId
              ? request(`/api/weather/${editingWxId}`, { method: 'PUT', body: payload })
              : request('/api/weather', { method: 'POST', body: payload }),
            { successMessage: editingWxId ? 'Status updated.' : 'Status created.' }
          )
          if (ok) resetWxForm()
        }}
      >
        <h3 className="text-sm font-semibold text-adh-blue">
          {editingWxId ? 'Edit status' : 'Add status'}
        </h3>
        <select
          className="w-full border rounded-lg px-3 py-2 text-sm"
          value={wxForm.resort_key}
          onChange={e => setWxForm({ ...wxForm, resort_key: e.target.value })}
          required
        >
          <option value="" disabled>Select resort</option>
          {resorts.map(r => (
            <option key={r.key} value={r.key}>{r.name}</option>
          ))}
        </select>
        <select
          className="w-full border rounded-lg px-3 py-2 text-sm"
          value={wxForm.status}
          onChange={e => setWxForm({ ...wxForm, status: e.target.value })}
          required
        >
          {weatherStatuses.map(s => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
        <input
          className="w-full border rounded-lg px-3 py-2 text-sm"
          placeholder="Status detail"
          value={wxForm.status_text}
          onChange={e => setWxForm({ ...wxForm, status_text: e.target.value })}
        />
        <input
          className="w-full border rounded-lg px-3 py-2 text-sm"
          type="number"
          min="0"
          step="1"
          value={wxForm.distance_km}
          onChange={e => setWxForm({ ...wxForm, distance_km: e.target.value })}
        />
        <div className="flex gap-2">
          <button
            type="submit"
            className="bg-adh-magenta text-white px-4 py-2 rounded-xl text-sm font-semibold"
            disabled={busy}
          >
            {editingWxId ? 'Save changes' : 'Add status'}
          </button>
          {editingWxId && (
            <button
              type="button"
              className="text-sm font-semibold text-adh-soft-ink"
              onClick={resetWxForm}
              disabled={busy}
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  )

  const renderResortsTab = () => (
    <div className="grid gap-5 md:grid-cols-2">
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-adh-blue">Resort list</h3>
        {resorts.length === 0 ? (
          <p className="text-xs text-adh-soft-ink">No resorts yet.</p>
        ) : (
          <ul className="space-y-2">
            {resorts.map(r => (
              <li key={r.key} className="border border-gray-100 rounded-lg px-3 py-2 flex items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-adh-ink">{r.name}</div>
                  <div className="text-xs text-adh-soft-ink">{r.key}</div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="text-xs font-semibold text-adh-blue"
                    onClick={() => {
                      setEditingResortKey(r.key)
                      setResortForm({ key: r.key, name: r.name })
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="text-xs font-semibold text-adh-magenta"
                    onClick={() => mutate(
                      () => request(`/api/resorts/${r.key}`, { method: 'DELETE' }),
                      { successMessage: 'Resort removed.' }
                    )}
                    disabled={busy}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      <form
        className="space-y-3"
        onSubmit={async (event) => {
          event.preventDefault()
          const payload = { ...resortForm }
          const ok = await mutate(
            () => editingResortKey
              ? request(`/api/resorts/${editingResortKey}`, { method: 'PUT', body: { name: payload.name } })
              : request('/api/resorts', { method: 'POST', body: payload }),
            { successMessage: editingResortKey ? 'Resort renamed.' : 'Resort added.' }
          )
          if (ok) resetResortForm()
        }}
      >
        <h3 className="text-sm font-semibold text-adh-blue">
          {editingResortKey ? 'Edit resort' : 'Add resort'}
        </h3>
        <input
          className="w-full border rounded-lg px-3 py-2 text-sm"
          placeholder="Key (e.g. ATPM)"
          value={resortForm.key}
          onChange={e => setResortForm({ ...resortForm, key: e.target.value.toUpperCase() })}
          required
          disabled={!!editingResortKey}
        />
        <input
          className="w-full border rounded-lg px-3 py-2 text-sm"
          placeholder="Display name"
          value={resortForm.name}
          onChange={e => setResortForm({ ...resortForm, name: e.target.value })}
          required
        />
        <div className="flex gap-2">
          <button
            type="submit"
            className="bg-adh-magenta text-white px-4 py-2 rounded-xl text-sm font-semibold"
            disabled={busy}
          >
            {editingResortKey ? 'Save changes' : 'Add resort'}
          </button>
          {editingResortKey && (
            <button
              type="button"
              className="text-sm font-semibold text-adh-soft-ink"
              onClick={resetResortForm}
              disabled={busy}
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  )

  const renderContent = () => {
    switch (tab) {
      case 'news':
        return renderNewsTab()
      case 'links':
        return renderLinksTab()
      case 'otherNews':
        return renderOtherNewsTab()
      case 'pr':
        return renderPrTab()
      case 'satisfaction':
        return renderSatTab()
      case 'reputation':
        return renderRepTab()
      case 'weather':
        return renderWeatherTab()
      case 'resorts':
        return renderResortsTab()
      default:
        return null
    }
  }

  return (
    <section className="card mt-6 space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-lg font-bold text-adh-blue">Data Editor</h2>
          <p className="text-xs text-adh-soft-ink">
            {requiresToken
              ? 'Paste the same API token configured on the server to unlock write access.'
              : 'Server is running without API_TOKEN so edits are open locally.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="password"
            placeholder="API token"
            className="border rounded-lg px-3 py-2 text-sm w-52 md:w-64"
            value={token}
            onChange={e => setToken(e.target.value)}
          />
          <button
            type="button"
            className="px-3 py-2 text-sm font-semibold rounded-xl bg-adh-blue text-white disabled:opacity-60"
            onClick={verifyToken}
            disabled={busy}
          >
            Verify
          </button>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {tabs.map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-3 py-1.5 text-sm font-semibold rounded-full ${tab === t.key ? 'bg-adh-blue text-white' : 'bg-gray-100 text-adh-ink'}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {renderStatus()}
      {renderContent()}
    </section>
  )
}
