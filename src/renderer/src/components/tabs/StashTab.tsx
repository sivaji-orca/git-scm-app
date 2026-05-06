import { useState, useEffect, useCallback } from 'react'
import { Archive, Plus, Trash2, Download, GitMerge, RefreshCw, Loader2 } from 'lucide-react'
import type { StashEntry } from '../../env.d'

interface Props { repoPath: string; onRefresh: () => void }

export default function StashTab({ repoPath, onRefresh }: Props): JSX.Element {
  const [stashes,  setStashes]  = useState<StashEntry[]>([])
  const [loading,  setLoading]  = useState(false)
  const [msg,      setMsg]      = useState('')
  const [feedback, setFeedback] = useState('')
  const [confirm,  setConfirm]  = useState<number | null>(null)

  const show = (text: string) => { setFeedback(text); setTimeout(() => setFeedback(''), 3000) }

  const refresh = useCallback(async () => {
    const res = await window.api.git.stashList(repoPath)
    setStashes(res.stashes ?? [])
  }, [repoPath])

  useEffect(() => { refresh() }, [refresh])

  const handleStash = async () => {
    setLoading(true)
    const res = await window.api.git.stash(repoPath, msg.trim() || undefined)
    setLoading(false)
    if (res.success) { setMsg(''); refresh(); onRefresh(); show('Stashed changes') }
    else show(`Error: ${res.error}`)
  }

  const handlePop = async (i: number) => {
    setLoading(true)
    const res = await window.api.git.stashPop(repoPath, i)
    setLoading(false)
    if (res.success) { refresh(); onRefresh(); show('Applied and removed stash') }
    else show(`Error: ${res.error}`)
  }

  const handleApply = async (i: number) => {
    setLoading(true)
    const res = await window.api.git.stashApply(repoPath, i)
    setLoading(false)
    if (res.success) { refresh(); onRefresh(); show('Applied stash') }
    else show(`Error: ${res.error}`)
  }

  const handleDrop = async (i: number) => {
    setLoading(true)
    const res = await window.api.git.stashDrop(repoPath, i)
    setLoading(false)
    setConfirm(null)
    if (res.success) { refresh(); show('Dropped stash') }
    else show(`Error: ${res.error}`)
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Push stash */}
      <div className="px-4 py-3 border-b border-git-border bg-git-bar shrink-0">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-git-muted mb-2">Stash Changes</p>
        <div className="flex items-center gap-2">
          <input
            value={msg}
            onChange={(e) => setMsg(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleStash()}
            placeholder="Optional stash message…"
            className="flex-1 bg-git-bg border border-git-border rounded-md px-2.5 py-1.5 text-xs text-git-white placeholder-git-muted focus:outline-none focus:border-git-amber/50"
          />
          <button
            onClick={handleStash}
            disabled={loading}
            className="no-drag flex items-center gap-1 px-3 py-1.5 rounded-md bg-git-amber text-black text-xs font-semibold hover:opacity-90 disabled:opacity-40 shrink-0"
          >
            <Plus size={11} /> Stash
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="flex items-center justify-between px-4 pt-3 pb-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-widest text-git-muted">
            Stash List ({stashes.length})
          </span>
          <button onClick={refresh} className="no-drag text-git-muted hover:text-git-white transition-colors">
            <RefreshCw size={11} />
          </button>
        </div>

        {stashes.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 gap-2">
            <Archive size={20} className="text-git-border" />
            <p className="text-xs text-git-muted/60">No stashes</p>
          </div>
        ) : (
          stashes.map((s) => (
            <div key={s.index} className="px-4 py-3 border-b border-git-border/40 hover:bg-git-surface/40 group">
              <div className="flex items-start gap-2">
                <Archive size={12} className="text-git-amber mt-0.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-git-white truncate">{s.message || `stash@{${s.index}}`}</p>
                  <p className="text-[10px] text-git-muted mt-0.5">{new Date(s.date).toLocaleString()}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => handlePop(s.index)}
                    disabled={loading}
                    title="Pop (apply + remove)"
                    className="no-drag p-1 rounded text-git-muted hover:text-git-amber hover:bg-git-amber/10 transition-colors disabled:opacity-40"
                  >
                    <Download size={12} />
                  </button>
                  <button
                    onClick={() => handleApply(s.index)}
                    disabled={loading}
                    title="Apply (keep stash)"
                    className="no-drag p-1 rounded text-git-muted hover:text-blue-400 hover:bg-blue-500/10 transition-colors disabled:opacity-40"
                  >
                    <GitMerge size={12} />
                  </button>
                  {confirm === s.index ? (
                    <>
                      <button onClick={() => handleDrop(s.index)} className="no-drag text-[10px] text-red-400 px-1.5 py-0.5 rounded border border-red-500/30 hover:bg-red-500/10">
                        Drop?
                      </button>
                      <button onClick={() => setConfirm(null)} className="no-drag text-git-muted text-[10px]">✕</button>
                    </>
                  ) : (
                    <button
                      onClick={() => setConfirm(s.index)}
                      className="no-drag p-1 rounded text-git-muted hover:text-red-400 transition-colors"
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
