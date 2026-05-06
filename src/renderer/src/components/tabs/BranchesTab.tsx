import { useState, useEffect, useCallback } from 'react'
import { GitBranch, Plus, Trash2, Check, RefreshCw, ChevronRight, Loader2 } from 'lucide-react'
import clsx from 'clsx'

interface Props { repoPath: string; onRefresh: () => void }

export default function BranchesTab({ repoPath, onRefresh }: Props): JSX.Element {
  const [branches,  setBranches]  = useState<string[]>([])
  const [remote,    setRemote]    = useState<string[]>([])
  const [current,   setCurrent]   = useState<string | null>(null)
  const [loading,   setLoading]   = useState(false)
  const [newBranch, setNewBranch] = useState('')
  const [checkout,  setCheckout]  = useState(true)
  const [feedback,  setFeedback]  = useState('')
  const [confirm,   setConfirm]   = useState<string | null>(null)

  const show = (msg: string) => { setFeedback(msg); setTimeout(() => setFeedback(''), 3000) }

  const refresh = useCallback(async () => {
    const res = await window.api.git.branches(repoPath)
    if (res.success) { setBranches(res.branches); setRemote(res.remote); setCurrent(res.current) }
  }, [repoPath])

  useEffect(() => { refresh() }, [refresh])

  const handleCheckout = async (branch: string) => {
    setLoading(true)
    const res = await window.api.git.checkout(repoPath, branch)
    setLoading(false)
    if (res.success) { refresh(); onRefresh(); show(`Switched to ${branch}`) }
    else show(`Error: ${res.error}`)
  }

  const handleCreate = async () => {
    if (!newBranch.trim()) return
    setLoading(true)
    const res = await window.api.git.createBranch(repoPath, newBranch.trim(), checkout)
    setLoading(false)
    if (res.success) { setNewBranch(''); refresh(); onRefresh(); show(`Created ${newBranch.trim()}`) }
    else show(`Error: ${res.error}`)
  }

  const handleDelete = async (branch: string) => {
    setLoading(true)
    const res = await window.api.git.deleteBranch(repoPath, branch)
    setLoading(false)
    setConfirm(null)
    if (res.success) { refresh(); show(`Deleted ${branch}`) }
    else show(`Error: ${res.error}`)
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Create branch */}
      <div className="px-4 py-3 border-b border-git-border bg-git-bar shrink-0">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-git-muted mb-2">New Branch</p>
        <div className="flex items-center gap-2">
          <input
            value={newBranch}
            onChange={(e) => setNewBranch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
            placeholder="branch-name"
            className="flex-1 bg-git-bg border border-git-border rounded-md px-2.5 py-1.5 text-xs text-git-white placeholder-git-muted focus:outline-none focus:border-git-amber/50"
          />
          <label className="flex items-center gap-1 text-xs text-git-muted cursor-pointer shrink-0">
            <input type="checkbox" checked={checkout} onChange={(e) => setCheckout(e.target.checked)} className="accent-amber-400" />
            checkout
          </label>
          <button
            onClick={handleCreate}
            disabled={!newBranch.trim() || loading}
            className="no-drag flex items-center gap-1 px-3 py-1.5 rounded-md bg-git-amber text-black text-xs font-semibold hover:opacity-90 disabled:opacity-40 transition-opacity shrink-0"
          >
            <Plus size={11} /> Create
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Local branches */}
        <div className="px-4 pt-3 pb-1">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-git-muted">
              Local ({branches.length})
            </span>
            <button onClick={refresh} className="no-drag text-git-muted hover:text-git-white transition-colors">
              <RefreshCw size={11} />
            </button>
          </div>
          {branches.map((b) => (
            <div key={b} className="flex items-center gap-2 py-1.5 px-2 rounded hover:bg-git-surface/60 group">
              <GitBranch size={12} className={b === current ? 'text-git-amber' : 'text-git-muted'} />
              <span className={clsx('flex-1 text-xs truncate', b === current ? 'text-git-amber font-medium' : 'text-git-white')}>
                {b}
              </span>
              {b === current && <Check size={11} className="text-git-amber shrink-0" />}
              {b !== current && (
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => handleCheckout(b)}
                    disabled={loading}
                    className="no-drag text-[10px] text-git-muted hover:text-git-amber px-2 py-0.5 rounded border border-git-border hover:border-git-amber/40 transition-colors"
                  >
                    Checkout
                  </button>
                  {confirm === b ? (
                    <>
                      <button
                        onClick={() => handleDelete(b)}
                        className="no-drag text-[10px] text-red-400 px-2 py-0.5 rounded border border-red-500/30 hover:bg-red-500/10"
                      >
                        Confirm
                      </button>
                      <button onClick={() => setConfirm(null)} className="no-drag text-git-muted text-[10px] px-1">✕</button>
                    </>
                  ) : (
                    <button
                      onClick={() => setConfirm(b)}
                      className="no-drag p-1 text-git-muted hover:text-red-400 transition-colors"
                    >
                      <Trash2 size={11} />
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Remote branches */}
        {remote.length > 0 && (
          <div className="px-4 pt-3 pb-4 border-t border-git-border/50">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-git-muted mb-2">Remote ({remote.length})</p>
            {remote.map((b) => (
              <div key={b} className="flex items-center gap-2 py-1.5 px-2 rounded hover:bg-git-surface/40 group">
                <ChevronRight size={11} className="text-git-muted" />
                <span className="flex-1 text-xs text-git-text truncate">{b}</span>
                <button
                  onClick={() => handleCheckout(b.replace('remotes/', ''))}
                  disabled={loading}
                  className="no-drag opacity-0 group-hover:opacity-100 transition-opacity text-[10px] text-git-muted hover:text-git-amber px-2 py-0.5 rounded border border-git-border hover:border-git-amber/40"
                >
                  Track
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {feedback && (
        <div className="px-4 py-2 border-t border-git-border text-xs text-git-amber bg-git-surface shrink-0">{feedback}</div>
      )}
    </div>
  )
}
