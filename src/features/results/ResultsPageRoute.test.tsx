import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { vi } from 'vitest'
import { ResultsPageRoute } from './pages/ResultsPageRoute'

vi.mock('./results.api', () => ({
  getJob: vi.fn(() =>
    Promise.resolve({
      projectId: 'project-1',
      jobId: 'job-1',
      status: 'completed',
      request: {
        task_type: 'text',
        style_template: 'dreamy_pop',
        intent_text: '更温柔，适合深夜 vlog',
      },
      variants: [
        { id: 'v1', name: '版本 A', failed: false },
        { id: 'v2', name: '版本 B', failed: false },
      ],
      errorMessage: null,
    })
  ),
}))

describe('ResultsPageRoute', () => {
  it('hydrates the result workspace from the job payload', async () => {
    render(
      <MemoryRouter initialEntries={['/results/project-1/job-1']}>
        <Routes>
          <Route
            path="/results/:projectId/:jobId"
            element={<ResultsPageRoute availabilityState="ready_local" />}
          />
        </Routes>
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByText('本次输入摘要')).toBeInTheDocument()
    })

    expect(screen.getByText('梦幻流行')).toBeInTheDocument()
    expect(screen.getByText('更温柔，适合深夜 vlog')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '再生成一组' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '导出当前版本' })).toBeInTheDocument()
  })
})
