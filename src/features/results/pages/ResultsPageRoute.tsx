import { useParams } from 'react-router-dom'
import type { CreationAvailabilityState } from '../../runtime/runtime.types'
import { ResultsPage } from './ResultsPage'

export function ResultsPageRoute({
  availabilityState,
}: {
  availabilityState: CreationAvailabilityState
}) {
  const { projectId, jobId } = useParams<{ projectId: string; jobId: string }>()

  // TODO: fetch variants from backend using projectId + jobId
  const variants: Array<{ id: string; name: string; failed: boolean }> = []

  return (
    <ResultsPage
      availabilityState={availabilityState}
      variants={variants}
      projectId={projectId}
      jobId={jobId}
    />
  )
}
