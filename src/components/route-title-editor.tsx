import { useEffect, useState } from 'react'

export function RouteTitleEditor({
  label,
  value,
  placeholder,
  disabled,
  saving,
  onSave,
}: {
  label: string
  value: string
  placeholder: string
  disabled?: boolean
  saving?: boolean
  onSave: (value: string) => Promise<void> | void
}) {
  const [draft, setDraft] = useState(value)

  useEffect(() => {
    setDraft(value)
  }, [value])

  const nextValue = draft.trim()
  const unchanged = nextValue === value.trim()

  return (
    <div className="route-title-editor">
      <label className="field">
        <span>{label}</span>
        <input
          aria-label={label}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={placeholder}
          disabled={disabled || saving}
        />
      </label>
      <div className="route-title-actions">
        <button
          type="button"
          className="ghost-button"
          onClick={() => void onSave(nextValue)}
          disabled={disabled || saving || !nextValue || unchanged}
        >
          {saving ? '保存中...' : '保存名称'}
        </button>
        <button
          type="button"
          className="ghost-button"
          onClick={() => setDraft(value)}
          disabled={disabled || saving || unchanged}
        >
          重置
        </button>
      </div>
    </div>
  )
}
