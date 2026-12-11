import Store from 'electron-store'
import { randomUUID } from 'crypto'
import {
  APPLICATION_STATUSES,
  PLATFORMS,
  type ApplicationStatus,
  type JobApplication,
  type NewApplicationInput,
  type Platform
} from '../shared/types'

interface StoreSchema {
  applications: JobApplication[]
}

const StoreConstructor = (
  typeof Store === 'function' ? Store : (Store as unknown as { default: typeof Store }).default
) as typeof Store

const store = new StoreConstructor<StoreSchema>({
  name: 'applog-data',
  defaults: {
    applications: []
  }
})

function isValidStatus(status: unknown): status is ApplicationStatus {
  return typeof status === 'string' && (APPLICATION_STATUSES as readonly string[]).includes(status)
}

function isValidPlatform(platform: unknown): platform is Platform {
  return typeof platform === 'string' && (PLATFORMS as readonly string[]).includes(platform)
}

export function getApplications(): JobApplication[] {
  const apps = store.get('applications', [])
  return [...apps].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  )
}

export function addApplication(input: NewApplicationInput): JobApplication {
  const company = (input.company ?? '').trim()
  const role = (input.role ?? '').trim()

  if (!company) {
    throw new Error('Company is required')
  }
  if (!role) {
    throw new Error('Role is required')
  }

  const newApp: JobApplication = {
    id: randomUUID(),
    company,
    role,
    url: (input.url ?? '').trim(),
    platform: isValidPlatform(input.platform) ? input.platform : 'other',
    status: isValidStatus(input.status) ? input.status : 'Applied',
    notes: (input.notes ?? '').trim(),
    createdAt: new Date().toISOString()
  }

  const current = store.get('applications', [])
  store.set('applications', [newApp, ...current])
  return newApp
}

export function updateApplicationStatus(id: string, status: ApplicationStatus): JobApplication[] {
  if (!isValidStatus(status)) {
    throw new Error(`Invalid status: ${String(status)}`)
  }

  const current = store.get('applications', [])
  const updated = current.map((item) => (item.id === id ? { ...item, status } : item))
  store.set('applications', updated)
  return getApplications()
}

export function deleteApplication(id: string): JobApplication[] {
  const current = store.get('applications', [])
  const filtered = current.filter((item) => item.id !== id)
  store.set('applications', filtered)
  return getApplications()
}
