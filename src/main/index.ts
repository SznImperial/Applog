import {
  app,
  BrowserWindow,
  clipboard,
  globalShortcut,
  ipcMain,
  Menu,
  Notification,
  shell,
  Tray
} from 'electron'
import { join } from 'path'
import {
  addApplication,
  deleteApplication,
  getApplications,
  updateApplicationStatus
} from './store'
import { getAppIcon, getTrayIcon } from './icon'
import type { ApplicationStatus, NewApplicationInput } from '../shared/types'

const QUICK_ADD_SHORTCUT = 'CmdOrCtrl+Shift+J'

let mainWindow: BrowserWindow | null = null
let quickAddWindow: BrowserWindow | null = null
let tray: Tray | null = null
let isQuitting = false
let activeNotification: Notification | null = null

function notifyMainWindowUpdated(): void {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents
      .executeJavaScript("window.dispatchEvent(new Event('applog:updated'))")
      .catch(() => {})
  }
}

function loadRendererRoute(win: BrowserWindow, hash?: string): void {
  const devUrl = process.env['ELECTRON_RENDERER_URL']
  if (devUrl) {
    win.loadURL(hash ? `${devUrl}#/${hash}` : devUrl)
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'), hash ? { hash } : undefined)
  }
}

function createMainWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1040,
    height: 680,
    minWidth: 760,
    minHeight: 480,
    show: false,
    title: 'Applog',
    icon: getAppIcon(),
    backgroundColor: '#0b0d10',
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  win.setMenuBarVisibility(false)

  win.on('ready-to-show', () => {
    win.show()
  })

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      shell.openExternal(url)
    }
    return { action: 'deny' }
  })

  win.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault()
      win.hide()
    }
  })

  win.on('closed', () => {
    mainWindow = null
  })

  loadRendererRoute(win)
  mainWindow = win
  return win
}

function openMainWindow(): void {
  if (!mainWindow || mainWindow.isDestroyed()) {
    createMainWindow()
    return
  }
  if (mainWindow.isMinimized()) {
    mainWindow.restore()
  }
  mainWindow.show()
  mainWindow.focus()
}

function openQuickAddWindow(): void {
  if (quickAddWindow && !quickAddWindow.isDestroyed()) {
    quickAddWindow.show()
    quickAddWindow.focus()
    quickAddWindow.webContents
      .executeJavaScript("window.dispatchEvent(new Event('applog:quick-add-open'))")
      .catch(() => {})
    return
  }

  const win = new BrowserWindow({
    width: 460,
    height: 392,
    frame: false,
    alwaysOnTop: true,
    resizable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    show: false,
    center: true,
    title: 'Quick Add — Applog',
    icon: getAppIcon(),
    backgroundColor: '#0b0d10',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  win.on('ready-to-show', () => {
    win.show()
    win.focus()
  })

  win.on('closed', () => {
    quickAddWindow = null
  })

  loadRendererRoute(win, 'quick-add')
  quickAddWindow = win
}

function createTray(): void {
  tray = new Tray(getTrayIcon())
  tray.setToolTip('Applog — Ctrl+Shift+J to quick add')

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Open',
      click: () => openMainWindow()
    },
    {
      label: 'Quick Add',
      accelerator: QUICK_ADD_SHORTCUT,
      click: () => openQuickAddWindow()
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        isQuitting = true
        app.quit()
      }
    }
  ])

  tray.setContextMenu(contextMenu)
  tray.on('click', () => openMainWindow())
}

function registerIpcHandlers(): void {
  ipcMain.handle('apps:get', () => {
    return getApplications()
  })

  ipcMain.handle('apps:add', (_event, input: NewApplicationInput) => {
    const created = addApplication(input)
    notifyMainWindowUpdated()

    if (Notification.isSupported()) {
      activeNotification = new Notification({
        title: 'Application Logged',
        body: `${created.role} at ${created.company}`
      })
      activeNotification.show()
    }

    return created
  })

  ipcMain.handle('apps:update-status', (_event, id: string, status: ApplicationStatus) => {
    const updated = updateApplicationStatus(id, status)
    notifyMainWindowUpdated()
    return updated
  })

  ipcMain.handle('apps:delete', (_event, id: string) => {
    const updated = deleteApplication(id)
    notifyMainWindowUpdated()
    return updated
  })

  ipcMain.handle('clipboard:read', () => {
    return clipboard.readText()
  })
}

const gotSingleInstanceLock = app.requestSingleInstanceLock()

if (!gotSingleInstanceLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    openMainWindow()
  })

  app.whenReady().then(() => {
    app.setAppUserModelId('com.applog.app')
    Menu.setApplicationMenu(null)

    registerIpcHandlers()
    createTray()
    createMainWindow()

    const registered = globalShortcut.register(QUICK_ADD_SHORTCUT, () => {
      openQuickAddWindow()
    })

    if (!registered && Notification.isSupported()) {
      new Notification({
        title: 'Quick Add shortcut unavailable',
        body: 'Ctrl+Shift+J is used by another app. Use the tray menu to quick add.'
      }).show()
    }

    app.on('activate', () => {
      openMainWindow()
    })
  })
}

app.on('before-quit', () => {
  isQuitting = true
})

app.on('will-quit', () => {
  globalShortcut.unregisterAll()
})

app.on('window-all-closed', () => {
  // Keep application alive in the system tray when windows are closed.
})
