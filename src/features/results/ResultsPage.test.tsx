import { render, screen } from '@testing-library/react'
import { ResultsPage } from './pages/ResultsPage'

const variants = [
  { id: 'v1', name: '版本 A', failed: false },
  { id: 'v2', name: '版本 B', failed: false },
]

describe('ResultsPage', () => {
  it('selects the first variant by default', () => {
    render(<ResultsPage availabilityState="ready_local" variants={variants} />)
    expect(screen.getAllByText('版本 A')).toHaveLength(2) // card + detail panel
    expect(screen.getByRole('button', { name: '基于此继续改编' })).toBeEnabled()
  })

  it('disables remix actions when creation is blocked', () => {
    render(<ResultsPage availabilityState="blocked" variants={variants} />)
    expect(screen.getByRole('button', { name: '基于此继续改编' })).toBeDisabled()
  })
})
