import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { LibraryPage } from './pages/LibraryPage'

it('shows an empty state when there are no library items', () => {
  render(
    <MemoryRouter>
      <LibraryPage items={[]} />
    </MemoryRouter>
  )
  expect(screen.getByText('还没有保存的项目')).toBeInTheDocument()
})

it('renders toolbar and rich project rows when items exist', () => {
  render(
    <MemoryRouter>
      <LibraryPage
        items={[
          {
            id: 'project-1',
            type: 'project',
            title: '深夜城市改编',
            status: 'completed',
            updatedAtLabel: '刚刚',
            favorite: true,
            jobId: 'job-1',
          },
        ]}
      />
    </MemoryRouter>
  )

  expect(screen.getByPlaceholderText('搜索项目或结果')).toBeInTheDocument()
  expect(screen.getByLabelText('排序方式')).toBeInTheDocument()
  expect(screen.getByLabelText('只看收藏')).toBeInTheDocument()
  expect(screen.getByText('深夜城市改编')).toBeInTheDocument()
  expect(screen.getByText('刚刚')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: '打开' })).toBeInTheDocument()
})
