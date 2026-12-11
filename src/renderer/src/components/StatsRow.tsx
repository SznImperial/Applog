import type { ApplicationStats } from '@renderer/utils/helpers'

interface StatsRowProps {
  stats: ApplicationStats
}

export function StatsRow({ stats }: StatsRowProps) {
  return (
    <section className="stats-grid" aria-label="Application statistics">
      <div className="stat-card stat-card--accent">
        <span className="stat-label">Today</span>
        <span className="stat-value">{stats.today}</span>
      </div>
      <div className="stat-card">
        <span className="stat-label">This Week</span>
        <span className="stat-value">{stats.thisWeek}</span>
      </div>
      <div className="stat-card">
        <span className="stat-label">Total</span>
        <span className="stat-value">{stats.total}</span>
      </div>
    </section>
  )
}
