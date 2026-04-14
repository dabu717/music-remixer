import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'
import { HomePageRoute } from './pages/HomePageRoute'

vi.mock('./home.api', () => ({
  listRecentProjects: vi.fn(() =>
    Promise.resolve([
      {
        id: 'project-1',
        type: 'project',
        title: '深夜城市改编',
        status: 'completed',
        updatedAtLabel: '刚刚',
        favorite: false,
        jobId: 'job-1',
      },
    ])
  ),
}))

describe('HomePageRoute', () => {
  it('loads recent projects instead of hard-coding an empty list', async () => {
    render(
      <MemoryRouter>
        <HomePageRoute availabilityState="ready_local" />
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByText('深夜城市改编')).toBeInTheDocument()
    })
  })
})
