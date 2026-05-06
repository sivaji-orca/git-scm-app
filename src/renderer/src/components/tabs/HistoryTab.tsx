import { useState, useEffect, useCallback } from 'react'
import { RefreshCw, ChevronRight, ChevronDown, Loader2, X } from 'lucide-react'
import clsx from 'clsx'
import type { GitCommit, CommitFileEntry } from '../../env.d'

const STATUS_COLORS: Record<string, string> = {
  M: 'text-yellow-400', A: 'text-emerald-400', D: 'text-red-400', R: 'text-blue-400'
}

function DiffPane({ diff, onClose }: { diff: string; onClose: () => void }): JSX.Element {
  const lines = diff.split('\n')
  return (
    <div className="flex flex-col border-l border-git-border overflow-hidden" style={{ width: '55%' }}>
      <div className="flex items-center justify-between px-3 py-2 border-b border-git-border shrink-0 bg-git-bar">
        <span className="text-xs text-git-muted">Diff</span>
        <button onClick={onClose} className="no-drag text-git-muted hover:text-git-white"><X size={13} /></button>
      </div>
      <div className="flex-1 overflow-auto font-mono text-[10px] leading-4">
        {lines.map((line, i) => (
          <div key={i} className={clsx('px-3 whitespace-pre',
            line.startsWith('+') && !line.startsWith('+++') ? 'bg-emerald-500/10 text-emerald-300' :
            line.startsWith('-') && !line.startsWith('---') ? 'bg-red-500/10 text-red-300' :
            line.startsWith('@@') ? 'bg-blue-500/10 text-blue-300' : 'text-git-text'
          )}>
            {line || ' '}
          </div>
        ))}
      </div>
    </div>
  )
}

interface Props { repoPath: string }

export default function HistoryTab({ repoPath }: Props): JSX.Element {
  const [log,       setLog]       = useState<GitCommit[]>([])
  const [loading,   setLoading]   = useState(true)
  const [maxCount,  setMaxCount]  = useState(100)
  const [selected,  setSelected]  = useState<GitCommit | null>(null)
  const [files,     setFiles]     = useState<CommitFileEntry[]>([])
  const [diff,      setDiff]      = useState<string | null>(null)
  const [expanded,  setExpanded]  = useState<string | null>(null)
  const [loadingF,  setLoadingF]  = useState(false)

  const load = useCallback(async (count: number) => {
    setLoading(true)
    const res = await window.api.git.log(repoPath, count)
    setLog(res.log ?? [])
    setLoading(false)
  }, [repoPath])

  useEffect(() => { load(maxCount) }, [load, maxCount])

  const selectCommit = async (c: GitCommit) => {
    setSelected(c); setDiff(null)
    setLoadingF(true)
    const res = await window.api.git.commitFiles(repoPath, c.fullHash)
    setFiles(res.files ?? [])
    setLoadingF(false)
    setExpanded(c.hash)
  }

  const showFileDiff = async (filePath: string) => {
    if (!selected) return
    const res = await window.api.git.diff(repoPath, filePath, selected.fullHash)
    setDiff(res.diff || '(empty)')
  }

  return (
    <div className="h-full flex overflow-hidden">
      {/* Commit log */}
      <div className={clsx('flex flex-col overflow-hidden', diff ? 'w-[30%]' : selected ? 'w-[45%]' : 'w-full')}>
        <div className="flex items-center justify-between px-4 py-2 border-b border-git-border bg-git-bar shrink-0">
          <span className="text-xs font-medium text-git-white">Commit History</span>
          <button onClick={() => load(maxCount)} className="no-drag text-git-muted hover:text-git-white transition-colors">
            <RefreshCw size={12} />
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center flex-1">
            <Loader2 size={16} className="animate-spin text-git-muted" />
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto divide-y divide-git-border/40">
            {log.map((c) => (
              <div
                key={c.hash}
                onClick={() => selectCommit(c)}
                className={clsx(
                  'px-4 py-2.5 cursor-pointer transition-colors',
                  selected?.hash === c.hash
                    ? 'bg-git-surface border-l-2 border-git-amber'
                    : 'hover:bg-git-surface/60 border-l-2 border-transparent'
                )}
              >
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="font-mono text-[10px] text-git-amber shrink-0">{c.hash}</span>
                  {c.refs && (
                    <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded-full truncate max-w-[120px]">
                      {c.refs.split(',')[0]?.trim()}
                    </span>
                  )}
                </div>
                <p className="text-xs text-git-white truncate">{c.message}</p>
                <p className="text-[10px] text-git-muted mt-0.5">{c.author} · {new Date(c.date).toLocaleDateString()}</p>
              </div>
            ))}
            {log.length >= maxCount && (
              <button
                onClick={() => setMaxCount((n) => n + 100)}
                className="no-drag w-full py-3 text-xs text-git-muted hover:text-git-amber transition-colors text-center"
              >
                Load more…
              </button>
            )}
          </div>
        )}
      </div>

      {/* Files changed in commit */}
      {selected && !diff && (
        <div className="border-l border-git-border flex flex-col overflow-hidden" style={{ width: '55%' }}>
          <div className="px-4 py-2 border-b border-git-border bg-git-bar shrink-0">
            <p className="text-xs font-medium text-git-white truncate">{selected.message}</p>
            <p className="text-[10px] text-git-muted">{selected.author} · {new Date(selected.date).toLocaleString()}</p>
          </div>
          <div className="flex-1 overflow-y-auto">
            {loadingF ? (
              <div className="flex items-center justify-center h-16">
                <Loader2 size={14} className="animate-spin text-git-muted" />
              </div>
            ) : files.length === 0 ? (
              <p className="px-4 py-3 text-xs text-git-muted/60">No files</p>
            ) : (
              files.map((f) => (
                <div
                  key={f.path}
                  onClick={() => showFileDiff(f.path)}
                  className="flex items-center gap-2 px-4 py-2 hover:bg-git-surface/60 cursor-pointer group border-b border-git-border/30"
                >
                  <span className={clsx('text-[10px] font-bold w-3 shrink-0', STATUS_COLORS[f.status] ?? 'text-git-text')}>
                    {f.status}
                  </span>
                  <span className="text-xs text-git-white truncate flex-1">{f.path}</span>
                  <ChevronRight size={11} className="text-git-border group-hover:text-git-muted" />
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Diff pane */}
      {diff !== null && <DiffPane diff={diff} onClose={() => setDiff(null)} />}
    </div>
  )
}
