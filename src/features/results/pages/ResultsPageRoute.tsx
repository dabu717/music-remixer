import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import type { CreationAvailabilityState } from '../../runtime/runtime.types'
import { ResultsPage } from './ResultsPage'

export function ResultsPageRoute({
  availabilityState,
}: {
  availabilityState: CreationAvailabilityState
}) {
  const { projectId, jobId } = useParams<{ projectId: string; jobId: string }>()
  const [variants, setVariants] = useState<
    Array<{ id: string; name: string; failed: boolean }>
  >([])

  useEffect(() => {
    if (!jobId) return
    let cancelled = false

    import('../../create/create.api')
      .then((api) => api.getJob(jobId))
      .then((job) => {
        if (!cancelled && job?.variants) {
          setVariants(job.variants)
        }
      })
      .catch(() => {
        // Outside Tauri context
      })

    return () => {
      cancelled = true
    }
  }, [jobId])

  return (
    <ResultsPage
      availabilityState={availabilityState}
      variants={variants}
      projectId={projectId}
      jobId={jobId}
    />
  )
}
