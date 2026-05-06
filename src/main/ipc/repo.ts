import type { IpcMain, Dialog } from 'electron'
import Store from 'electron-store'
import { randomUUID } from 'crypto'
import * as fs from 'fs/promises'
import * as path from 'path'
import { existsSync } from 'fs'

// ── Store ─────────────────────────────────────────────────────────────────────

interface RepoRecord { id: string; path: string; name: string; addedAt: string }
interface StoreSchema { repos: RepoRecord[]; scanPaths: string[] }

const store = new Store<StoreSchema>({
  defaults: { repos: [], scanPaths: [] }
})

// ── Handlers ──────────────────────────────────────────────────────────────────

export function registerRepoHandlers(ipcMain: IpcMain, dialog: Dialog): void {

  ipcMain.handle('repo:list', () => {
    return store.get('repos', [])
  })

  ipcMain.handle('repo:add', (_e, repoPath: string) => {
    const repos = store.get('repos', [])
    if (repos.find((r) => r.path === repoPath)) return { success: false, error: 'Already added' }
    if (!existsSync(path.join(repoPath, '.git'))) {
      return { success: false, error: 'Not a git repository' }
    }
    const record: RepoRecord = {
      id:       randomUUID(),
      path:     repoPath,
      name:     path.basename(repoPath),
      addedAt:  new Date().toISOString()
    }
    store.set('repos', [...repos, record])
    return { success: true, repo: record }
  })

  ipcMain.handle('repo:remove', (_e, id: string) => {
    const repos = store.get('repos', []).filter((r) => r.id !== id)
    store.set('repos', repos)
    return { success: true }
  })

  ipcMain.handle('repo:pickFolder', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory'],
      title: 'Select Git Repository'
    })
    if (result.canceled || result.filePaths.length === 0) return { canceled: true, path: null }
    return { canceled: false, path: result.filePaths[0] }
  })

  ipcMain.handle('repo:scan', async (_e, rootPath: string) => {
    const found: string[] = []
    const MAX_DEPTH = 4

    async function walk(dir: string, depth: number): Promise<void> {
      if (depth > MAX_DEPTH) return
      try {
        const entries = await fs.readdir(dir, { withFileTypes: true })
        for (const entry of entries) {
          if (!entry.isDirectory()) continue
          if (entry.name.startsWith('.') && entry.name !== '.git') continue
          const fullPath = path.join(dir, entry.name)
          if (entry.name === '.git') {
            found.push(dir)
            return
          }
          await walk(fullPath, depth + 1)
        }
      } catch { /* permission errors are fine */ }
    }

    await walk(rootPath, 0)
    return { success: true, repos: found }
  })

  ipcMain.handle('repo:getScanPaths', () => store.get('scanPaths', []))

  ipcMain.handle('repo:addScanPath', (_e, scanPath: string) => {
    const paths = store.get('scanPaths', [])
    if (!paths.includes(scanPath)) store.set('scanPaths', [...paths, scanPath])
    return { success: true }
  })

  ipcMain.handle('repo:removeScanPath', (_e, scanPath: string) => {
    store.set('scanPaths', store.get('scanPaths', []).filter((p) => p !== scanPath))
    return { success: true }
  })
}
