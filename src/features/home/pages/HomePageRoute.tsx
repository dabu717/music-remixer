import { useEffect, useState } from 'react'
import type { LibraryItem } from '../../library/library.types'
import type { CreationAvailabilityState } from '../../runtime/runtime.types'
import { listRecentProjects } from '../home.api'
import { HomePage } from './HomePage'

export function HomePageRoute({
  availabilityState,
}: {
  availabilityState: CreationAvailabilityState
}) {
  const [recentProjects, setRecentProjects] = useState<Array<{ id: string; title: string }>>([])

  useEffect(() => {
    let cancelled = false

    listRecentProjects()
      .then((items: LibraryItem[]) => {
        if (!cancelled) {
          setRecentProjects(
            items.slice(0, 3).map((item) => ({
              id: item.id,
              title: item.title,
            }))
          )
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRecentProjects([])
        }
      })

    return () => {
      cancelled = true
    }
  }, [])

  return <HomePage availabilityState={availabilityState} recentProjects={recentProjects} />
}
