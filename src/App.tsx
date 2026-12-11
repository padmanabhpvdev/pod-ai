import { lazy, Suspense, useState } from 'react'
import { AppProvider, useApp } from './context/AppContext'
import { Header } from './components/Header'
import { Sidebar } from './components/Sidebar'
import { SettingsModal } from './components/SettingsModal'
import { ChatView } from './components/ChatView'

const EditorView = lazy(() =>
  import('./components/EditorView').then((m) => ({ default: m.EditorView })),
)
const DocumentsView = lazy(() =>
  import('./components/DocumentsView').then((m) => ({
    default: m.DocumentsView,
  })),
)
const QuizView = lazy(() =>
  import('./components/QuizView').then((m) => ({ default: m.QuizView })),
)
function ViewFallback() {
  return (
    <div className="flex h-full items-center justify-center">
      <div className="flex items-center gap-2 text-[13px] text-faint">
        <span className="streaming-dot h-1.5 w-1.5 rounded-full bg-accent" />
        <span className="streaming-dot h-1.5 w-1.5 rounded-full bg-accent" />
        <span className="streaming-dot h-1.5 w-1.5 rounded-full bg-accent" />
      </div>
    </div>
  )
}

function Shell() {
  const { mode } = useApp()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <Header
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <div className="flex min-h-0 flex-1">
        <Sidebar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onOpenSettings={() => {
            setSidebarOpen(false)
            setSettingsOpen(true)
          }}
        />

        <main className="min-w-0 flex-1 overflow-hidden bg-surface">
          <Suspense fallback={<ViewFallback />}>
            {mode === 'chat' && <ChatView />}
            {mode === 'editor' && <EditorView />}
            {mode === 'documents' && <DocumentsView />}
            {mode === 'quiz' && <QuizView />}
          </Suspense>
        </main>
      </div>

      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
    </div>
  )
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  )
}
