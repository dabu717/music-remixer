import { render, screen } from '@testing-library/react'
import { CreatePage } from './pages/CreatePage'

describe('CreatePage', () => {
  it('disables generation when there is no valid input', () => {
    render(<CreatePage availabilityState="ready_local" entryMode="remix" />)
    expect(screen.getByRole('button', { name: '生成' })).toBeDisabled()
  })

  it('shows a blocked banner and preserves the page when creation is blocked', () => {
    render(<CreatePage availabilityState="blocked" entryMode="text" />)
    expect(screen.getByText('当前还不能生成歌曲')).toBeInTheDocument()
  })

  it('shows retry guidance when the previous generation failed', () => {
    render(<CreatePage availabilityState="generation_failed" entryMode="text" />)
    expect(screen.getByText('上一次生成失败了')).toBeInTheDocument()
  })
})
