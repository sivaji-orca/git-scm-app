import type { IpcMain } from 'electron'
import simpleGit, { SimpleGit } from 'simple-git'
import { existsSync } from 'fs'
import { join } from 'path'

function git(repoPath: string): SimpleGit {
  return simpleGit(repoPath, { maxConcurrentProcesses: 6 })
}

async function isGitRepo(repoPath: string): Promise<boolean> {
  return existsSync(join(repoPath, '.git'))
}

export function registerGitHandlers(ipcMain: IpcMain): void {

  // ── Status ────────────────────────────────────────────────────────────────

  ipcMain.handle('git:status', async (_e, repoPath: string) => {
    try {
      if (!await isGitRepo(repoPath)) return { success: true, isRepo: false, files: [] }
      const s = await git(repoPath).status()
      return {
        success:  true,
        isRepo:   true,
        branch:   s.current,
        ahead:    s.ahead,
        behind:   s.behind,
        files: [
          ...s.modified.map((f) => ({ path: f, status: 'M', staged: false })),
          ...s.not_added.map((f) => ({ path: f, status: '?', staged: false })),
          ...s.created.map((f) => ({ path: f, status: 'A', staged: false })),
          ...s.deleted.map((f) => ({ path: f, status: 'D', staged: false })),
          ...s.renamed.map((f) => ({ path: typeof f === 'string' ? f : f.to, status: 'R', staged: false })),
          ...s.staged.map((f) => ({ path: f, status: 'S', staged: true }))
        ]
      }
    } catch (err) { return { success: false, error: (err as Error).message } }
  })

  // ── Log ───────────────────────────────────────────────────────────────────

  ipcMain.handle('git:log', async (_e, repoPath: string, maxCount = 100) => {
    try {
      if (!await isGitRepo(repoPath)) return { success: true, log: [] }
      const log = await git(repoPath).log({ maxCount })
      return {
        success: true,
        log: log.all.map((c) => ({
          hash:    c.hash.slice(0, 7),
          fullHash: c.hash,
          message: c.message,
          author:  c.author_name,
          email:   c.author_email,
          date:    c.date,
          refs:    c.refs
        }))
      }
    } catch (err) { return { success: false, error: (err as Error).message } }
  })

  // ── Diff ─────────────────────────────────────────────────────────────────

  ipcMain.handle('git:diff', async (_e, repoPath: string, filePath?: string, commitHash?: string) => {
    try {
      const g = git(repoPath)
      let diff: string
      if (commitHash) {
        diff = filePath
          ? await g.show([`${commitHash}`, '--', filePath])
          : await g.show([commitHash])
      } else {
        diff = filePath
          ? await g.diff(['HEAD', '--', filePath])
          : await g.diff(['HEAD'])
      }
      return { success: true, diff }
    } catch (err) { return { success: false, diff: '', error: (err as Error).message } }
  })

  // ── Stage / Add ───────────────────────────────────────────────────────────

  ipcMain.handle('git:add', async (_e, repoPath: string, files: string[]) => {
    try {
      await git(repoPath).add(files.length ? files : ['-A'])
      return { success: true }
    } catch (err) { return { success: false, error: (err as Error).message } }
  })

  ipcMain.handle('git:unstage', async (_e, repoPath: string, files: string[]) => {
    try {
      await git(repoPath).reset(['HEAD', '--', ...files])
      return { success: true }
    } catch (err) { return { success: false, error: (err as Error).message } }
  })

  // ── Commit ────────────────────────────────────────────────────────────────

  ipcMain.handle('git:commit', async (_e, repoPath: string, message: string) => {
    try {
      const result = await git(repoPath).commit(message)
      return { success: true, commit: result.commit }
    } catch (err) { return { success: false, error: (err as Error).message } }
  })

  // ── Push / Pull / Fetch ───────────────────────────────────────────────────

  ipcMain.handle('git:push', async (_e, repoPath: string, remote?: string, branch?: string) => {
    try {
      const args: string[] = []
      if (remote) args.push(remote)
      if (branch) args.push(branch)
      await git(repoPath).push(args.length ? args : undefined)
      return { success: true }
    } catch (err) { return { success: false, error: (err as Error).message } }
  })

  ipcMain.handle('git:pull', async (_e, repoPath: string, remote?: string, branch?: string) => {
    try {
      const result = args(remote, branch)
        ? await git(repoPath).pull(remote, branch)
        : await git(repoPath).pull()
      return { success: true, summary: result.summary }
    } catch (err) { return { success: false, error: (err as Error).message } }
  })

  ipcMain.handle('git:fetch', async (_e, repoPath: string, remote?: string) => {
    try {
      remote ? await git(repoPath).fetch(remote) : await git(repoPath).fetch()
      return { success: true }
    } catch (err) { return { success: false, error: (err as Error).message } }
  })

  // ── Init ──────────────────────────────────────────────────────────────────

  ipcMain.handle('git:init', async (_e, repoPath: string) => {
    try {
      await git(repoPath).init()
      return { success: true }
    } catch (err) { return { success: false, error: (err as Error).message } }
  })

  // ── Branches ──────────────────────────────────────────────────────────────

  ipcMain.handle('git:branches', async (_e, repoPath: string) => {
    try {
      if (!await isGitRepo(repoPath)) return { success: true, branches: [], remote: [], current: null }
      const b = await git(repoPath).branch(['-a'])
      const local  = b.all.filter((n) => !n.startsWith('remotes/'))
      const remote = b.all.filter((n) => n.startsWith('remotes/'))
      return { success: true, branches: local, remote, current: b.current }
    } catch (err) { return { success: false, branches: [], remote: [], current: null, error: (err as Error).message } }
  })

  ipcMain.handle('git:checkout', async (_e, repoPath: string, branch: string) => {
    try {
      await git(repoPath).checkout(branch)
      return { success: true }
    } catch (err) { return { success: false, error: (err as Error).message } }
  })

  ipcMain.handle('git:createBranch', async (_e, repoPath: string, name: string, checkout: boolean) => {
    try {
      if (checkout) await git(repoPath).checkoutLocalBranch(name)
      else          await git(repoPath).branch([name])
      return { success: true }
    } catch (err) { return { success: false, error: (err as Error).message } }
  })

  ipcMain.handle('git:deleteBranch', async (_e, repoPath: string, name: string) => {
    try {
      await git(repoPath).deleteLocalBranch(name, true)
      return { success: true }
    } catch (err) { return { success: false, error: (err as Error).message } }
  })

  // ── Stash ─────────────────────────────────────────────────────────────────

  ipcMain.handle('git:stashList', async (_e, repoPath: string) => {
    try {
      const result = await git(repoPath).stashList()
      return {
        success: true,
        stashes: result.all.map((s, i) => ({
          index:   i,
          message: s.message,
          date:    s.date,
          hash:    s.hash
        }))
      }
    } catch (err) { return { success: false, stashes: [], error: (err as Error).message } }
  })

  ipcMain.handle('git:stash', async (_e, repoPath: string, message?: string) => {
    try {
      const args = message ? ['push', '-m', message] : ['push']
      await git(repoPath).stash(args)
      return { success: true }
    } catch (err) { return { success: false, error: (err as Error).message } }
  })

  ipcMain.handle('git:stashPop', async (_e, repoPath: string, index: number) => {
    try {
      await git(repoPath).stash(['pop', `stash@{${index}}`])
      return { success: true }
    } catch (err) { return { success: false, error: (err as Error).message } }
  })

  ipcMain.handle('git:stashApply', async (_e, repoPath: string, index: number) => {
    try {
      await git(repoPath).stash(['apply', `stash@{${index}}`])
      return { success: true }
    } catch (err) { return { success: false, error: (err as Error).message } }
  })

  ipcMain.handle('git:stashDrop', async (_e, repoPath: string, index: number) => {
    try {
      await git(repoPath).stash(['drop', `stash@{${index}}`])
      return { success: true }
    } catch (err) { return { success: false, error: (err as Error).message } }
  })

  // ── Remotes ───────────────────────────────────────────────────────────────

  ipcMain.handle('git:remotes', async (_e, repoPath: string) => {
    try {
      const remotes = await git(repoPath).getRemotes(true)
      return {
        success: true,
        remotes: remotes.map((r) => ({
          name:     r.name,
          fetchUrl: r.refs.fetch,
          pushUrl:  r.refs.push
        }))
      }
    } catch (err) { return { success: false, remotes: [], error: (err as Error).message } }
  })

  ipcMain.handle('git:addRemote', async (_e, repoPath: string, name: string, url: string) => {
    try {
      await git(repoPath).addRemote(name, url)
      return { success: true }
    } catch (err) { return { success: false, error: (err as Error).message } }
  })

  ipcMain.handle('git:removeRemote', async (_e, repoPath: string, name: string) => {
    try {
      await git(repoPath).removeRemote(name)
      return { success: true }
    } catch (err) { return { success: false, error: (err as Error).message } }
  })

  // ── Show commit files ─────────────────────────────────────────────────────

  ipcMain.handle('git:commitFiles', async (_e, repoPath: string, hash: string) => {
    try {
      const result = await git(repoPath).show(['--name-status', '--format=', hash])
      const files = result.trim().split('\n')
        .filter(Boolean)
        .map((line) => {
          const [status, ...pathParts] = line.split('\t')
          return { status: status.trim(), path: pathParts.join('\t').trim() }
        })
      return { success: true, files }
    } catch (err) { return { success: false, files: [], error: (err as Error).message } }
  })
}

// Helper
function args(...vals: (string | undefined)[]): boolean {
  return vals.every((v) => v !== undefined && v !== '')
}
