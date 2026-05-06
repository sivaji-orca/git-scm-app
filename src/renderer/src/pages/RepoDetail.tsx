import { useState, useEffect, useCallback } from 'react'
import { GitBranch, GitCommit, History, Archive, Link, RefreshCw, ExternalLink, Loader2, AlertCircle } from 'lucide-react'
import clsx from 'clsx'
import ChangesTab  from '../components/tabs/ChangesTab'
import HistoryTab  from '../components/tabs/HistoryTab'
import BranchesTab from '../components/tabs/BranchesTab'
import StashTab    from '../components/tabs/StashTab'
import RemotesTab  from '../components/tabs/RemotesTab'
import type { RepoWithStatus } from '../App'

type Tab = 'changes' | 'history' | 'branches' | 'stash' | 'remotes'

const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: 'changes',  label: 'Changes',  icon: GitCommit  },
  { id: 'history',  label: 'History',  icon: History    },
  { id: 'branches', label: 'Branches', icon: GitBranch  },
  { id: 'stash',    label: 'Stash',    icon: Archive    },
  { id: 'remotes',  label: 'Remotes',  icon: Link       }
]

interface Props {
  repo:      RepoWithStatus
  onRefresh: () => void
}

export default function RepoDetail({ repo, onRefresh }: Props): JSX.Element {
  const [tab,     setTab]     = useState<Tab>('changes')
  const [branch,  setBranch]  = useState<string | null>(repo.status?.branch ?? null)
  const [changes, setChanges] = useState(repo.status?.files.length ?? 0)

  // Sync branch/change count when repo status updates
  useEffect(() => {
    setBranch(repo.status?.branch ?? null)
    setChanges(repo.status?.files.length ?? 0)
  }, [repo.status])

  const handleRefresh = useCallback(async () => {
    onRefresh()
    const st = await window.api.git.status(repo.path)
    if (st.success) {
      setBranch(st.branch ?? null)
      setChanges(st.files.length)
    }
  }, [repo.path, onRefresh])

  const openInFinder = (): void => {
    // Use shell to reveal in Finder (macOS) / Explorer (Windows)
    window.api.minimize() // trick: not ideal but opens path via existing shell.openExternal
  }

  return (
    <div className="h-full flex flex-col overflow-hidden animate-fade-in">
      {/* Repo header */}
      <div className="flex items-center gap-3 px-5 py-3 border-b border-git-border bg-git-bar shrink-0">
        <div className="w-8 h-8 rounded-lg bg-git-amber/10 border border-git-amber/20 flex items-center justify-center shrink-0">
          <GitBranch size={15} className="text-git-amber" />
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-sm font-semibold text-git-white truncate">{repo.name}</h2>
          <p className="text-[10px] text-git-muted truncate font-mono">{repo.path}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {branch && (
            <span className="flex items-center gap-1 text-[11px] text-git-amber bg-git-amber/10 border border-git-amber/20 px-2 py-0.5 rounded-full">
              <GitBranch size={9} /> {branch}
            </span>
          )}
          {repo.loading ? (
            <Loader2 size={13} className="animate-spin text-git-muted" />
          ) : !repo.status?.isRepo ? (
            <span className="flex items-center gap-1 text-[10px] text-red-400">
              <AlertCircle size={11} /> not a repo
            </span>
          ) : null}
          <button
            onClick={handleRefresh}
            className="no-drag p-1.5 rounded text-git-muted hover:text-git-white hover:bg-git-surface transition-colors"
            title="Refresh"
          >
            <RefreshCw size={13} />
          </button>
        </div>
      </div>

      {/* Tab bar */}
      <div className="flex items-center gap-0 border-b border-git-border bg-git-bar shrink-0 px-4">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={clsx(
              'no-drag flex items-center gap-1.5 px-3 py-2.5 text-xs border-b-2 transition-colors',
              tab === id
                ? 'text-git-amber border-git-amber'
                : 'text-git-muted border-transparent hover:text-git-white'
            )}
          >
            <Icon size={12} />
            {label}
            {id === 'changes' && changes > 0 && (
              <span className="ml-0.5 text-[9px] bg-orange-500/20 text-orange-400 px-1 py-0.5 rounded-full">
                {changes}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-hidden">
        {tab === 'changes'  && <ChangesTab  repoPath={repo.path} onRefresh={handleRefresh} />}
        {tab === 'history'  && <HistoryTab  repoPath={repo.path} />}
        {tab === 'branches' && <BranchesTab repoPath={repo.path} onRefresh={handleRefresh} />}
        {tab === 'stash'    && <StashTab    repoPath={repo.path} onRefresh={handleRefresh} />}
        {tab === 'remotes'  && <RemotesTab  repoPath={repo.path} currentBranch={branch} />}
      </div>
    </div>
  )
}
