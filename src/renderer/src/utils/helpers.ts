import type { JobApplication, Platform } from '@shared/types'

export function guessPlatformFromUrl(rawUrl: string): Platform {
  const trimmed = (rawUrl ?? '').trim()
  if (!trimmed) return 'other'
  try {
    const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
    const parsed = new URL(candidate)
    const host = parsed.hostname.toLowerCase()
    if (host === 'linkedin.com' || host.endsWith('.linkedin.com') || host === 'lnkd.in') {
      return 'linkedin'
    }
    if (host === 'jobright.ai' || host.endsWith('.jobright.ai') || host.includes('jobright.')) {
      return 'jobright'
    }
    return 'other'
  } catch {
    return 'other'
  }
}

export function parseClipboardForQuickAdd(clipboardText: string): {
  isUrl: boolean
  url: string
  platform: Platform
} {
  const trimmed = (clipboardText ?? '').trim()
  if (!trimmed || /\s/.test(trimmed)) {
    return { isUrl: false, url: '', platform: 'other' }
  }

  try {
    const parsed = new URL(trimmed)
    if (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      (parsed.hostname.includes('.') || parsed.hostname === 'localhost')
    ) {
      return {
        isUrl: true,
        url: trimmed,
        platform: guessPlatformFromUrl(trimmed)
      }
    }
  } catch {
    // Not a valid URL
  }

  return { isUrl: false, url: '', platform: 'other' }
}

export interface ApplicationStats {
  today: number
  thisWeek: number
  total: number
}

export function computeApplicationStats(
  apps: JobApplication[],
  now: Date = new Date()
): ApplicationStats {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0)
  // Monday 00:00:00 local time as start of current week
  const dayOffset = (now.getDay() + 6) % 7
  const startOfWeek = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - dayOffset,
    0,
    0,
    0,
    0
  )

  let today = 0
  let thisWeek = 0

  for (const app of apps) {
    const created = new Date(app.createdAt)
    if (Number.isNaN(created.getTime())) continue
    if (created >= startOfToday) {
      today += 1
    }
    if (created >= startOfWeek) {
      thisWeek += 1
    }
  }

  return {
    today,
    thisWeek,
    total: apps.length
  }
}

export function formatPlatformLabel(platform: Platform): string {
  switch (platform) {
    case 'linkedin':
      return 'LinkedIn'
    case 'jobright':
      return 'Jobright'
    default:
      return 'Other'
  }
}

export function formatShortDate(iso: string, now: Date = new Date()): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'

  const sameYear = date.getFullYear() === now.getFullYear()
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' })
  }).format(date)
}

export function formatRelativeDate(iso: string, now: Date = new Date()): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'

  const startOfDay = (d: Date): number =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const days = Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000)

  if (days <= 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days < 7) return `${days} days ago`
  return formatShortDate(iso, now)
}

export function formatFullDateTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(date)
}
