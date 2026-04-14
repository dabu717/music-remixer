export type LibraryItem = {
  id: string
  type: 'project' | 'result'
  title: string
  status: 'pending' | 'running' | 'completed' | 'failed'
  updatedAtLabel: string
  favorite: boolean
  jobId: string
}
