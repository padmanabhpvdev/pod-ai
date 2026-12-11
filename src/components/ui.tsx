import { useEffect, type ReactNode } from 'react'
import { CloseIcon } from './icons'

export function Modal({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string
  onClose: () => void
  children: ReactNode
  wide?: boolean
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`animate-in flex max-h-[88vh] w-full flex-col overflow-hidden rounded-2xl border border-edge bg-panel shadow-2xl ${
          wide ? 'max-w-2xl' : 'max-w-lg'
        }`}
      >
        <div className="flex items-center justify-between border-b border-edge px-5 py-3.5">
          <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-muted transition hover:bg-raised hover:text-ink"
          >
            <CloseIcon />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  )
}

export function Button({
  children,
  onClick,
  variant = 'primary',
  type = 'button',
  disabled = false,
  className = '',
  title,
}: {
  children: ReactNode
  onClick?: () => void
  variant?: 'primary' | 'ghost' | 'outline' | 'danger'
  type?: 'button' | 'submit'
  disabled?: boolean
  className?: string
  title?: string
}) {
  const styles = {
    primary:
      'bg-accent text-white hover:opacity-90 disabled:opacity-40',
    outline:
      'border border-edge bg-panel text-ink hover:bg-raised disabled:opacity-40',
    ghost: 'text-muted hover:bg-raised hover:text-ink disabled:opacity-40',
    danger:
      'border border-danger/40 text-danger hover:bg-danger/10 disabled:opacity-40',
  }[variant]
  return (
    <button
      type={type}
      title={title}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium transition ${styles} ${className}`}
    >
      {children}
    </button>
  )
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string
  hint?: ReactNode
  children: ReactNode
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[12.5px] font-medium text-ink">
        {label}
      </span>
      {children}
      {hint ? (
        <span className="mt-1 block text-[11.5px] leading-relaxed text-faint">
          {hint}
        </span>
      ) : null}
    </label>
  )
}

export const inputClass =
  'w-full rounded-lg border border-edge bg-surface px-3 py-2 text-[13.5px] text-ink placeholder:text-faint outline-none transition focus:border-accent'
