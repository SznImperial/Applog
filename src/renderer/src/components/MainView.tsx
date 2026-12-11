import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  APPLICATION_STATUSES,
  type ApplicationStatus,
  type JobApplication
} from '@shared/types'
import { computeApplicationStats } from '@renderer/utils/helpers'
import { StatsRow } from './StatsRow'
import { ApplicationsTable } from './ApplicationsTable'
import { LogoMark, SearchIcon } from './icons'

type StatusFilter = 'All' | ApplicationStatus
const FILTER_OPTIONS: readonly StatusFilter[] = ['All', ...APPLICATION_STATUSES]

export function MainView() {
  const [apps, setApps] = useState<JobApplication[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All')
  const searchRef = useRef<HTMLInputElement>(null)

  const loadApps = useCallback(async () => {
    setApps(await window.api.getApps())
  }, [])

  useEffect(() => {
    loadApps()
    const handleRefresh = () => loadApps()
    window.addEventListener('focus', handleRefresh)
    window.addEventListener('applog:updated', handleRefresh)
    return () => {
      window.removeEventListener('focus', handleRefresh)
      window.removeEventListener('applog:updated', handleRefresh)
    }
  }, [loadApps])

  // Ctrl/Cmd+F focuses search; Esc inside search clears it.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault()
        searchRef.current?.focus()
        searchRef.current?.select()
      } else if (e.key === 'Escape' && document.activeElement === searchRef.current) {
        setSearch('')
        searchRef.current?.blur()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const stats = useMemo(() => computeApplicationStats(apps), [apps])

  const statusCounts = useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      All: apps.length,
      Applied: 0,
      Interview: 0,
      Offer: 0,
      Rejected: 0
    }
    for (const item of apps) counts[item.status] += 1
    return counts
  }, [apps])

  const filteredApps = useMemo(() => {
    const query = search.trim().toLowerCase()
    return apps.filter((item) => {
      if (statusFilter !== 'All' && item.status !== statusFilter) return false
      if (!query) return true
      return [item.company, item.role, item.platform, item.notes, item.url].some((field) =>
        field.toLowerCase().includes(query)
      )
    })
  }, [apps, search, statusFilter])

  const handleStatusChange = async (id: string, status: ApplicationStatus) => {
    setApps((prev) => prev.map((item) => (item.id === id ? { ...item, status } : item)))
    setApps(await window.api.updateStatus(id, status))
  }

  const handleDelete = async (id: string) => {
    setApps((prev) => prev.filter((item) => item.id !== id))
    setApps(await window.api.deleteApp(id))
  }

  const handleClearFilters = () => {
    setSearch('')
    setStatusFilter('All')
  }

  return (
    <main className="main-shell">
      <header className="app-header">
        <div className="app-brand">
          <LogoMark />
          <h1 className="app-title">Applog</h1>
          <span className="app-subtitle">Job Applications</span>
        </div>
        <div className="shortcut-hint">
          <span>Quick Add</span>
          <kbd className="kbd">Ctrl+Shift+J</kbd>
        </div>
      </header>

      <StatsRow stats={stats} />

      <div className="toolbar">
        <div className="search-wrapper">
          <SearchIcon className="search-icon" />
          <input
            ref={searchRef}
            type="search"
            className="search-input"
            aria-label="Search applications"
            placeholder="Search company, role, or notes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search ? null : (
            <kbd className="kbd search-kbd" aria-hidden="true">
              Ctrl F
            </kbd>
          )}
        </div>

        <div className="status-filters" role="group" aria-label="Filter by status">
          {FILTER_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              data-filter={option}
              className={`filter-pill ${statusFilter === option ? 'filter-pill--active' : ''}`}
              aria-pressed={statusFilter === option}
              onClick={() => setStatusFilter(option)}
            >
              {option}
              <span className="filter-pill-count">{statusCounts[option]}</span>
            </button>
          ))}
        </div>
      </div>

      <ApplicationsTable
        apps={filteredApps}
        totalCount={apps.length}
        onStatusChange={handleStatusChange}
        onDelete={handleDelete}
        onClearFilters={handleClearFilters}
      />
    </main>
  )
}
