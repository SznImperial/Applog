<div align="center">

<img src="resources/icon.png" width="88" alt="Applog icon" />

# Applog

**Log a job application in two seconds, from anywhere.**

Copy a job link, press <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>J</kbd>, type the company and role, and hit <kbd>Enter</kbd>.<br />
Applog lives in your system tray and keeps everything stored locally.

![Electron](https://img.shields.io/badge/Electron-35-2b2e3a?logo=electron&logoColor=9feaf9)
![React](https://img.shields.io/badge/React-19-2b2e3a?logo=react&logoColor=61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-5-2b2e3a?logo=typescript&logoColor=3178c6)
![Platform](https://img.shields.io/badge/platform-Windows-2b2e3a?logo=windows&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-14b8a6)

<img src="docs/screenshots/main.png" alt="Applog main window" width="820" />

</div>

## Features

- **Global quick-add.** <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>J</kbd> opens a small always-on-top window from any app.
- **Clipboard-aware.** If your clipboard holds a URL, Applog prefills it and detects the platform (LinkedIn, Jobright, or Other).
- **Stays out of the way.** Closing the window sends Applog to the tray (Open, Quick Add, Quit).
- **At-a-glance stats.** Counts for today, this week, and all time.
- **Find things fast.** Search across company, role, notes, and URL, and filter by status with live counts.
- **Inline editing.** Change status from the table. Deleting takes two clicks, so a stray click can't remove a row.
- **Local and private.** Data stays in a JSON file on your machine. There's no account and no network access.

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/quick-add.png" alt="Quick add window" /></td>
    <td width="50%"><img src="docs/screenshots/filtered.png" alt="Filtered by status" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Quick add, prefilled from the clipboard</sub></td>
    <td align="center"><sub>Filtering by status</sub></td>
  </tr>
</table>

## Getting started

**Prerequisites:** Node.js 20+ and npm 10+.

```bash
npm install      # install dependencies
npm run dev      # start in development mode with hot reload
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Start in development mode with HMR |
| `npm run build` | Type-check and compile to `out/` |
| `npm start` | Preview the compiled production build |
| `npm run build:win` | Build a Windows NSIS installer in `dist/` |
| `npm run icons` | Regenerate `resources/icon.png` and `build/icon.ico` |
| `npm run screenshots` | Regenerate `docs/screenshots/` using demo data |

> `npm run screenshots` uses a temporary profile with demo data, so it never reads or changes your real applications.

## Keyboard shortcuts

| Shortcut | Where | Action |
| --- | --- | --- |
| <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>J</kbd> | Anywhere | Open quick add |
| <kbd>Enter</kbd> | Quick add | Save, notify, and close |
| <kbd>Esc</kbd> | Quick add | Close without saving |
| <kbd>Ctrl</kbd>+<kbd>F</kbd> | Main window | Focus search |
| <kbd>Esc</kbd> | Search field | Clear search |

On macOS, use <kbd>Cmd</kbd> instead of <kbd>Ctrl</kbd>.

## Where data is stored

Applications are saved by [`electron-store`](https://github.com/sindresorhus/electron-store) in:

```
%APPDATA%\Applog\applog-data.json
```

Each entry looks like this:

```ts
{
  id: string
  company: string
  role: string
  url: string
  platform: 'linkedin' | 'jobright' | 'other'
  status: 'Applied' | 'Interview' | 'Offer' | 'Rejected'
  notes: string
  createdAt: string // ISO 8601
}
```

## Architecture

```mermaid
flowchart LR
  subgraph Main["Main process"]
    Tray["Tray menu"]
    Hotkey["globalShortcut<br/>Ctrl+Shift+J"]
    IPC["ipcMain handlers"]
    Store[("electron-store")]
    Notify["Notification"]
  end
  subgraph Preload["Preload (contextBridge)"]
    API["window.api<br/>getApps · addApp · updateStatus<br/>deleteApp · readClipboard"]
  end
  subgraph Renderer["Renderer (React)"]
    MainView["Main window"]
    QuickAdd["Quick-add window"]
  end
  Tray --> MainView
  Tray --> QuickAdd
  Hotkey --> QuickAdd
  MainView <--> API
  QuickAdd <--> API
  API <--> IPC
  IPC <--> Store
  IPC --> Notify
```

The renderer runs with `contextIsolation: true` and `nodeIntegration: false`. Its only way to reach the main process is the five methods exposed in the preload script.

```
src/
├── main/            # app lifecycle, tray, hotkey, IPC, storage
├── preload/         # contextBridge API + window typings
├── renderer/        # React UI (main view + quick-add view)
└── shared/          # types shared across processes
scripts/             # icon + screenshot generators
build/, resources/   # app icons
```

## Packaging

```bash
npm run build:win
```

This writes `dist/applog-1.0.0-setup.exe`, an NSIS installer that lets you choose the install directory and creates a desktop shortcut. The config in [`electron-builder.yml`](electron-builder.yml) reuses the Electron binary from `node_modules`, so packaging doesn't download Electron again.

## License

[MIT](LICENSE)
