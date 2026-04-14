import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ResultsPage } from './pages/ResultsPage'

const job = {
  projectId: 'p1',
  jobId: 'j1',
  status: 'completed' as const,
  request: {
    task_type: 'text',
    style_template: 'dreamy_pop',
    intent_text: '更温柔一些',
  },
  variants: [
    { id: 'v1', name: '版本 A', failed: false },
    { id: 'v2', name: '版本 B', failed: false },
  ],
  errorMessage: null,
}

const recipe = {
  sourceSummary: '从文字开始',
  templateLabel: '梦幻流行',
  intentText: '更温柔一些',
  outputModeLabel: '预览版',
  qualityTierLabel: '平衡',
}

function renderResults(props: Partial<Parameters<typeof ResultsPage>[0]> = {}) {
  return render(
    <MemoryRouter>
      <ResultsPage availabilityState="ready_local" job={job} recipe={recipe} {...props} />
    </MemoryRouter>
  )
}

describe('ResultsPage', () => {
  it('selects the first variant by default', () => {
    renderResults()
    expect(screen.getAllByText('版本 A')).toHaveLength(2)
    expect(screen.getByRole('button', { name: '基于此继续改编' })).toBeEnabled()
  })

  it('disables remix actions when creation is blocked', () => {
    renderResults({ availabilityState: 'blocked' })
    expect(screen.getByRole('button', { name: '基于此继续改编' })).toBeDisabled()
  })

  it('shows pending workspace when no variants and job exists', () => {
    render(
      <MemoryRouter>
        <ResultsPage
          availabilityState="ready_local"
          job={{ ...job, variants: [] }}
          recipe={recipe}
          projectId="p1"
          jobId="abcdef12-3456-7890-abcd-ef1234567890"
        />
      </MemoryRouter>
    )
    expect(screen.getByText('本次输入摘要')).toBeInTheDocument()
    expect(screen.getByText(/abcdef12/)).toBeInTheDocument()
  })

  it('shows failure guidance when the generation job failed', () => {
    render(
      <MemoryRouter>
        <ResultsPage
          availabilityState="ready_local"
          job={{ ...job, status: 'failed', variants: [], errorMessage: 'worker offline' }}
          recipe={recipe}
        />
      </MemoryRouter>
    )

    expect(screen.getByText('本次生成失败')).toBeInTheDocument()
    expect(screen.getByText('worker offline')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '再生成一组' })).toBeEnabled()
  })
})
