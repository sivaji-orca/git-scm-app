import { GitBranch, FolderOpen, FolderSearch } from 'lucide-react'

interface Props {
  onRepoAdded: (path: string) => Promise<{ success: boolean; error?: string }>
}

export default function Welcome({ onRepoAdded }: Props): JSX.Element {
  const handleAdd = async (): Promise<void> => {
    const picked = await window.api.repo.pickFolder()
    if (!picked.canceled && picked.path) await onRepoAdded(picked.path)
  }

  return (
    <div className="h-full flex flex-col items-center justify-center gap-6 text-center px-12 animate-fade-in">
      <div className="w-16 h-16 rounded-2xl bg-git-amber/10 border border-git-amber/20 flex items-center justify-center">
        <GitBranch size={28} className="text-git-amber" />
      </div>
      <div>
        <h1 className="text-xl font-semibold text-git-white mb-2">Git SCM Manager</h1>
        <p className="text-sm text-git-text leading-relaxed max-w-sm">
          Central hub for all your Git repositories. Add a project folder or scan a directory to get started.
        </p>
      </div>
      <div className="flex flex-col gap-3 w-full max-w-xs">
        <button
          onClick={handleAdd}
          className="no-drag flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-git-amber text-black text-sm font-semibold hover:opacity-90 transition-opacity"
        >
          <FolderOpen size={16} /> Add Repository
        </button>
        <button
          onClick={async () => {
            const picked = await window.api.repo.pickFolder()
            if (picked.canceled || !picked.path) return
            const res = await window.api.repo.scan(picked.path)
            if (res.success) {
              await Promise.all(res.repos.map((p) => onRepoAdded(p)))
            }
          }}
          className="no-drag flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-git-surface border border-git-border text-git-text text-sm hover:text-git-white hover:border-git-amber/40 transition-colors"
        >
          <FolderSearch size={16} /> Scan Directory
        </button>
      </div>
    </div>
  )
}
