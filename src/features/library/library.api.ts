import { invoke } from '@tauri-apps/api/core'
import type { LibraryItem } from './library.types'

export function listProjects() {
  return invoke<LibraryItem[]>('list_projects')
}
