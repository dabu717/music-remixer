import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AppShell } from './AppShell'

describe('AppShell', () => {
  it('shows the blocking panel when availability is blocked', () => {
    render(
      <MemoryRouter>
        <AppShell availabilityState="blocked" />
      </MemoryRouter>
    )

    expect(screen.getByText('当前还不能开始创作')).toBeInTheDocument()
  })

  it('renders outlet content when availability is ready', () => {
    render(
      <MemoryRouter>
        <AppShell availabilityState="ready_local" />
      </MemoryRouter>
    )

    expect(screen.queryByText('当前还不能开始创作')).not.toBeInTheDocument()
  })

  it('allows settings page access even when blocked', () => {
    render(
      <MemoryRouter initialEntries={['/settings']}>
        <AppShell availabilityState="blocked" />
      </MemoryRouter>
    )

    expect(screen.queryByText('当前还不能开始创作')).not.toBeInTheDocument()
  })
})
