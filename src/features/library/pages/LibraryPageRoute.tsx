import { useEffect, useState } from 'react'
import { LibraryPage } from './LibraryPage'

export function LibraryPageRoute() {
  const [items, setItems] = useState<
    Array<{ id: string; type: 'project' | 'result'; title: string }>
  >([])

  useEffect(() => {
    let cancelled = false
    import('../../library/library.api')
      .then((api) => api.listProjects())
      .then((data) => {
        if (!cancelled) {
          setItems(
            data.map((d) => ({
              id: d.id,
              type: (d.type as 'project' | 'result') || 'project',
              title: d.title,
            })),
          )
        }
      })
      .catch(() => {
        // Outside Tauri context
      })
    return () => {
      cancelled = true
    }
  }, [])

  return <LibraryPage items={items} />
}
