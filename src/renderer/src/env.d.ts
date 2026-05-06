/// <reference types="vite/client" />

// ── Repo ──────────────────────────────────────────────────────────────────────

export interface RepoRecord {
  id:      string
  path:    string
  name:    string
  addedAt: string
}

export interface GitFileStatus {
  path:   string
  status: 'M' | 'A' | 'D' | '?' | 'R' | 'S' | string
  staged: boolean
}

export interface RepoStatus {
  isRepo:  boolean
  branch:  string | null
  ahead:   number
  behind:  number
  files:   GitFileStatus[]
  error?:  string
}

export interface GitCommit {
  hash:     string
  fullHash: string
  message:  string
  author:   string
  email:    string
  date:     string
  refs:     string
}

export interface GitBranchInfo {
  branches: string[]
  remote:   string[]
  current:  string | null
}

export interface StashEntry {
  index:   number
  message: string
  date:    string
  hash:    string
}

export interface RemoteEntry {
  name:     string
  fetchUrl: string
  pushUrl:  string
}

export interface CommitFileEntry {
  status: string
  path:   string
}

// ── API ───────────────────────────────────────────────────────────────────────

interface RepoApi {
  list:           ()                    => Promise<RepoRecord[]>
  add:            (path: string)        => Promise<{ success: boolean; repo?: RepoRecord; error?: string }>
  remove:         (id: string)          => Promise<{ success: boolean }>
  pickFolder:     ()                    => Promise<{ canceled: boolean; path: string | null }>
  scan:           (rootPath: string)    => Promise<{ success: boolean; repos: string[] }>
  getScanPaths:   ()                    => Promise<string[]>
  addScanPath:    (path: string)        => Promise<{ success: boolean }>
  removeScanPath: (path: string)        => Promise<{ success: boolean }>
}

interface GitApi {
  status:       (repoPath: string)                                    => Promise<RepoStatus & { success: boolean }>
  log:          (repoPath: string, maxCount?: number)                 => Promise<{ success: boolean; log: GitCommit[] }>
  diff:         (repoPath: string, filePath?: string, hash?: string)  => Promise<{ success: boolean; diff: string; error?: string }>
  add:          (repoPath: string, files: string[])                   => Promise<{ success: boolean; error?: string }>
  unstage:      (repoPath: string, files: string[])                   => Promise<{ success: boolean; error?: string }>
  commit:       (repoPath: string, message: string)                   => Promise<{ success: boolean; commit?: string; error?: string }>
  push:         (repoPath: string, remote?: string, branch?: string)  => Promise<{ success: boolean; error?: string }>
  pull:         (repoPath: string, remote?: string, branch?: string)  => Promise<{ success: boolean; error?: string }>
  fetch:        (repoPath: string, remote?: string)                   => Promise<{ success: boolean; error?: string }>
  init:         (repoPath: string)                                    => Promise<{ success: boolean; error?: string }>
  branches:     (repoPath: string)                                    => Promise<GitBranchInfo & { success: boolean }>
  checkout:     (repoPath: string, branch: string)                    => Promise<{ success: boolean; error?: string }>
  createBranch: (repoPath: string, name: string, checkout: boolean)   => Promise<{ success: boolean; error?: string }>
  deleteBranch: (repoPath: string, name: string)                      => Promise<{ success: boolean; error?: string }>
  stashList:    (repoPath: string)                                    => Promise<{ success: boolean; stashes: StashEntry[] }>
  stash:        (repoPath: string, message?: string)                  => Promise<{ success: boolean; error?: string }>
  stashPop:     (repoPath: string, index: number)                     => Promise<{ success: boolean; error?: string }>
  stashApply:   (repoPath: string, index: number)                     => Promise<{ success: boolean; error?: string }>
  stashDrop:    (repoPath: string, index: number)                     => Promise<{ success: boolean; error?: string }>
  remotes:      (repoPath: string)                                    => Promise<{ success: boolean; remotes: RemoteEntry[] }>
  addRemote:    (repoPath: string, name: string, url: string)         => Promise<{ success: boolean; error?: string }>
  removeRemote: (repoPath: string, name: string)                      => Promise<{ success: boolean; error?: string }>
  commitFiles:  (repoPath: string, hash: string)                      => Promise<{ success: boolean; files: CommitFileEntry[] }>
}

interface Api {
  minimize: () => void
  maximize: () => void
  close:    () => void
  repo:     RepoApi
  git:      GitApi
}

declare global {
  interface Window { api: Api }
}
