export const STYLE_TEMPLATES = [
  { id: 'dreamy_pop', title: '梦幻流行', description: '空气感女声与柔和合成器' },
  { id: 'city_night', title: '城市夜晚电子', description: '更适合 vlog 与夜景剪辑' },
  { id: 'cinematic_score', title: '电影感配乐', description: '更有起伏和镜头感' },
  { id: 'wooden_acoustic', title: '木吉他原声', description: '更轻、更生活化' },
  { id: 'lofi', title: 'Lofi', description: '松弛、颗粒感、低压陪伴' },
  { id: 'retro_synth', title: '复古合成器', description: '80s 质感与合成器色彩' },
  { id: 'rock_remake', title: '摇滚重制', description: '鼓和吉他更有冲击力' },
  { id: 'gentle_folk', title: '温柔民谣', description: '自然、人声亲近、适合讲述' },
] as const

export const OUTPUT_MODES = [
  { id: 'preview', label: '预览版', description: '更快出结果，适合先试方向' },
  { id: 'full', label: '完整版', description: '完整输出，适合保存和导出' },
] as const

export const QUALITY_TIERS = [
  { id: 'fast', label: '极速', description: '最快出结果，适合快速试错' },
  { id: 'balanced', label: '平衡', description: '推荐默认档位' },
  { id: 'high', label: '高质量', description: '更慢，但更适合最终成品' },
] as const

export function findTemplateLabel(templateId: string) {
  return STYLE_TEMPLATES.find((item) => item.id === templateId)?.title ?? templateId
}
