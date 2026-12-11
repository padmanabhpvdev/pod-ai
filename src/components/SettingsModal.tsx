import { useState } from 'react'
import { useApp } from '../context/AppContext'
import { ACCENTS, DEFAULT_ACCENT } from '../lib/accents'
import { PROVIDERS, getProvider } from '../lib/models'
import { Button, Field, Modal, inputClass } from './ui'
import { KeyIcon, ShieldIcon } from './icons'

export function SettingsModal({ onClose }: { onClose: () => void }) {
  const { settings, updateSettings, wipeData } = useApp()
  const [confirmWipe, setConfirmWipe] = useState(false)
  const [showKeys, setShowKeys] = useState(false)
  const active = getProvider(settings.provider)

  return (
    <Modal title="Settings" onClose={onClose} wide>
      <section className="mb-5">
        <h3 className="mb-1 text-[13px] font-semibold text-ink">
          Accent color
        </h3>
        <p className="mb-3 text-[12px] leading-relaxed text-muted">
          Pick your accent scheme — applies instantly, saved in this browser.
        </p>
        <div
          className="flex flex-wrap gap-2.5"
          role="radiogroup"
          aria-label="Accent color"
        >
          {ACCENTS.map((a) => {
            const selected = (settings.accent ?? DEFAULT_ACCENT) === a.id
            return (
              <button
                key={a.id}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={a.label}
                title={a.label}
                onClick={() => updateSettings({ accent: a.id })}
                className={`grid h-9 w-9 place-items-center rounded-full border-2 text-[13px] text-white transition hover:scale-105 ${
                  selected ? 'border-ink' : 'border-transparent hover:border-edge'
                }`}
                style={{ backgroundColor: a.swatch }}
              >
                {selected ? '✓' : ''}
              </button>
            )
          })}
        </div>
      </section>

      <section className="mb-5">
        <h3 className="mb-1 flex items-center gap-1.5 text-[13px] font-semibold text-ink">
          <KeyIcon width={15} height={15} className="text-accent" />
          API keys
        </h3>
        <p className="mb-3 text-[12px] leading-relaxed text-muted">
          Keys are saved only in this browser's local storage and are sent
          directly to the provider — never to us, because there is no "us".
          Get free keys from each provider's console.
        </p>

        <div className="mb-3 rounded-lg border border-success/30 bg-success/10 px-3 py-2.5 text-[12px] leading-relaxed text-muted">
          <span className="font-medium text-success">
            ✓ No account needed:{' '}
          </span>
          <strong className="text-ink">Pollinations (GPT-6 Luna)</strong> works
          out of the box — no sign-up, no API key, no email, straight from your
          browser. <strong className="text-ink">Free Models (OpenCode)</strong>{' '}
          also need no key but are heavily rate-limited. For{' '}
          <strong className="text-ink">11 more free models</strong> (Gemma,
          Nemotron, Muse Ember, Flint…), grab a free OpenRouter key — no credit
          card — it takes 2 minutes.
        </div>

        <div className="mb-3 flex items-center justify-between rounded-lg border border-edge bg-raised px-3 py-2">
          <span className="text-[12.5px] text-muted">
            {showKeys ? 'Keys are visible' : 'Keys are hidden'}
          </span>
          <button
            type="button"
            onClick={() => setShowKeys((v) => !v)}
            className="text-[12.5px] font-medium text-accent hover:underline"
          >
            {showKeys ? 'Hide' : 'Show'} keys
          </button>
        </div>

        <div className="space-y-3">
          {PROVIDERS.filter((p) => p.requiresKey !== false).map((p) => (
            <Field
              key={p.id}
              label={`${p.label} · ${p.company}`}
              hint={
                <a
                  href={p.keyUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="text-accent hover:underline"
                >
                  {p.keyHint}
                </a>
              }
            >
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ background: p.color }}
                />
                <input
                  type={showKeys ? 'text' : 'password'}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder={`Paste ${p.company} API key`}
                  value={settings.keys[p.id]}
                  onChange={(e) =>
                    updateSettings({
                      keys: { ...settings.keys, [p.id]: e.target.value.trim() },
                    })
                  }
                  className={inputClass}
                />
              </div>
            </Field>
          ))}
        </div>
      </section>

      <section className="mb-5 border-t border-edge pt-4">
        <h3 className="mb-1 text-[13px] font-semibold text-ink">
          Connection
        </h3>
        <p className="mb-3 text-[12px] leading-relaxed text-muted">
          Every request goes straight from your browser to the provider — no
          proxy, no server, nothing to configure, and anything you see here
          stays on this device. When developing locally, open the app at{' '}
          <code className="rounded bg-raised px-1 py-0.5 font-mono text-[11px]">
            http://127.0.0.1:5173
          </code>{' '}
          instead of <code className="rounded bg-raised px-1 py-0.5 font-mono text-[11px]">
            localhost
          </code>{' '}
          (Pollinations bot-checks the literal "localhost" origin; deployed
          sites are never affected).
        </p>
        <Field label="Custom proxy URL (advanced — leave empty)">
          <input
            type="url"
            placeholder="Not needed — providers are called directly"
            value={settings.proxyUrl}
            onChange={(e) => updateSettings({ proxyUrl: e.target.value })}
            className={inputClass}
          />
        </Field>
      </section>

      <section className="mb-5 border-t border-edge pt-4">
        <h3 className="mb-1 text-[13px] font-semibold text-ink">Generation</h3>
        <Field
          label={`Temperature — ${settings.temperature.toFixed(2)}`}
          hint="Lower = focused and deterministic, higher = creative and varied."
        >
          <input
            type="range"
            min={0}
            max={2}
            step={0.05}
            value={settings.temperature}
            onChange={(e) =>
              updateSettings({ temperature: Number(e.target.value) })
            }
            className="mt-1.5 w-full accent-[var(--c-accent)]"
          />
        </Field>
        <p className="mt-2 text-[12px] text-muted">
          Active model:{' '}
          <span className="font-medium text-ink">
            {active.label} · {settings.model}
          </span>{' '}
          (change from the selector in the top-right corner)
        </p>
      </section>

      <section className="border-t border-edge pt-4">
        <h3 className="mb-1 text-[13px] font-semibold text-ink">
          Your data
        </h3>
        <div className="mb-3 flex items-start gap-2 rounded-lg border border-edge bg-raised px-3 py-2.5 text-[12px] leading-relaxed text-muted">
          <ShieldIcon
            width={15}
            height={15}
            className="mt-0.5 shrink-0 text-success"
          />
          <span>
            Chat history, keys and preferences live only in this browser's
            local storage. Clearing site data — or the button below — erases
            them forever. There is no server copy.
          </span>
        </div>
        {confirmWipe ? (
          <div className="flex items-center gap-2">
            <Button variant="danger" onClick={() => { wipeData(); onClose() }}>
              Yes, erase everything
            </Button>
            <Button variant="ghost" onClick={() => setConfirmWipe(false)}>
              Cancel
            </Button>
          </div>
        ) : (
          <Button variant="danger" onClick={() => setConfirmWipe(true)}>
            Clear all local data
          </Button>
        )}
      </section>
    </Modal>
  )
}
