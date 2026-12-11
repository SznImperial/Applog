import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import {
  APPLICATION_STATUSES,
  PLATFORMS,
  type ApplicationStatus,
  type Platform
} from '@shared/types'
import {
  formatPlatformLabel,
  guessPlatformFromUrl,
  parseClipboardForQuickAdd
} from '@renderer/utils/helpers'
import { CloseIcon, LogoMark } from './icons'

export function QuickAddView() {
  const [company, setCompany] = useState('')
  const [role, setRole] = useState('')
  const [url, setUrl] = useState('')
  const [platform, setPlatform] = useState<Platform>('other')
  const [platformOverridden, setPlatformOverridden] = useState(false)
  const [status, setStatus] = useState<ApplicationStatus>('Applied')
  const [notes, setNotes] = useState('')
  const [prefilledFromClipboard, setPrefilledFromClipboard] = useState(false)
  const [validationError, setValidationError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const companyRef = useRef<HTMLInputElement>(null)
  const roleRef = useRef<HTMLInputElement>(null)

  const hydrateFromClipboard = useCallback(async () => {
    try {
      const clip = await window.api.readClipboard()
      const parsed = parseClipboardForQuickAdd(clip)
      if (parsed.isUrl) {
        setUrl(parsed.url)
        setPlatform(parsed.platform)
        setPlatformOverridden(false)
        setPrefilledFromClipboard(true)
      }
    } catch {
      // Ignore clipboard read failures
    } finally {
      companyRef.current?.focus()
    }
  }, [])

  useEffect(() => {
    hydrateFromClipboard()

    const handleReopen = () => {
      hydrateFromClipboard()
    }

    const handleGlobalKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        window.close()
      }
    }

    window.addEventListener('applog:quick-add-open', handleReopen)
    window.addEventListener('keydown', handleGlobalKeyDown)
    return () => {
      window.removeEventListener('applog:quick-add-open', handleReopen)
      window.removeEventListener('keydown', handleGlobalKeyDown)
    }
  }, [hydrateFromClipboard])

  const handleUrlChange = (nextUrl: string) => {
    setUrl(nextUrl)
    setPrefilledFromClipboard(false)
    if (!platformOverridden) {
      setPlatform(guessPlatformFromUrl(nextUrl))
    }
  }

  const submitApplication = async () => {
    if (isSaving) return

    const trimmedCompany = company.trim()
    const trimmedRole = role.trim()

    if (!trimmedCompany) {
      setValidationError('Enter a company name')
      companyRef.current?.focus()
      return
    }

    if (!trimmedRole) {
      setValidationError('Enter a role title')
      roleRef.current?.focus()
      return
    }

    setValidationError('')
    setIsSaving(true)

    try {
      await window.api.addApp({
        company: trimmedCompany,
        role: trimmedRole,
        url: url.trim(),
        platform,
        status,
        notes: notes.trim()
      })
      window.close()
    } catch (err) {
      setValidationError(err instanceof Error ? err.message : 'Unable to save application')
      setIsSaving(false)
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    void submitApplication()
  }

  const handleFormKeyDown = (e: KeyboardEvent<HTMLFormElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void submitApplication()
    }
  }

  return (
    <div className="quick-shell">
      <header className="quick-header">
        <h1 className="quick-header-title">
          <LogoMark size={16} />

          <span>Quick Add Application</span>
        </h1>
        <button
          type="button"
          className="quick-close-btn"
          aria-label="Close quick add window"
          title="Close (Esc)"
          onClick={() => window.close()}
        >
          <CloseIcon />
        </button>
      </header>

      <form className="quick-form" onSubmit={handleSubmit} onKeyDown={handleFormKeyDown} noValidate>
        <div className="quick-fields">
          <div className="field-row-2">
            <div className="field">
              <label className="field-label" htmlFor="qa-company">
                Company
              </label>
              <input
                ref={companyRef}
                id="qa-company"
                type="text"
                className="text-input"
                placeholder="Company name"
                value={company}
                onChange={(e) => {
                  setCompany(e.target.value)
                  if (validationError) setValidationError('')
                }}
                autoFocus
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="qa-role">
                Role
              </label>
              <input
                ref={roleRef}
                id="qa-role"
                type="text"
                className="text-input"
                placeholder="Role title"
                value={role}
                onChange={(e) => {
                  setRole(e.target.value)
                  if (validationError) setValidationError('')
                }}
              />
            </div>
          </div>

          <div className="field">
            <div className="field-label-row">
              <label className="field-label" htmlFor="qa-url">
                Job URL
              </label>
              {prefilledFromClipboard ? (
                <span className="prefill-badge">From clipboard</span>
              ) : null}
            </div>
            <input
              id="qa-url"
              type="text"
              inputMode="url"
              className="text-input"
              placeholder="https://..."
              value={url}
              onChange={(e) => handleUrlChange(e.target.value)}
            />
          </div>

          <div className="field-row-2">
            <div className="field">
              <label className="field-label" htmlFor="qa-platform">
                Platform
              </label>
              <select
                id="qa-platform"
                className="select-input"
                value={platform}
                onChange={(e) => {
                  setPlatform(e.target.value as Platform)
                  setPlatformOverridden(true)
                }}
              >
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {formatPlatformLabel(p)}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="qa-status">
                Status
              </label>
              <select
                id="qa-status"
                className="select-input"
                value={status}
                onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
              >
                {APPLICATION_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="qa-notes">
              Notes
            </label>
            <input
              id="qa-notes"
              type="text"
              className="text-input"
              placeholder="Optional notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>

        <footer className="quick-footer">
          {validationError ? (
            <span className="quick-error" role="alert">
              {validationError}
            </span>
          ) : (
            <span className="quick-footer-hint">
              <kbd className="kbd">Enter</kbd> save <kbd className="kbd">Esc</kbd> close
            </span>
          )}
          <button type="submit" className="primary-btn" disabled={isSaving}>
            {isSaving ? 'Saving…' : 'Save'}
          </button>
        </footer>
      </form>
    </div>
  )
}
