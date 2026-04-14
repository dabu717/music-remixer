import { useEffect, useState } from 'react'
import { listProjects } from '../library.api'
import type { LibraryItem } from '../library.types'
import { LibraryPage } from './LibraryPage'

export function LibraryPageRoute() {
  const [items, setItems] = useState<LibraryItem[]>([])

  useEffect(() => {
    let cancelled = false
    listProjects()
      .then((data) => {
        if (!cancelled) {
          setItems(data)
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
