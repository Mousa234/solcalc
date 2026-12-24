import type { ReactNode } from 'react'

export function Field({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      {children}
    </label>
  )
}

export function TextInput({
  value,
  onChange,
  inputMode = 'decimal',
  placeholder,
}: {
  value: string
  onChange: (value: string) => void
  inputMode?: 'decimal' | 'text'
  placeholder?: string
}) {
  return (
    <input
      className="field-input num"
      dir="ltr"
      inputMode={inputMode}
      value={value}
      placeholder={placeholder}
      onChange={(event) => onChange(event.target.value)}
    />
  )
}

export function Stat({
  label,
  value,
  tone,
  hint,
}: {
  label: string
  value: string
  tone?: string
  hint?: string
}) {
  return (
    <div className="stat">
      <div className="k">{label}</div>
      <div className={`v num ${tone ?? ''}`}>{value}</div>
      {hint ? <div className="mt-1 text-[11px] text-slate-400">{hint}</div> : null}
    </div>
  )
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  columns = 2,
}: {
  value: T
  onChange: (value: T) => void
  options: { id: T; label: string; tone?: 'long' | 'short' }[]
  columns?: 2 | 3
}) {
  return (
    <div className={`seg ${columns === 3 ? 'seg-3' : ''}`}>
      {options.map((option) => {
        const active = option.id === value
        const toneClass =
          active && option.tone === 'short'
            ? 'active-short'
            : active
              ? 'active-long'
              : ''
        return (
          <button
            key={option.id}
            type="button"
            className={toneClass}
            onClick={() => onChange(option.id)}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
