import React, { useId } from 'react'
import { HUD_ICONS } from '../../hud/HudIcons'

/** Piezas de interfaz compartidas por las herramientas de Finanzas personales. */

interface FieldProps {
  label: string
  value: string
  onChange: (value: string) => void
  error?: string | null
  hint?: string
  prefix?: string
  suffix?: string
  placeholder?: string
  /** 'decimal' para montos y tasas, 'numeric' para enteros */
  mode?: 'decimal' | 'numeric' | 'text'
  className?: string
}

export const Field: React.FC<FieldProps> = ({ label, value, onChange, error, hint, prefix, suffix, placeholder, mode = 'decimal', className = '' }) => {
  const id = useId()
  const described = error ? `${id}-err` : hint ? `${id}-hint` : undefined
  return (
    <div className={`min-w-0 ${className}`}>
      <label htmlFor={id} className="fin-label">
        {label}
      </label>
      <div className="fin-input-wrap" data-invalid={error ? '' : undefined}>
        {prefix && <span className="fin-affix">{prefix}</span>}
        <input
          id={id}
          type="text"
          inputMode={mode === 'text' ? undefined : mode}
          autoComplete="off"
          value={value}
          placeholder={placeholder}
          aria-invalid={error ? true : undefined}
          aria-describedby={described}
          onChange={(e) => onChange(e.target.value)}
          className="fin-input"
        />
        {suffix && <span className="fin-affix">{suffix}</span>}
      </div>
      {error ? (
        <p id={`${id}-err`} className="fin-error">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="fin-hint">
            {hint}
          </p>
        )
      )}
    </div>
  )
}

interface SelectProps<T extends string | number> {
  label: string
  value: T
  options: ReadonlyArray<{ value: T; label: string }>
  onChange: (value: T) => void
  className?: string
}

export function Select<T extends string | number>({ label, value, options, onChange, className = '' }: SelectProps<T>) {
  const id = useId()
  return (
    <div className={`min-w-0 ${className}`}>
      <label htmlFor={id} className="fin-label">
        {label}
      </label>
      <div className="fin-input-wrap">
        <select
          id={id}
          value={String(value)}
          onChange={(e) => {
            const found = options.find((o) => String(o.value) === e.target.value)
            if (found) onChange(found.value)
          }}
          className="fin-input fin-select"
        >
          {options.map((o) => (
            <option key={String(o.value)} value={String(o.value)}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}

interface SegmentedProps<T extends string | number> {
  label: string
  value: T
  options: ReadonlyArray<{ value: T; label: string }>
  onChange: (value: T) => void
}

/** Grupo de opciones excluyentes (p. ej. 3 / 6 / 12 meses). */
export function Segmented<T extends string | number>({ label, value, options, onChange }: SegmentedProps<T>) {
  return (
    <div role="radiogroup" aria-label={label} className="fin-segmented">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className="fin-segment"
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** Cifra resumida. `emphasis` resalta el resultado principal. */
export const Stat: React.FC<{ label: string; value: string; note?: string; emphasis?: boolean; tone?: 'warn' | 'ok' }> = ({
  label,
  value,
  note,
  emphasis,
  tone,
}) => (
  <div className="fin-stat" data-emphasis={emphasis ? '' : undefined} data-tone={tone}>
    <p className="fin-stat-label">{label}</p>
    <p className="fin-stat-value">{value}</p>
    {note && <p className="fin-stat-note">{note}</p>}
  </div>
)

/** Bloque titulado dentro del espacio de trabajo. */
export const Block: React.FC<{ title: string; description?: string; actions?: React.ReactNode; children: React.ReactNode; className?: string }> = ({
  title,
  description,
  actions,
  children,
  className = '',
}) => (
  <section className={`fin-block ${className}`}>
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h3 className="fin-block-title">{title}</h3>
        {description && <p className="mt-1 text-sm leading-relaxed text-[var(--text-muted)]">{description}</p>}
      </div>
      {actions}
    </div>
    <div className="mt-4">{children}</div>
  </section>
)

/** Supuestos y aclaraciones del cálculo. */
export const Assumptions: React.FC<{ items: string[] }> = ({ items }) => (
  <aside className="fin-note px-4 py-3.5 text-sm leading-relaxed text-[var(--text-muted)]">
    <p className="font-semibold text-[var(--text)]">Supuestos del cálculo</p>
    <ul className="fin-ul mt-1.5">
      {items.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  </aside>
)

/** Mensaje informativo o de advertencia. */
export const Notice: React.FC<{ tone?: 'info' | 'warn' | 'ok'; children: React.ReactNode }> = ({ tone = 'info', children }) => {
  const Icon = HUD_ICONS[tone === 'warn' ? 'alert' : tone === 'ok' ? 'shield' : 'info']
  return (
    <div role={tone === 'warn' ? 'alert' : 'status'} className="fin-notice" data-tone={tone}>
      <Icon className="mt-0.5 h-4 w-4 flex-none" />
      <div className="min-w-0">{children}</div>
    </div>
  )
}

/** Estado vacío para listas y resultados. */
export const Empty: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="fin-placeholder px-4 py-6 text-center text-sm text-[var(--text-muted)]">{children}</p>
)

/** Barra de progreso 0–100. */
export const Progress: React.FC<{ value: number; label: string }> = ({ value, label }) => {
  const v = Math.max(0, Math.min(100, value))
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v)} className="fin-progress">
      <span className="fin-progress-bar" style={{ width: `${v}%` }} />
    </div>
  )
}

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'danger' }

export const Button: React.FC<ButtonProps> = ({ variant = 'primary', className = '', type = 'button', ...rest }) => (
  <button type={type} data-variant={variant} className={`fin-btn ${className}`} {...rest} />
)
