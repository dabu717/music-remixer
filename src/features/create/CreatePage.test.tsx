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

  it('renders the full PRD workbench sections', () => {
    renderCreate()

    expect(screen.getByText('创作模式')).toBeInTheDocument()
    expect(screen.getByText('风格模板')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '梦幻流行' })).toBeInTheDocument()
    expect(screen.getByLabelText('一句话说明')).toBeInTheDocument()
    expect(screen.getByText('当前创作摘要')).toBeInTheDocument()
    expect(screen.getByText('输出模式')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '预览版' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '完整版' })).toBeInTheDocument()
    expect(screen.getByText('质量档位')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '极速' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '高质量' })).toBeInTheDocument()
    expect(screen.getByText('本次会话结果')).toBeInTheDocument()
  })
})
