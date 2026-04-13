import { render, screen } from '@testing-library/react'
import App from './App'

describe('App', () => {
  it('renders the product title and settings entry', () => {
    render(<App />)

    expect(screen.getByText('Local Music Remixer')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '设置' })).toBeInTheDocument()
  })
})
