import { contextBridge, ipcRenderer } from 'electron'

const api = {
  minimize: () => ipcRenderer.send('window:minimize'),
  maximize: () => ipcRenderer.send('window:maximize'),
  close:    () => ipcRenderer.send('window:close'),

  // ── Repo management ───────────────────────────────────────────────────────
  repo: {
    list:            ()                              => ipcRenderer.invoke('repo:list'),
    add:             (path: string)                  => ipcRenderer.invoke('repo:add', path),
    remove:          (id: string)                    => ipcRenderer.invoke('repo:remove', id),
    pickFolder:      ()                              => ipcRenderer.invoke('repo:pickFolder'),
    scan:            (rootPath: string)              => ipcRenderer.invoke('repo:scan', rootPath),
    getScanPaths:    ()                              => ipcRenderer.invoke('repo:getScanPaths'),
    addScanPath:     (path: string)                  => ipcRenderer.invoke('repo:addScanPath', path),
    removeScanPath:  (path: string)                  => ipcRenderer.invoke('repo:removeScanPath', path)
  },

  // ── Git operations ────────────────────────────────────────────────────────
  git: {
    status:       (repoPath: string)                                    => ipcRenderer.invoke('git:status', repoPath),
    log:          (repoPath: string, maxCount?: number)                 => ipcRenderer.invoke('git:log', repoPath, maxCount),
    diff:         (repoPath: string, filePath?: string, hash?: string)  => ipcRenderer.invoke('git:diff', repoPath, filePath, hash),
    add:          (repoPath: string, files: string[])                   => ipcRenderer.invoke('git:add', repoPath, files),
    unstage:      (repoPath: string, files: string[])                   => ipcRenderer.invoke('git:unstage', repoPath, files),
    commit:       (repoPath: string, message: string)                   => ipcRenderer.invoke('git:commit', repoPath, message),
    push:         (repoPath: string, remote?: string, branch?: string)  => ipcRenderer.invoke('git:push', repoPath, remote, branch),
    pull:         (repoPath: string, remote?: string, branch?: string)  => ipcRenderer.invoke('git:pull', repoPath, remote, branch),
    fetch:        (repoPath: string, remote?: string)                   => ipcRenderer.invoke('git:fetch', repoPath, remote),
    init:         (repoPath: string)                                    => ipcRenderer.invoke('git:init', repoPath),
    branches:     (repoPath: string)                                    => ipcRenderer.invoke('git:branches', repoPath),
    checkout:     (repoPath: string, branch: string)                    => ipcRenderer.invoke('git:checkout', repoPath, branch),
    createBranch: (repoPath: string, name: string, checkout: boolean)   => ipcRenderer.invoke('git:createBranch', repoPath, name, checkout),
    deleteBranch: (repoPath: string, name: string)                      => ipcRenderer.invoke('git:deleteBranch', repoPath, name),
    stashList:    (repoPath: string)                                    => ipcRenderer.invoke('git:stashList', repoPath),
    stash:        (repoPath: string, message?: string)                  => ipcRenderer.invoke('git:stash', repoPath, message),
    stashPop:     (repoPath: string, index: number)                     => ipcRenderer.invoke('git:stashPop', repoPath, index),
    stashApply:   (repoPath: string, index: number)                     => ipcRenderer.invoke('git:stashApply', repoPath, index),
    stashDrop:    (repoPath: string, index: number)                     => ipcRenderer.invoke('git:stashDrop', repoPath, index),
    remotes:      (repoPath: string)                                    => ipcRenderer.invoke('git:remotes', repoPath),
    addRemote:    (repoPath: string, name: string, url: string)         => ipcRenderer.invoke('git:addRemote', repoPath, name, url),
    removeRemote: (repoPath: string, name: string)                      => ipcRenderer.invoke('git:removeRemote', repoPath, name),
    commitFiles:  (repoPath: string, hash: string)                      => ipcRenderer.invoke('git:commitFiles', repoPath, hash)
  }
}

if (process.contextIsolated) {
  contextBridge.exposeInMainWorld('api', api)
} else {
  // @ts-ignore
  window.api = api
}
