export default function Card({ title, subtitle, children, right }) {
  return (
    <section className="card">
      <header className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-lg md:text-xl font-black text-adh-blue">{title}</h3>
          {subtitle && <p className="text-xs md:text-sm text-adh-soft-ink">{subtitle}</p>}
        </div>
        {right}
      </header>
      <div>{children}</div>
    </section>
  )
}
