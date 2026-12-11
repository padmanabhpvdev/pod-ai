import { useApp } from '../context/AppContext'
import { relativeTime } from '../lib/storage'
import type { Mode } from '../types'
import {
  ChatIcon,
  DevelopedByIcon,
  EditorIcon,
  MoonIcon,
  PlusIcon,
  QuizIcon,
  ShieldIcon,
  SparkIcon,
  SunIcon,
  TableIcon,
  TrashIcon,
} from './icons'

const MODES: { id: Mode; label: string; icon: typeof ChatIcon }[] = [
  { id: 'chat', label: 'Chat', icon: ChatIcon },
  { id: 'editor', label: 'Code & Docs', icon: EditorIcon },
  { id: 'documents', label: 'Data & Slides', icon: TableIcon },
  { id: 'quiz', label: 'Quiz Mode', icon: QuizIcon },
]

export function Sidebar({
  open,
  onClose,
  onOpenSettings,
}: {
  open: boolean
  onClose: () => void
  onOpenSettings: () => void
}) {
  const {
    mode,
    setMode,
    sessions,
    activeId,
    selectSession,
    startNewChat,
    deleteSession,
    settings,
    updateSettings,
  } = useApp()

  const pick = (m: Mode) => {
    setMode(m)
    onClose()
  }

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col border-r border-edge bg-panel transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{ top: 0 }}
      >
        <div className="flex items-center justify-between px-3 pb-1 pt-3 lg:hidden">
          <span className="text-[13px] font-semibold text-ink">Menu</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="rounded-lg p-1.5 text-muted hover:bg-raised"
          >
            ×
          </button>
        </div>

        <div className="px-3 pt-3">
          <button
            type="button"
            onClick={() => {
              startNewChat()
              onClose()
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-3 py-2 text-[13.5px] font-medium text-white transition hover:opacity-90"
          >
            <PlusIcon width={16} height={16} />
            New chat
          </button>
        </div>

        <nav className="mt-3 px-2" aria-label="Modes">
          {MODES.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => pick(id)}
              className={`mb-0.5 flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13.5px] transition ${
                mode === id
                  ? 'bg-accent-soft font-medium text-accent'
                  : 'text-muted hover:bg-raised hover:text-ink'
              }`}
            >
              <Icon width={17} height={17} />
              {label}
            </button>
          ))}
        </nav>

        {mode === 'chat' && (
          <div className="mt-4 flex min-h-0 flex-1 flex-col">
            <div className="flex items-center justify-between px-4 pb-1 text-[11px] font-semibold uppercase tracking-wider text-faint">
              <span>History</span>
              <span className="font-normal normal-case tracking-normal">
                {sessions.length}
              </span>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
              {sessions.length === 0 ? (
                <p className="px-2 py-3 text-[12px] leading-relaxed text-faint">
                  No chats yet. Everything you write stays in this browser's
                  local storage.
                </p>
              ) : (
                sessions.map((s) => (
                  <div
                    key={s.id}
                    className={`group mb-0.5 flex items-center gap-1 rounded-lg transition ${
                      s.id === activeId
                        ? 'bg-raised'
                        : 'hover:bg-raised'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        selectSession(s.id)
                        onClose()
                      }}
                      className="min-w-0 flex-1 px-2.5 py-2 text-left"
                    >
                      <span
                        className={`block truncate text-[13px] ${
                          s.id === activeId
                            ? 'font-medium text-ink'
                            : 'text-muted'
                        }`}
                      >
                        {s.title}
                      </span>
                      <span className="block text-[11px] text-faint">
                        {relativeTime(s.updatedAt)}
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${s.title}`}
                      onClick={() => deleteSession(s.id)}
                      className="mr-1.5 rounded p-1 text-faint opacity-0 transition hover:bg-danger/10 hover:text-danger group-hover:opacity-100 focus:opacity-100"
                    >
                      <TrashIcon width={14} height={14} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        <div className="mt-auto border-t border-edge p-3">
          <div className="mb-2 flex items-start gap-2 rounded-lg bg-raised px-2.5 py-2 text-[11.5px] leading-snug text-muted">
            <ShieldIcon
              width={14}
              height={14}
              className="mt-0.5 shrink-0 text-success"
            />
            <span>
              No servers, no telemetry. Prompts go straight from this device to
              the AI provider you pick.
            </span>
          </div>
          <div className="mb-2 flex items-start gap-2 rounded-lg bg-raised px-2.5 py-2 text-[11.5px] leading-snug text-muted">
            <DevelopedByIcon
              width={14}
              height={14}
              className="mt-0.5 shrink-0 text-accent"
            />
            <span>
              Developed by{' '}
              <a
                href="https://padmanabhpv.vercel.app"
                target="_blank"
                rel="noreferrer noopener"
                className="font-medium text-accent hover:underline"
              >
                Padmanabh P V
              </a>
            </span>
          </div>
          {/* Light/dark toggle inside sidebar for mobile */}
          <button
            type="button"
            onClick={() =>
              updateSettings({
                theme: settings.theme === 'dark' ? 'light' : 'dark',
              })
            }
            aria-label={
              settings.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
            }
            className="mb-2 flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] text-muted transition hover:bg-raised hover:text-ink lg:hidden"
          >
            {settings.theme === 'dark' ? (
              <SunIcon width={15} height={15} />
            ) : (
              <MoonIcon width={15} height={15} />
            )}
            {settings.theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] text-muted transition hover:bg-raised hover:text-ink"
          >
            <SparkIcon width={15} height={15} />
            API keys & settings
          </button>
        </div>
      </aside>
    </>
  )
}
