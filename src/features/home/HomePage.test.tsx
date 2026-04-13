import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { HomePage } from './pages/HomePage'

describe('HomePage', () => {
  it('shows the primary entry card first', () => {
    render(
      <MemoryRouter>
        <HomePage availabilityState="ready_local" recentProjects={[]} />
      </MemoryRouter>
    )
    expect(screen.getByRole('button', { name: '改编一首歌' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '从文字开始' })).toBeInTheDocument()
  })

  it('shows a limitation banner when availability is limited', () => {
    render(
      <MemoryRouter>
        <HomePage availabilityState="limited" recentProjects={[]} />
      </MemoryRouter>
    )
    expect(screen.getByText('当前可以创作，但部分能力受限')).toBeInTheDocument()
  })

  it('shows empty state for no projects', () => {
    render(
      <MemoryRouter>
        <HomePage availabilityState="ready_local" recentProjects={[]} />
      </MemoryRouter>
    )
    expect(screen.getByText('还没有项目，从第一首开始。')).toBeInTheDocument()
  })
})
