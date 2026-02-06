import { useEffect } from 'react'
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { DiscoverPage } from './pages/DiscoverPage'
import { UnifiedPostPage } from './pages/UnifiedPostPage'
import { MessagesPage } from './pages/MessagesPage'
import { ChatPage } from './pages/ChatPage'
import { ProfilePage } from './pages/ProfilePage'
import { useAuthStore } from './stores/auth'
import { ErrorBoundary } from './components/ErrorBoundary'

export default function App() {
  const navigate = useNavigate()
  const location = useLocation()

  // Initialize auth on mount
  useEffect(() => {
    useAuthStore.getState().initialize()
  }, [])

  const user = useAuthStore((s) => s.user)
  const pendingAction = useAuthStore((s) => s.pendingAction)
  const clearPendingAction = useAuthStore((s) => s.clearPendingAction)

  // Resume pending actions after successful auth.
  useEffect(() => {
    if (!user || !pendingAction) return

    if (pendingAction.type === 'createPost') {
      if (location.pathname !== '/post') {
        navigate('/post')
      }
      clearPendingAction()
      return
    }

    if (pendingAction.type === 'viewMessages') {
      if (!location.pathname.startsWith('/messages')) {
        navigate('/messages')
      }
      clearPendingAction()
    }
  }, [user, pendingAction, clearPendingAction, location.pathname, navigate])

  return (
    <AppShell>
      <ErrorBoundary>
        <Routes>
          <Route path="/" element={<Navigate to="/discover" replace />} />
          <Route path="/discover" element={<DiscoverPage />} />
          <Route path="/post" element={<UnifiedPostPage />} />
          <Route path="/post/pin" element={<Navigate to="/post" replace />} />
          <Route path="/post/establishment" element={<Navigate to="/post" replace />} />
          <Route path="/messages" element={<MessagesPage />} />
          <Route path="/messages/:id" element={<ChatPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Routes>
      </ErrorBoundary>
    </AppShell>
  )
}
