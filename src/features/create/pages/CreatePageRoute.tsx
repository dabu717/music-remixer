import { useSearchParams } from 'react-router-dom'
import type { CreationAvailabilityState } from '../../runtime/runtime.types'
import { CreatePage } from './CreatePage'

export function CreatePageRoute({
  availabilityState,
}: {
  availabilityState: CreationAvailabilityState
}) {
  const [searchParams] = useSearchParams()
  const mode = searchParams.get('mode')
  const entryMode = mode === 'remix' ? 'remix' : 'text'

  return <CreatePage availabilityState={availabilityState} entryMode={entryMode} />
}
