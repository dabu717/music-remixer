import { invoke } from '@tauri-apps/api/core'

export function listProjects() {
  return invoke<Array<{ id: string; type: string; title: string }>>('list_projects')
}
