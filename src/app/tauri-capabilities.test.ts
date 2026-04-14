import { describe, expect, it } from 'vitest'
import capability from '../../src-tauri/capabilities/default.json'

describe('Tauri capability configuration', () => {
  it('allows the dialog plugin to open the system directory picker', () => {
    expect(capability.permissions).toContain('dialog:allow-open')
  })
})
