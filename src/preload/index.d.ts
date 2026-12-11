import type { ApplogApi } from '../shared/types'

declare global {
  interface Window {
    api: ApplogApi
  }
}
