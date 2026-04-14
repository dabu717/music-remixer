import { STYLE_TEMPLATES } from '../create.constants'

export function StyleTemplateGrid({
  selectedTemplateId,
  onSelect,
}: {
  selectedTemplateId: string
  onSelect: (templateId: string) => void
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {STYLE_TEMPLATES.map((template) => {
        const selected = template.id === selectedTemplateId

        return (
          <button
            key={template.id}
            type="button"
            aria-label={template.title}
            onClick={() => onSelect(template.id)}
            className={`rounded-xl border p-3 text-left ${selected ? 'border-[var(--accent-primary)] bg-[var(--bg-subtle)]' : 'border-white/10 bg-[var(--bg-canvas)]'}`}
          >
            <div className="font-medium">{template.title}</div>
            <div className="mt-1 text-xs text-[var(--fg-secondary)]">{template.description}</div>
          </button>
        )
      })}
    </div>
  )
}
