export default function Kpi({ label, value, delta }) {
  const arrow = delta > 0 ? '▲' : delta < 0 ? '▼' : '—'
  const color = delta > 0 ? 'text-green-700' : delta < 0 ? 'text-red-700' : 'text-adh-soft-ink'
  return (
    <div>
      <div className="kpi">{value}</div>
      <div className="kpi-sub">{label} <span className={`${color} font-bold ml-2`}>{arrow} {Math.abs(delta)}%</span></div>
    </div>
  )
}
