import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ResultsPage } from './pages/ResultsPage'

const variants = [
  { id: 'v1', name: '版本 A', failed: false },
  { id: 'v2', name: '版本 B', failed: false },
]

function renderResults(props: Partial<Parameters<typeof ResultsPage>[0]> = {}) {
  return render(
    <MemoryRouter>
      <ResultsPage
        availabilityState="ready_local"
        variants={variants}
        {...props}
      />
    </MemoryRouter>
  )
}

describe('ResultsPage', () => {
  it('selects the first variant by default', () => {
    renderResults()
    expect(screen.getAllByText('版本 A')).toHaveLength(2) // card + detail panel
    expect(screen.getByRole('button', { name: '基于此继续改编' })).toBeEnabled()
  })

  it('disables remix actions when creation is blocked', () => {
    renderResults({ availabilityState: 'blocked' })
    expect(screen.getByRole('button', { name: '基于此继续改编' })).toBeDisabled()
  })

  it('shows pending message when no variants and job exists', () => {
    render(
      <MemoryRouter>
        <ResultsPage
          availabilityState="ready_local"
          variants={[]}
          projectId="p1"
          jobId="abcdef12-3456-7890-abcd-ef1234567890"
        />
      </MemoryRouter>
    )
    expect(screen.getByText('暂无生成结果')).toBeInTheDocument()
    expect(screen.getByText(/abcdef12/)).toBeInTheDocument()
  })
})
