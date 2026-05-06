import { useState } from 'react'
import { GitBranch, Trash2, Circle, ArrowUp, ArrowDown, AlertCircle, Loader2 } from 'lucide-react'
import clsx from 'clsx'
import type { RepoWithStatus } from '../../App'

interface Props {
  repo:     RepoWithStatus
  selected: boolean
  onSelect: () => void
  onRemove: () => void
}

function StatusDot({ repo }: { repo: RepoWithStatus }): JSX.Element {
  if (repo.loading) return <Loader2 size={8} className="animate-spin text-git-muted" />
  if (!repo.status?.isRepo) return <Circle size={8} className="text-git-muted/40" />
  const { files, ahead = 0, behind = 0 } = repo.status
  if (files.length > 0) return <Circle size={8} className="fill-orange-400 text-orange-400" />
  if (ahead > 0)        return <Circle size={8} className="fill-blue-400 text-blue-400" />
  if (behind > 0)       return <Circle size={8} className="fill-purple-400 text-purple-400" />
  return <Circle size={8} className="fill-emerald-400 text-emerald-400" />
}

export default function RepoSidebarItem({ repo, selected, onSelect, onRemove }: Props): JSX.Element {
  const [hovered, setHovered] = useState(false)
  const st = repo.status

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={clsx(
        'group relative flex items-center gap-2 px-3 py-2 cursor-pointer transition-colors border-l-2',
        selected
          ? 'bg-git-surface border-git-amber text-git-white'
          : 'border-transparent text-git-text hover:bg-git-surface/60 hover:text-git-white'
      )}
      onClick={onSelect}
    >
      <StatusDot repo={repo} />

      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium truncate">{repo.name}</p>
        <div className="flex items-center gap-1 mt-0.5">
          {st?.branch && (
            <span className="flex items-center gap-0.5 text-[10px] text-git-muted truncate">
              <GitBranch size={9} /> {st.branch}
            </span>
          )}
          {(st?.ahead ?? 0) > 0 && (
            <span className="text-[10px] text-blue-400 flex items-center gap-0.5">
              <ArrowUp size={8} />{st!.ahead}
            </span>
          )}
          {(st?.behind ?? 0) > 0 && (
            <span className="text-[10px] text-purple-400 flex items-center gap-0.5">
              <ArrowDown size={8} />{st!.behind}
            </span>
          )}
          {(st?.files.length ?? 0) > 0 && (
            <span className="text-[10px] text-orange-400">{st!.files.length} changed</span>
          )}
          {!st?.isRepo && !repo.loading && (
            <span className="text-[10px] text-git-muted flex items-center gap-0.5">
              <AlertCircle size={8} /> not a repo
            </span>
          )}
        </div>
      </div>

      {hovered && (
        <button
          onClick={(e) => { e.stopPropagation(); onRemove() }}
          className="no-drag shrink-0 p-0.5 rounded text-git-muted hover:text-red-400 transition-colors"
          title="Remove from list"
        >
          <Trash2 size={11} />
        </button>
      )}
    </div>
  )
}
