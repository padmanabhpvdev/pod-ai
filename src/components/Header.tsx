import { useState } from 'react'
import { useApp } from '../context/AppContext'
import {
  MenuIcon,
  MoonIcon,
  SettingsIcon,
  ShieldIcon,
  SparkIcon,
  SunIcon,
} from './icons'
import { ModelSelector } from './ModelSelector'

export function Header({
  onToggleSidebar,
  onOpenSettings,
}: {
  onToggleSidebar: () => void
  onOpenSettings: () => void
}) {
  const { settings, updateSettings } = useApp()
  const [badgeHidden, setBadgeHidden] = useState(false)
  const dark = settings.theme === 'dark'

  return (
    <header className="flex shrink-0 items-center gap-3 border-b border-edge bg-panel px-3 py-2.5 sm:px-4">
      <button
        type="button"
        onClick={onToggleSidebar}
        aria-label="Toggle sidebar"
        className="rounded-lg p-1.5 text-muted transition hover:bg-raised hover:text-ink lg:hidden"
      >
        <MenuIcon />
      </button>

      <div className="flex min-w-0 items-center gap-2.5">
        <SparkIcon  />
        <div className="flex min-w-0 items-baseline gap-2">
          <span className="font-audiowide text-[16px] tracking-tight text-ink">
            podAI
          </span>
          <span className="hidden text-[13px] text-faint sm:inline">
            Beta Mode
          </span>
        </div>
      </div>

      <div className="flex-1" />

      {!badgeHidden && (
        <div
          title="No servers, no telemetry, no prompt logging — everything stays in this browser."
          className="hidden items-center gap-1.5 rounded-full border border-edge bg-raised px-2.5 py-1 text-[11.5px] text-muted md:flex"
        >
          <ShieldIcon width={13} height={13} className="text-success" />
          <span>Zero retention</span>
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => setBadgeHidden(true)}
            className="ml-0.5 text-faint hover:text-ink"
          >
            ×
          </button>
        </div>
      )}

      <ModelSelector />

      <button
        type="button"
        onClick={() => updateSettings({ theme: dark ? 'light' : 'dark' })}
        aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
        className="hidden rounded-lg p-2 text-muted transition hover:bg-raised hover:text-ink lg:block"
      >
        {dark ? <SunIcon /> : <MoonIcon />}
      </button>

      <button
        type="button"
        onClick={onOpenSettings}
        aria-label="Open settings"
        className="hidden rounded-lg p-2 text-muted transition hover:bg-raised hover:text-ink lg:block"
      >
        <SettingsIcon />
      </button>
    </header>
  )
}
