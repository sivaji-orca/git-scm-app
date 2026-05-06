import { useState, useEffect, useCallback } from 'react'
import { FolderSearch, Plus, Trash2, RefreshCw, Loader2 } from 'lucide-react'

interface Props { onRefresh: () => void }

export default function Settings({ onRefresh }: Props): JSX.Element {
  const [scanPaths,  setScanPaths]  = useState<string[]>([])
  const [scanning,   setScanning]   = useState(false)
  const [scanResult, setScanResult] = useState<string[]>([])
  const [feedback,   setFeedback]   = useState('')

  const show = (text: string) => { setFeedback(text); setTimeout(() => setFeedback(''), 3000) }

  const load = useCallback(async () => {
    const paths = await window.api.repo.getScanPaths()
    setScanPaths(paths)
  }, [])

  useEffect(() => { load() }, [load])

  const handleAddScanPath = async (): Promise<void> => {
    const picked = await window.api.repo.pickFolder()
    if (picked.canceled || !picked.path) return
    await window.api.repo.addScanPath(picked.path)
    load()
  }

  const handleRemoveScanPath = async (p: string): Promise<void> => {
    await window.api.repo.removeScanPath(p)
    load()
  }

  const handleScan = async (scanPath: string): Promise<void> => {
    setScanning(true)
    setScanResult([])
    const res = await window.api.repo.scan(scanPath)
    if (res.success) {
      setScanResult(res.repos)
      // Auto-add all found repos
      let added = 0
      for (const p of res.repos) {
        const r = await window.api.repo.add(p)
        if (r.success) added++
      }
      onRefresh()
      show(`Found ${res.repos.length} repos, added ${added} new`)
    }
    setScanning(false)
  }

  return (
    <div className="h-full overflow-y-auto px-8 py-6 animate-fade-in">
      <h1 className="text-lg font-semibold text-git-white mb-1">Settings</h1>
      <p className="text-sm text-git-text mb-6">Manage scan paths for auto-discovering Git repositories on your machine.</p>

      {/* Scan paths */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-git-muted">Scan Paths</h2>
          <button
            onClick={handleAddScanPath}
            className="no-drag flex items-center gap-1 text-[11px] px-3 py-1.5 rounded-lg bg-git-amber text-black font-semibold hover:opacity-90 transition-opacity"
          >
            <Plus size={11} /> Add Path
          </button>
        </div>

        {scanPaths.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-28 gap-2 border border-dashed border-git-border rounded-xl text-center">
            <FolderSearch size={20} className="text-git-border" />
            <p className="text-xs text-git-muted/60">No scan paths configured</p>
            <p className="text-[10px] text-git-muted/40">Add a root directory to scan for Git repos</p>
          </div>
        ) : (
          <div className="space-y-2">
            {scanPaths.map((p) => (
              <div key={p} className="flex items-center gap-3 bg-git-surface border border-git-border rounded-lg px-4 py-2.5">
                <FolderSearch size={13} className="text-git-amber shrink-0" />
                <span className="flex-1 text-xs text-git-white font-mono truncate">{p}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleScan(p)}
                    disabled={scanning}
                    title="Scan this directory"
                    className="no-drag flex items-center gap-1 text-[10px] px-2.5 py-1 rounded-md border border-git-border text-git-muted hover:text-git-amber hover:border-git-amber/40 transition-colors disabled:opacity-40"
                  >
                    {scanning ? <Loader2 size={10} className="animate-spin" /> : <RefreshCw size={10} />}
                    Scan
                  </button>
                  <button
                    onClick={() => handleRemoveScanPath(p)}
                    className="no-drag p-1 text-git-muted hover:text-red-400 transition-colors"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Scan results */}
      {scanResult.length > 0 && (
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-widest text-git-muted mb-3">
            Last Scan Results ({scanResult.length})
          </h2>
          <div className="bg-git-surface border border-git-border rounded-xl overflow-hidden divide-y divide-git-border/40">
            {scanResult.map((p) => (
              <div key={p} className="px-4 py-2 text-xs font-mono text-git-text truncate">{p}</div>
            ))}
          </div>
        </div>
      )}

      {feedback && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-git-surface border border-git-amber/30 text-git-amber text-xs px-4 py-2 rounded-lg shadow-lg">
          {feedback}
        </div>
      )}
    </div>
  )
}
