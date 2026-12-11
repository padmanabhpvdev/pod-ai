import { useEffect, useRef, useState } from 'react'
import { useApp } from '../context/AppContext'
import { PROVIDERS, getProvider } from '../lib/models'
import { ChevronDownIcon } from './icons'

/**
 * Model Selector — top-right of the header. Routes the next prompt to any
 * provider/model combination on the free tiers.
 */
export function ModelSelector() {
  const { settings, updateSettings } = useApp()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const provider = getProvider(settings.provider)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const currentLabel =
    provider.models.find((m) => m.id === settings.model)?.label ??
    settings.model

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex items-center gap-2 rounded-xl border border-edge bg-panel px-2.5 py-1.5 text-[13px] text-ink transition hover:bg-raised"
      >
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ background: provider.color }}
          aria-hidden="true"
        />
        <span className="max-w-[9rem] truncate font-medium sm:max-w-none">
          {currentLabel}
        </span>
        {provider.requiresKey === false && (
          <span className="rounded-full bg-success/15 px-1.5 py-px text-[10px] font-semibold tracking-wide text-success">
            FREE
          </span>
        )}
        <span className="hidden text-faint sm:inline">· {provider.label}</span>
        <ChevronDownIcon
          width={14}
          height={14}
          className={`text-faint transition ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="animate-in absolute right-0 z-40 mt-2 max-h-[70vh] w-64 overflow-y-auto rounded-xl border border-edge bg-panel py-1.5 shadow-2xl"
        >
          {PROVIDERS.map((p) => (
            <div key={p.id} className="px-1.5 pb-1 pt-1.5">
              <div className="flex items-center gap-1.5 px-2 pb-1 text-[10.5px] font-semibold uppercase tracking-wider text-faint">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ background: p.color }}
                />
                {p.label}
                <span className="font-normal normal-case tracking-normal">
                  · {p.company}
                </span>
                {p.badge && (
                  <span className="ml-auto rounded-full bg-success/15 px-1.5 py-px text-[9.5px] tracking-wide text-success">
                    {p.badge}
                  </span>
                )}
              </div>
              {p.models.map((m) => {
                const selected =
                  settings.provider === p.id && settings.model === m.id
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      updateSettings({ provider: p.id, model: m.id })
                      setOpen(false)
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-[13px] transition ${
                      selected
                        ? 'bg-accent-soft text-accent'
                        : 'text-ink hover:bg-raised'
                    }`}
                  >
                    <span className="truncate">{m.label}</span>
                    {selected && (
                      <span className="text-[11px] font-medium">active</span>
                    )}
                  </button>
                )
              })}
            </div>
          ))}
          <div className="mt-1 border-t border-edge px-3 pb-1 pt-2 text-[11px] leading-snug text-faint">
            Free tiers are rate-limited — switch models anytime from this menu.
          </div>
        </div>
      )}
    </div>
  )
}
