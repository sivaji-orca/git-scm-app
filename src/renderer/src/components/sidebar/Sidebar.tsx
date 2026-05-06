import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { GitBranch, Plus, RefreshCw, Settings, Search, FolderSearch, X } from 'lucide-react'
import clsx from 'clsx'
import RepoSidebarItem from './RepoSidebarItem'
import type { RepoWithStatus } from '../../App'

interface Props {
  repos:         RepoWithStatus[]
  selectedId:    string | null
  onSelect:      (id: string) => void
  onRepoAdded:   (path: string) => Promise<{ success: boolean; error?: string }>
  onRepoRemoved: (id: string) => void
  onRefresh:     () => void
}

export default function Sidebar({ repos, selectedId, onSelect, onRepoAdded, onRepoRemoved, onRefresh }: Props): JSX.Element {
  const navigate  = useNavigate()
  const location  = useLocation()
  const [query,   setQuery]   = useState('')
  const [adding,  setAdding]  = useState(false)
  const [addErr,  setAddErr]  = useState('')

  const filtered = repos.filter((r) =>
    r.name.toLowerCase().includes(query.toLowerCase()) ||
    r.path.toLowerCase().includes(query.toLowerCase())
  )

  const handleAddFolder = async (): Promise<void> => {
    setAdding(true)
    setAddErr('')
    const picked = await window.api.repo.pickFolder()
    if (picked.canceled || !picked.path) { setAdding(false); return }
    const res = await onRepoAdded(picked.path)
    if (!res.success) setAddErr(res.error ?? 'Failed')
    setAdding(false)
  }

  return (
    <aside className="w-56 flex flex-col bg-git-sidebar border-r border-git-border shrink-0 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-3 pt-3 pb-2">
        <div className="flex items-center gap-1.5">
          <GitBranch size={14} className="text-git-amber" />
          <span className="text-xs font-semibold text-git-white">Repositories</span>
          <span className="text-[10px] text-git-muted bg-git-border/60 px-1.5 py-0.5 rounded-full">{repos.length}</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={onRefresh}
            className="no-drag p-1 rounded hover:bg-git-surface text-git-muted hover:text-git-white transition-colors"
            title="Refresh"
          >
            <RefreshCw size={12} />
          </button>
          <button
            onClick={handleAddFolder}
            disabled={adding}
            className="no-drag p-1 rounded hover:bg-git-surface text-git-muted hover:text-git-amber transition-colors disabled:opacity-50"
            title="Add repository"
          >
            <Plus size={13} />
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="px-3 pb-2">
        <div className="relative">
          <Search size={11} className="absolute left-2 top-1/2 -translate-y-1/2 text-git-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter repos…"
            className="w-full bg-git-surface border border-git-border rounded-md pl-6 pr-2 py-1 text-xs text-git-white placeholder-git-muted focus:outline-none focus:border-git-amber/50"
          />
          {query && (
            <button onClick={() => setQuery('')} className="no-drag absolute right-1.5 top-1/2 -translate-y-1/2 text-git-muted hover:text-git-white">
              <X size={10} />
            </button>
          )}
        </div>
      </div>

      {/* Error */}
      {addErr && (
        <p className="mx-3 mb-2 text-[10px] text-red-400 bg-red-500/10 border border-red-500/20 rounded px-2 py-1">{addErr}</p>
      )}

      {/* Repo list */}
      <div className="flex-1 overflow-y-auto">
        {filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center h-32 gap-2 text-xs text-git-muted">
            <FolderSearch size={20} className="text-git-border" />
            <span>{query ? 'No matches' : 'No repositories'}</span>
          </div>
        )}
        {filtered.map((repo) => (
          <RepoSidebarItem
            key={repo.id}
            repo={repo}
            selected={repo.id === selectedId}
            onSelect={() => { onSelect(repo.id); navigate('/') }}
            onRemove={() => onRepoRemoved(repo.id)}
          />
        ))}
      </div>

      {/* Bottom nav */}
      <div className="border-t border-git-border px-2 py-2 flex items-center gap-1">
        <button
          onClick={() => navigate('/settings')}
          className={clsx(
            'no-drag flex items-center gap-1.5 w-full px-2 py-1.5 rounded-md text-xs transition-colors',
            location.pathname === '/settings'
              ? 'bg-git-surface text-git-white border border-git-border'
              : 'text-git-muted hover:text-git-white hover:bg-git-surface'
          )}
        >
          <Settings size={12} /> Settings
        </button>
      </div>
    </aside>
  )
}
