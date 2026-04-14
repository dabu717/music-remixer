import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import type { LibraryItem } from '../library.types'

export function LibraryPage({ items }: { items: LibraryItem[] }) {
  const [query, setQuery] = useState('')
  const [sortValue, setSortValue] = useState<'recent' | 'title'>('recent')
  const [favoriteOnly, setFavoriteOnly] = useState(false)

  const filteredItems = useMemo(() => {
    let next = items.filter((item) => item.title.toLowerCase().includes(query.toLowerCase()))

    if (favoriteOnly) {
      next = next.filter((item) => item.favorite)
    }

    if (sortValue === 'title') {
      next = [...next].sort((a, b) => a.title.localeCompare(b.title))
    }

    return next
  }, [favoriteOnly, items, query, sortValue])

  return (
    <div className="space-y-4">
      <section className="grid grid-cols-[1fr_180px_auto] gap-3 rounded-2xl border border-white/10 bg-[var(--bg-panel)] p-4">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="搜索项目或结果"
          className="rounded-xl border border-white/10 bg-[var(--bg-canvas)] px-3 py-2 text-sm"
        />
        <label className="flex items-center gap-2 text-sm text-[var(--fg-secondary)]">
          <span>排序方式</span>
          <select
            aria-label="排序方式"
            value={sortValue}
            onChange={(event) => setSortValue(event.target.value as 'recent' | 'title')}
            className="rounded-lg border border-white/10 bg-[var(--bg-canvas)] px-2 py-2 text-sm text-[var(--fg-primary)]"
          >
            <option value="recent">最近更新</option>
            <option value="title">按标题</option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            aria-label="只看收藏"
            type="checkbox"
            checked={favoriteOnly}
            onChange={(event) => setFavoriteOnly(event.target.checked)}
          />
          只看收藏
        </label>
      </section>

      {filteredItems.length === 0 ? (
        <p className="text-sm text-[var(--fg-secondary)]">还没有保存的项目</p>
      ) : (
        <div className="grid gap-4">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className="grid grid-cols-[1.4fr_120px_120px_auto] items-center gap-4 rounded-xl border border-white/10 bg-[var(--bg-panel)] p-4"
            >
              <div>
                <div className="font-medium">{item.title}</div>
                <div className="mt-1 text-xs text-[var(--fg-secondary)]">
                  {item.type === 'project' ? '项目' : '结果'} · {item.status}
                </div>
              </div>
              <div className="text-sm text-[var(--fg-secondary)]">{item.updatedAtLabel}</div>
              <div className="text-sm text-[var(--fg-secondary)]">
                {item.favorite ? '已收藏' : '未收藏'}
              </div>
              <Link
                to={`/results/${item.id}/${item.jobId}`}
                className="rounded-xl border border-white/10 px-4 py-3 text-center"
              >
                打开
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
