import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect, useCallback } from 'react'
import Sidebar     from './components/sidebar/Sidebar'
import RepoDetail  from './pages/RepoDetail'
import Settings    from './pages/Settings'
import Welcome     from './pages/Welcome'
import type { RepoRecord, RepoStatus } from './env.d'

// ── Title bar ─────────────────────────────────────────────────────────────────

function TitleBar(): JSX.Element {
  return (
    <div className="drag-region h-9 bg-git-bar border-b border-git-border flex items-center justify-between shrink-0 px-4">
      <span className="text-[11px] text-git-muted font-medium tracking-wide">Git SCM Manager</span>
      <div className="no-drag flex gap-2">
        {(['minimize', 'maximize', 'close'] as const).map((action) => (
          <button
            key={action}
            onClick={() => window.api[action]()}
            className="w-3 h-3 rounded-full transition-opacity opacity-60 hover:opacity-100"
            style={{ background: action === 'close' ? '#FF5F57' : action === 'maximize' ? '#28C840' : '#FEBC2E' }}
          />
        ))}
      </div>
    </div>
  )
}

// ── Types ─────────────────────────────────────────────────────────────────────

export interface RepoWithStatus extends RepoRecord {
  status?: RepoStatus
  loading: boolean
}

// ── App ───────────────────────────────────────────────────────────────────────

export default function App(): JSX.Element {
  const [repos,    setRepos]    = useState<RepoWithStatus[]>([])
  const [selected, setSelected] = useState<string | null>(null)

  const loadRepos = useCallback(async () => {
    const records = await window.api.repo.list()
    // Set loading placeholders first
    setRepos(records.map((r) => ({ ...r, loading: true })))
    // Enrich with live status in parallel
    const enriched = await Promise.all(
      records.map(async (r) => {
        try {
          const st = await window.api.git.status(r.path)
          return { ...r, status: st, loading: false }
        } catch {
          return { ...r, loading: false }
        }
      })
    )
    setRepos(enriched)
  }, [])

  useEffect(() => { loadRepos() }, [loadRepos])

  const handleRepoAdded = useCallback(async (path: string) => {
    const res = await window.api.repo.add(path)
    if (res.success && res.repo) {
      await loadRepos()
      setSelected(res.repo.id)
    }
    return res
  }, [loadRepos])

  const handleRepoRemoved = useCallback(async (id: string) => {
    await window.api.repo.remove(id)
    if (selected === id) setSelected(null)
    await loadRepos()
  }, [selected, loadRepos])

  const selectedRepo = repos.find((r) => r.id === selected) ?? null

  return (
    <HashRouter>
      <div className="h-screen w-screen flex flex-col bg-git-bg overflow-hidden">
        <TitleBar />
        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar */}
          <Sidebar
            repos={repos}
            selectedId={selected}
            onSelect={setSelected}
            onRepoAdded={handleRepoAdded}
            onRepoRemoved={handleRepoRemoved}
            onRefresh={loadRepos}
          />
          {/* Main content */}
          <main className="flex-1 overflow-hidden bg-git-bg">
            <Routes>
              <Route path="/"           element={selectedRepo
                ? <RepoDetail repo={selectedRepo} onRefresh={loadRepos} />
                : <Welcome onRepoAdded={handleRepoAdded} />}
              />
              <Route path="/settings"   element={<Settings onRefresh={loadRepos} />} />
              <Route path="*"           element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </div>
    </HashRouter>
  )
}
