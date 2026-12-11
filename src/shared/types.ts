export const APPLICATION_STATUSES = ['Applied', 'Interview', 'Offer', 'Rejected'] as const
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number]

export const PLATFORMS = ['linkedin', 'jobright', 'other'] as const
export type Platform = (typeof PLATFORMS)[number]

export interface JobApplication {
  id: string
  company: string
  role: string
  url: string
  platform: Platform
  status: ApplicationStatus
  notes: string
  createdAt: string
}

export interface NewApplicationInput {
  company: string
  role: string
  url: string
  platform: Platform
  status?: ApplicationStatus
  notes: string
}

export interface ApplogApi {
  getApps: () => Promise<JobApplication[]>
  addApp: (app: NewApplicationInput) => Promise<JobApplication>
  updateStatus: (id: string, status: ApplicationStatus) => Promise<JobApplication[]>
  deleteApp: (id: string) => Promise<JobApplication[]>
  readClipboard: () => Promise<string>
}
