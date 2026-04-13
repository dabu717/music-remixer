import { render, screen } from '@testing-library/react'
import { LibraryPage } from './pages/LibraryPage'

it('shows an empty state when there are no library items', () => {
  render(<LibraryPage items={[]} />)
  expect(screen.getByText('还没有保存的项目')).toBeInTheDocument()
})
