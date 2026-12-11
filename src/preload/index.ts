import { contextBridge, ipcRenderer } from 'electron'
import type { ApplogApi, ApplicationStatus, NewApplicationInput } from '../shared/types'

const api: ApplogApi = {
  getApps: () => ipcRenderer.invoke('apps:get'),
  addApp: (app: NewApplicationInput) => ipcRenderer.invoke('apps:add', app),
  updateStatus: (id: string, status: ApplicationStatus) =>
    ipcRenderer.invoke('apps:update-status', id, status),
  deleteApp: (id: string) => ipcRenderer.invoke('apps:delete', id),
  readClipboard: () => ipcRenderer.invoke('clipboard:read')
}

contextBridge.exposeInMainWorld('api', api)
