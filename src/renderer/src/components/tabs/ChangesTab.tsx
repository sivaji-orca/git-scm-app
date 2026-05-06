import { useState, useEffect, useCallback } from 'react'
import {
  CheckSquare, Square, GitCommit, Upload, Download,
  RefreshCw, AlertCircle, Plus, ChevronRight, X
} from 'lucide-react'
import clsx from 'clsx'
import type { GitFileStatus, RepoStatus } from '../../env.d'

const STATUS_COLORS: Record<string, string> = {
  M: 'text-yellow-400',
  A: 'text-emerald-400',
  D: 'text-red-400',
  '?': 'text-git-muted',
  R: 'text-blue-400',
  S: 'text-git-amber'
}

function DiffViewer({ diff, onClose }: { diff: string; onClose: () => void }): JSX.Element {
  const lines = diff.split('\n')
  return (
    <div className="absolute inset-0 bg-git-bg z-10 flex flex-col border-l border-git-border">
      <div className="flex items-center justify-between px-4 py-2 border-b border-git-border shrink-0">
        <span className="text-xs font-medium text-git-white">Diff</span>
        <button onClick={onClose} className="no-drag text-git-muted hover:text-git-white transition-colors">
          <X size={14} />
        </button>
      </div>
      <div className="flex-1 overflow-auto font-mono text-[11px] leading-5">
        {lines.map((line, i) => (
          <div
            key={i}
            className={clsx(
              'px-4 whitespace-pre',
              line.startsWith('+') && !line.startsWith('+++') ? 'bg-emerald-500/10 text-emerald-300' :
              line.startsWith('-') && !line.startsWith('---') ? 'bg-red-500/10 text-red-300' :
              line.startsWith('@@') ? 'bg-blue-500/10 text-blue-300' :
              line.startsWith('diff') || line.startsWith('index') || line.startsWith('+++') || line.startsWith('---')
                ? 'text-git-muted' : 'text-git-text'
            )}
          >
            {line || ' '}
          </div>
        ))}
      </div>
    </div>
  )
}

interface Props { repoPath: string; onRefresh: () => void }

export default function ChangesTab({ repoPath, onRefresh }: Props): JSX.Element {
  const [status,    setStatus]    = useState<RepoStatus | null>(null)
  const [selected,  setSelected]  = useState<Set<string>>(new Set())
  const [commitMsg, setCommitMsg] = useState('')
  const [loading,   setLoading]   = useState(false)
  const [feedback,  setFeedback]  = useState('')
  const [diff,      setDiff]      = useState<string | null>(null)
  const [diffFile,  setDiffFile]  = useState<string | null>(null)

  const refresh = useCallback(async () => {
    const s = await window.api.git.status(repoPath)
    setStatus(s)
  }, [repoPath])

  useEffect(() => { refresh() }, [refresh])

  const show = (msg: string, ms = 3000) => {
    setFeedback(msg)
    setTimeout(() => setFeedback(''), ms)
  }

  const toggle = (path: string) => {
    setSelected((prev) => {
      const s = new Set(prev)
      s.has(path) ? s.delete(path) : s.add(path)
      return s
    })
  }

  const selectAll = () => setSelected(new Set(status?.files.map((f) => f.path) ?? []))
  const clearAll  = () => setSelected(new Set())

  const handleStageSelected = async () => {
    if (!selected.size) return
    await window.api.git.add(repoPath, [...selected])
    refresh()
  }

  const handleCommit = async () => {
    if (!commitMsg.trim() || !status) return
    setLoading(true)
    const files = selected.size ? [...selected] : status.files.map((f) => f.path)
    await window.api.git.add(repoPath, files)
    const res = await window.api.git.commit(repoPath, commitMsg.trim())
    setLoading(false)
    if (res.success) {
      setCommitMsg(''); setSelected(new Set())
      show(`Committed ${res.commit ?? ''}`)
      refresh(); onRefresh()
    } else {
      show(`Error: ${res.error}`)
    }
  }

  const handlePush = async () => {
    setLoading(true)
    const res = await window.api.git.push(repoPath)
    setLoading(false)
    show(res.success ? 'Pushed successfully' : `Push failed: ${res.error}`)
    refresh()
  }

  const handlePull = async () => {
    setLoading(true)
    const res = await window.api.git.pull(repoPath)
    setLoading(false)
    show(res.success ? 'Pulled successfully' : `Pull failed: ${res.error}`)
    refresh(); onRefresh()
  }

  const showDiff = async (filePath: string) => {
    setDiffFile(filePath)
    const res = await window.api.git.diff(repoPath, filePath)
    setDiff(res.diff || '(no diff)')
  }

  if (!status?.isRepo) return (
    <div className="flex flex-col items-center justify-center h-full gap-3 text-xs">
      <AlertCircle size={20} className="text-git-muted/40" />
      <p className="text-git-muted">Not a Git repository</p>
      <button
        onClick={async () => { await window.api.git.init(repoPath); refresh() }}
        className="no-drag flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20 transition-colors"
      >
        <Plus size={12} /> Initialize repository
      </button>
    </div>
  )

  return (
    <div className="relative h-full flex flex-col overflow-hidden">
      {diff !== null && <DiffViewer diff={diff} onClose={() => { setDiff(null); setDiffFile(null) }} />}

      {/* Branch + push/pull bar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-git-border bg-git-bar shrink-0">
        <div className="flex items-center gap-2 text-xs">
          <span className="text-git-amber font-medium">{status.branch ?? 'HEAD'}</span>
          {(status.ahead ?? 0) > 0 && <span className="text-blue-400">↑{status.ahead}</span>}
          {(status.behind ?? 0) > 0 && <span className="text-purple-400">↓{status.behind}</span>}
        </div>
        <div className="flex items-center gap-1">
          <button onClick={handlePull} disabled={loading} title="Pull"
            className="no-drag p-1.5 rounded text-git-muted hover:text-git-white hover:bg-git-surface transition-colors disabled:opacity-40">
            <Download size={13} />
          </button>
          <button onClick={handlePush} disabled={loading} title="Push"
            className="no-drag p-1.5 rounded text-git-muted hover:text-git-white hover:bg-git-surface transition-colors disabled:opacity-40">
            <Upload size={13} />
          </button>
          <button onClick={refresh} title="Refresh"
            className="no-drag p-1.5 rounded text-git-muted hover:text-git-white hover:bg-git-surface transition-colors">
            <RefreshCw size={12} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Changes header */}
        <div className="flex items-center justify-between px-4 pt-3 pb-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-widest text-git-muted">
            Changes ({status.files.length})
          </span>
          <div className="flex items-center gap-2">
            {selected.size > 0 && (
              <>
                <button onClick={clearAll} className="no-drag text-[10px] text-git-muted hover:text-git-white transition-colors">
                  Clear
                </button>
                <button onClick={handleStageSelected} className="no-drag text-[10px] text-git-amber hover:opacity-80 transition-colors">
                  Stage ({selected.size})
                </button>
              </>
            )}
            {status.files.length > 0 && (
              <button onClick={selectAll} className="no-drag flex items-center gap-1 text-[10px] text-git-muted hover:text-git-white transition-colors">
                <CheckSquare size={10} /> All
              </button>
            )}
          </div>
        </div>

        {status.files.length === 0 ? (
          <p className="px-4 py-3 text-xs text-git-muted/60">Working tree clean</p>
        ) : (
          <div className="space-y-0.5 px-2">
            {status.files.map((f: GitFileStatus) => (
              <div
                key={f.path}
                className="flex items-center gap-2 px-2 py-1 rounded hover:bg-git-surface/60 cursor-pointer group"
                onClick={() => toggle(f.path)}
              >
                <span className="shrink-0" onClick={(e) => e.stopPropagation()}>
                  {selected.has(f.path)
                    ? <CheckSquare size={12} className="text-git-amber" onClick={() => toggle(f.path)} />
                    : <Square size={12} className="text-git-muted/40" onClick={() => toggle(f.path)} />
                  }
                </span>
                <span className={clsx('w-3 text-[10px] font-bold shrink-0', STATUS_COLORS[f.status] ?? 'text-git-text')}>
                  {f.status}
                </span>
                <span className="flex-1 text-xs text-git-white truncate">{f.path}</span>
                <button
                  onClick={(e) => { e.stopPropagation(); showDiff(f.path) }}
                  className="no-drag opacity-0 group-hover:opacity-100 transition-opacity text-git-muted hover:text-git-white p-0.5"
                  title="View diff"
                >
                  <ChevronRight size={12} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Commit section */}
        {status.files.length > 0 && (
          <div className="px-4 pt-3 pb-4 border-t border-git-border/50 mt-3">
            <textarea
              value={commitMsg}
              onChange={(e) => setCommitMsg(e.target.value)}
              onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') handleCommit() }}
              placeholder="Commit message… (⌘↵ to commit)"
              rows={3}
              className="w-full bg-git-bg border border-git-border rounded-lg px-3 py-2 text-xs text-git-white placeholder-git-muted focus:outline-none focus:border-git-amber/50 resize-none mb-2"
            />
            <button
              onClick={handleCommit}
              disabled={loading || !commitMsg.trim()}
              className="no-drag w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold bg-git-amber text-black hover:opacity-90 disabled:opacity-40 transition-opacity"
            >
              <GitCommit size={12} />
              {loading ? 'Committing…' : `Commit ${selected.size > 0 ? `(${selected.size} files)` : 'all'}`}
            </button>
          </div>
        )}
      </div>

      {feedback && (
        <div className="px-4 py-2 border-t border-git-border bg-git-surface text-xs text-git-amber shrink-0">
          {feedback}
        </div>
      )}
    </div>
  )
}
