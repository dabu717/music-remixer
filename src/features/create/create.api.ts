import { invoke } from '@tauri-apps/api/core'

export type GenerationJob = {
  projectId: string
  jobId: string
  status: 'pending' | 'running' | 'completed' | 'failed'
  request: {
    task_type: string
    style_template: string
    intent_text: string
  }
  variants: Array<{ id: string; name: string; failed: boolean }>
  errorMessage: string | null
}

export function createGenerationTask(
  taskType: string,
  styleTemplate: string,
  intentText: string,
) {
  return invoke<GenerationJob>('create_generation_task', {
    taskType,
    styleTemplate,
    intentText,
  })
}

export function getJob(jobId: string) {
  return invoke<GenerationJob | null>('get_job', { jobId })
}
