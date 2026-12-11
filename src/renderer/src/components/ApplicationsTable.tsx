import { useEffect, useState } from 'react'
import {
  APPLICATION_STATUSES,
  type ApplicationStatus,
  type JobApplication
} from '@shared/types'
import {
  formatFullDateTime,
  formatPlatformLabel,
  formatRelativeDate
} from '@renderer/utils/helpers'
import { ClipboardListIcon, ExternalLinkIcon, TrashIcon } from './icons'

interface ApplicationsTableProps {
  apps: JobApplication[]
  totalCount: number
  onStatusChange: (id: string, status: ApplicationStatus) => void
  onDelete: (id: string) => void
  onClearFilters: () => void
}

function toHref(url: string): string {
  return /^https?:\/\//i.test(url) ? url : `https://${url}`
}

/** Two-step delete: first click arms, second click confirms. Disarms after 3s or on blur. */
function DeleteButton({ label, onConfirm }: { label: string; onConfirm: () => void }) {
  const [armed, setArmed] = useState(false)

  useEffect(() => {
    if (!armed) return
    const timer = setTimeout(() => setArmed(false), 3000)
    return () => clearTimeout(timer)
  }, [armed])

  return (
    <button
      type="button"
      className={`delete-btn ${armed ? 'delete-btn--armed' : ''}`}
      aria-label={armed ? `Confirm delete ${label}` : `Delete ${label}`}
      title={armed ? 'Click again to delete' : 'Delete application'}
      onClick={() => (armed ? onConfirm() : setArmed(true))}
      onBlur={() => setArmed(false)}
    >
      {armed ? 'Delete?' : <TrashIcon />}
    </button>
  )
}

export function ApplicationsTable({
  apps,
  totalCount,
  onStatusChange,
  onDelete,
  onClearFilters
}: ApplicationsTableProps) {
  if (totalCount === 0) {
    return (
      <div className="table-panel">
        <div className="empty-state" role="status">
          <div className="empty-icon">
            <ClipboardListIcon size={18} />
          </div>
          <h2 className="empty-title">No applications logged yet</h2>
          <p className="empty-desc">
            Copy a job posting URL and press <kbd className="kbd">Ctrl+Shift+J</kbd> anywhere to
            record your first application.
          </p>
        </div>
      </div>
    )
  }

  if (apps.length === 0) {
    return (
      <div className="table-panel">
        <div className="empty-state" role="status">
          <h2 className="empty-title">No matching applications</h2>
          <p className="empty-desc">No applications match your current search or status filter.</p>
          <button type="button" className="ghost-btn" onClick={onClearFilters}>
            Reset filters
          </button>
        </div>
      </div>
    )
  }

  const isFiltered = apps.length !== totalCount

  return (
    <div className="table-panel">
      <div className="table-scroll">
        <table className="apps-table">
          <thead>
            <tr>
              <th scope="col">Company</th>
              <th scope="col">Role</th>
              <th scope="col">Platform</th>
              <th scope="col">Status</th>
              <th scope="col">Notes</th>
              <th scope="col">Added</th>
              <th scope="col">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {apps.map((app) => (
              <tr key={app.id}>
                <td className="cell-company" title={app.company}>
                  {app.company}
                </td>
                <td className="cell-role">
                  <div className="role-wrap">
                    <span className="role-text" title={app.role}>
                      {app.role}
                    </span>
                    {app.url ? (
                      <a
                        href={toHref(app.url)}
                        target="_blank"
                        rel="noreferrer"
                        className="ext-link"
                        title={app.url}
                        aria-label={`Open job posting for ${app.role} at ${app.company}`}
                      >
                        <ExternalLinkIcon size={13} />
                      </a>
                    ) : null}
                  </div>
                </td>
                <td>
                  <span className="platform-tag">{formatPlatformLabel(app.platform)}</span>
                </td>
                <td>
                  <div className="status-select-wrap">
                    <span className={`status-dot status-dot--${app.status}`} aria-hidden="true" />
                    <select
                      className={`status-select status-select--${app.status}`}
                      value={app.status}
                      aria-label={`Status for ${app.role} at ${app.company}`}
                      onChange={(e) => onStatusChange(app.id, e.target.value as ApplicationStatus)}
                    >
                      {APPLICATION_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </div>
                </td>
                <td className="cell-notes" title={app.notes || undefined}>
                  {app.notes || <span className="cell-empty">—</span>}
                </td>
                <td className="cell-date" title={formatFullDateTime(app.createdAt)}>
                  {formatRelativeDate(app.createdAt)}
                </td>
                <td className="cell-actions">
                  <DeleteButton
                    label={`${app.role} at ${app.company}`}
                    onConfirm={() => onDelete(app.id)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="table-footer" aria-live="polite">
        <span>
          {isFiltered
            ? `Showing ${apps.length} of ${totalCount}`
            : `${totalCount} ${totalCount === 1 ? 'application' : 'applications'}`}
        </span>
        {isFiltered ? (
          <button type="button" className="link-btn" onClick={onClearFilters}>
            Clear filters
          </button>
        ) : null}
      </div>
    </div>
  )
}
