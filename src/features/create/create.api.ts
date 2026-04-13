import { invoke } from '@tauri-apps/api/core'

export type GenerationRequest = {
  task_type: string
  style_template: string
  intent_text: string
}

export function createGenerationTask(
  taskType: string,
  styleTemplate: string,
  intentText: string,
) {
  return invoke<GenerationRequest>('create_generation_task', {
    taskType,
    styleTemplate,
    intentText,
  })
}
