import { nativeImage, type NativeImage } from 'electron'
import { existsSync } from 'fs'
import { join } from 'path'

// Fallback 16x16 crisp teal-accented icon PNG data URL in case resource file is missing
const FALLBACK_ICON_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAWUlEQVQ4T2NkoBAwUqifYdQABhqAC5A04P///4wMDAxM5BqCrgFkg6EG4DMEWRNMA7INwWsIXgOwGYKsCdkQsgzApxndEGSNiRn+///PyMjIyESsOoYRAwBnWhMR8t2WTwAAAABJRU5ErkJggg=='

export function getAppIcon(): NativeImage {
  const candidates = [
    join(__dirname, '../../resources/icon.png'),
    join(process.resourcesPath, 'icon.png')
  ]

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      const img = nativeImage.createFromPath(candidate)
      if (!img.isEmpty()) {
        return img
      }
    }
  }

  return nativeImage.createFromDataURL(FALLBACK_ICON_DATA_URL)
}

export function getTrayIcon(): NativeImage {
  const icon = getAppIcon()
  return process.platform === 'win32' ? icon.resize({ width: 16, height: 16 }) : icon
}
