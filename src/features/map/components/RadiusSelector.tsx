import { RADIUS_OPTIONS } from '../../../shared/config'
import type { Radius } from '../types'

interface Props {
  value: Radius
  onChange: (r: Radius) => void
  disabled?: boolean
}

export function RadiusSelector({ value, onChange, disabled }: Props) {
  return (
    <div className="radius" role="radiogroup" aria-label="Search radius">
      {RADIUS_OPTIONS.map((opt) => (
        <button
          key={opt.value}
          type="button"
          role="radio"
          aria-checked={value === opt.value}
          title={opt.hint}
          className={value === opt.value ? 'radius-opt active' : 'radius-opt'}
          onClick={() => onChange(opt.value)}
          disabled={disabled}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}
