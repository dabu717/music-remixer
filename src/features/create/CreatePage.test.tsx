import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { CreatePage } from './pages/CreatePage'

function renderCreate(props: Partial<Parameters<typeof CreatePage>[0]> = {}) {
  return render(
    <MemoryRouter>
      <CreatePage
        availabilityState="ready_local"
        entryMode="text"
        {...props}
      />
    </MemoryRouter>
  )
}

describe('CreatePage', () => {
  it('disables generation when the caption is empty', () => {
    renderCreate({ entryMode: 'remix' })
    expect(screen.getByRole('button', { name: '生成' })).toBeDisabled()
  })

  it('enables generation when the caption is filled in text mode', () => {
    renderCreate()
    fireEvent.change(screen.getByLabelText('歌曲描述'), {
      target: { value: '温暖民谣' },
    })
    expect(screen.getByRole('button', { name: '生成' })).toBeEnabled()
  })

  it('requires audio file in remix mode even with caption', () => {
    renderCreate({ entryMode: 'remix' })
    fireEvent.change(screen.getByLabelText('歌曲描述'), {
      target: { value: '温暖民谣' },
    })
    // Still disabled because no audio file uploaded
    expect(screen.getByRole('button', { name: '生成' })).toBeDisabled()
    expect(screen.getByLabelText('源音频文件')).toBeInTheDocument()
  })

  it('shows a blocked banner and preserves the page when creation is blocked', () => {
    renderCreate({ availabilityState: 'blocked' })
    expect(screen.getByText('当前还不能生成歌曲')).toBeInTheDocument()
  })

  it('shows retry guidance when the previous generation failed', () => {
    renderCreate({ availabilityState: 'generation_failed' })
    expect(screen.getByText('上一次生成失败了')).toBeInTheDocument()
  })

  it('hides lyrics field when instrumental is checked', () => {
    renderCreate()
    expect(screen.getByLabelText('歌词（可选）')).toBeInTheDocument()
    fireEvent.click(screen.getByLabelText('纯音乐（无人声）'))
    expect(screen.queryByLabelText('歌词（可选）')).not.toBeInTheDocument()
  })
})
