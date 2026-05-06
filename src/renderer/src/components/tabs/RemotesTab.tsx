import { useState, useEffect, useCallback } from 'react'
import { Upload, Download, RefreshCw, Plus, Trash2, Link, Loader2 } from 'lucide-react'
import type { RemoteEntry } from '../../env.d'

interface Props { repoPath: string; currentBranch: string | null }

export default function RemotesTab({ repoPath, currentBranch }: Props): JSX.Element {
  const [remotes,   setRemotes]  = useState<RemoteEntry[]>([])
  const [loading,   setLoading]  = useState(false)
  const [feedback,  setFeedback] = useState('')
  const [showAdd,   setShowAdd]  = useState(false)
  const [newName,   setNewName]  = useState('')
  const [newUrl,    setNewUrl]   = useState('')
  const [confirm,   setConfirm]  = useState<string | null>(null)

  const show = (text: string) => { setFeedback(text); setTimeout(() => setFeedback(''), 3500) }

  const refresh = useCallback(async () => {
    const res = await window.api.git.remotes(repoPath)
    setRemotes(res.remotes ?? [])
  }, [repoPath])

  useEffect(() => { refresh() }, [refresh])

  const handlePush = async (remote: string) => {
    setLoading(true)
    const res = await window.api.git.push(repoPath, remote, currentBranch ?? undefined)
    setLoading(false)
    show(res.success ? `Pushed to ${remote}` : `Push failed: ${res.error}`)
  }

  const handlePull = async (remote: string) => {
    setLoading(true)
    const res = await window.api.git.pull(repoPath, remote, currentBranch ?? undefined)
    setLoading(false)
    show(res.success ? `Pulled from ${remote}` : `Pull failed: ${res.error}`)
  }

  const handleFetch = async (remote: string) => {
    setLoading(true)
    const res = await window.api.git.fetch(repoPath, remote)
    setLoading(false)
    show(res.success ? `Fetched ${remote}` : `Fetch failed: ${res.error}`)
    refresh()
  }

  const handleAddRemote = async () => {
    if (!newName.trim() || !newUrl.trim()) return
    setLoading(true)
    const res = await window.api.git.addRemote(repoPath, newName.trim(), newUrl.trim())
    setLoading(false)
    if (res.success) { setNewName(''); setNewUrl(''); setShowAdd(false); refresh(); show(`Added remote ${newName.trim()}`) }
    else show(`Error: ${res.error}`)
  }

  const handleRemoveRemote = async (name: string) => {
    setLoading(true)
    const res = await window.api.git.removeRemote(repoPath, name)
    setLoading(false)
    setConfirm(null)
    if (res.success) { refresh(); show(`Removed ${name}`) }
    else show(`Error: ${res.error}`)
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header bar */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-git-border bg-git-bar shrink-0">
        <span className="text-xs font-medium text-git-white">Remotes ({remotes.length})</span>
        <div className="flex items-center gap-1">
          <button onClick={refresh} className="no-drag p-1.5 rounded text-git-muted hover:text-git-white transition-colors">
            <RefreshCw size={12} />
          </button>
          <button
            onClick={() => setShowAdd((v) => !v)}
            className="no-drag flex items-center gap-1 px-2.5 py-1 rounded text-[11px] bg-git-amber text-black font-semibold hover:opacity-90 transition-opacity"
          >
            <Plus size={11} /> Add Remote
          </button>
        </div>
      </div>

      {/* Add remote form */}
      {showAdd && (
        <div className="px-4 py-3 border-b border-git-border bg-git-surface/60 space-y-2">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Remote name (e.g. origin)"
            className="w-full bg-git-bg border border-git-border rounded-md px-2.5 py-1.5 text-xs text-git-white placeholder-git-muted focus:outline-none focus:border-git-amber/50"
          />
          <input
            value={newUrl}
            onChange={(e) => setNewUrl(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddRemote()}
            placeholder="https://github.com/user/repo.git"
            className="w-full bg-git-bg border border-git-border rounded-md px-2.5 py-1.5 text-xs text-git-white placeholder-git-muted focus:outline-none focus:border-git-amber/50"
          />
          <div className="flex gap-2">
            <button
              onClick={handleAddRemote}
              disabled={!newName.trim() || !newUrl.trim() || loading}
              className="no-drag flex items-center gap-1 px-3 py-1.5 rounded-md bg-git-amber text-black text-xs font-semibold hover:opacity-90 disabled:opacity-40"
            >
              <Plus size={11} /> Add
            </button>
            <button onClick={() => setShowAdd(false)} className="no-drag text-xs text-git-muted hover:text-git-white transition-colors px-2">
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto">
        {remotes.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 gap-2">
            <Link size={20} className="text-git-border" />
            <p className="text-xs text-git-muted/60">No remotes configured</p>
          </div>
        ) : (
          remotes.map((r) => (
            <div key={r.name} className="px-4 py-3.5 border-b border-git-border/40 hover:bg-git-surface/30 group">
              <div className="flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-xs font-semibold text-git-amber">{r.name}</span>
                  </div>
                  <p className="text-[11px] text-git-muted truncate font-mono">{r.fetchUrl}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => handleFetch(r.name)}
                    disabled={loading}
                    title="Fetch"
                    className="no-drag p-1.5 rounded text-git-muted hover:text-git-amber hover:bg-git-amber/10 transition-colors disabled:opacity-40"
                  >
                    <RefreshCw size={12} />
                  </button>
                  <button
                    onClick={() => handlePull(r.name)}
                    disabled={loading}
                    title="Pull"
                    className="no-drag p-1.5 rounded text-git-muted hover:text-blue-400 hover:bg-blue-500/10 transition-colors disabled:opacity-40"
                  >
                    <Download size={12} />
                  </button>
                  <button
                    onClick={() => handlePush(r.name)}
                    disabled={loading}
                    title="Push"
                    className="no-drag p-1.5 rounded text-git-muted hover:text-emerald-400 hover:bg-emerald-500/10 transition-colors disabled:opacity-40"
                  >
                    <Upload size={12} />
                  </button>
                  {confirm === r.name ? (
                    <>
                      <button onClick={() => handleRemoveRemote(r.name)} className="no-drag text-[10px] text-red-400 px-1.5 py-0.5 rounded border border-red-500/30">
                        Remove?
                      </button>
                      <button onClick={() => setConfirm(null)} className="no-drag text-git-muted text-[10px]">✕</button>
                    </>
                  ) : (
                    <button
                      onClick={() => setConfirm(r.name)}
                      className="no-drag p-1.5 rounded text-git-muted hover:text-red-400 transition-colors"
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {feedback && (
        <div className="px-4 py-2 border-t border-git-border text-xs text-git-amber bg-git-surface shrink-0">{feedback}</div>
      )}
    </div>
  )
}
