import { render, screen } from '@testing-library/react'
import { SettingsPage } from './pages/SettingsPage'

it('shows the repair card when creation is blocked', () => {
  render(<SettingsPage availabilityState="blocked" />)
  expect(screen.getByText('先修复创作环境')).toBeInTheDocument()
})

it('does not show the repair card when ready', () => {
  render(<SettingsPage availabilityState="ready_local" />)
  expect(screen.queryByText('先修复创作环境')).not.toBeInTheDocument()
})
